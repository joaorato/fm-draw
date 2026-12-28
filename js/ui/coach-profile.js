let coachOrder = "alpha";
let profilePage = "presentation";
let fameScope = "all";
let fameLevel = -1;
let showAllFames = false;

function coachTitles(coach) {
    return Object.values(coachProfileExtras[coach.id]?.trophyCounts || {})
        .flatMap(group => Object.values(group)).reduce((a, b) => a + b, 0);
}

function sortCoachGallery(sort) {
    coachOrder = sort;
    renderCoachCards();
    document.getElementById("coachesRail").scrollLeft = 0;
    document.querySelectorAll("[data-coach-sort]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.coachSort === sort)));
}

function stepCoachGallery(direction) {
    const rail = document.getElementById("coachesRail");
    const width = rail.firstElementChild?.getBoundingClientRect().width || 0;
    rail.scrollBy({ left: direction * (width + 16), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}

function frameCoachPhoto(media, src, index, length) {
    const [size, offset] = coachPhotoFrames[src] || [110, 50];
    media.style.setProperty?.("--size", size + "%");
    media.style.setProperty?.("--offset", -offset + "%");
    media.style.setProperty?.("--back", 'url("' + src + '")');
    const counter = media.querySelector(".photo-count");
    if (counter) counter.textContent = String(index + 1).padStart(2, "0") + " / " + String(length).padStart(2, "0");
}

const formatRadarValue = (v, i) => Number.isFinite(v) ? v.toLocaleString("pt-PT", {maximumFractionDigits: 2}) + (radarLabels[i][2] || "") : "Sem dados";

function openCoachHighlight(event, view, id, scope) {
    event.preventDefault();
    if (view === "fames") {
        fameScope = scope;
        fameLevel = -1;
        showAllFames = false;
    } else {
        activeCoachAchievement = id;
        document.querySelector("[data-coach-achievements]").outerHTML = renderCoachAchievementsMarkup(getCoachById(selectedCoachId));
    }
    setCoachModalView(view);
    const target = document.querySelector(view === "fames"
        ? `#coachFames [data-fame-id="${id}"]` : ".coach-achievement-detail");
    if (!target) return;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
}

function renderCoachOverview(coach) {
    const league = leagues.find(l => l.id === "croatia");
    const current = league && buildTeamRadars(league).rows.find(row => row.team.jogador === coach.nome);
    const top = buildCoachAchievements(coach).filter(a => a.tier)
        .sort((a,b) => b.nivel - a.nivel || b.progresso - a.progresso).slice(0, 3);
    const badges = top.length ? `<section class="overview-awards">
        <h3>Conquistas em destaque</h3>
        <div>${top.map(a => `<article>
            ${renderAchievementIcon(a, "overview-medal")}
            <div><small>${a.tier.nome}</small><h4><a class="overview-link" href="#coachModalStatsWide" onclick="openCoachHighlight(event,'achievements','${a.definition.id}')">${a.definition.nome}</a></h4>
            <span>${formatAchievementCount(a)}</span></div>
        </article>`).join("")}</div></section>` : "";
    const signature = coachFameHistory(coach).find(rule => !rule.unlucky);
    const highlight = signature ? fameCard(signature, coach, true, "", true) : "";
    if (!current) return highlight + badges;
    const styles = ["Criador de oportunidades", "Pontaria afinada", "Muralha defensiva", "Jogo limpo", "Passe seguro", "Controlo da posse"];
    const best = current.scores.slice(0, 6).reduce((max, score, i) => score > (current.scores[max] ?? 50) ? i : max, -1);
    return `<div class="profile-fames">
        <article class="profile-fame"><small>Estilo de jogo · Liga Croata</small><h3>${styles[best] || "Sem traço dominante"}</h3>
            ${best >= 0 ? radarLabels[best][1] + " · " + formatRadarValue(current.values[best], best) : "Nenhum indicador tático acima da média"}</article>
        ${highlight}
    </div>${badges}`;
}

function renderProfileRadar(coach, rival = "") {
    const league = getEditionLeagues(coachStatsScope).find(l => l.id === "croatia");
    if (!league) return "<p>Sem jogos nesta edição.</p>";
    const { rows, means } = buildTeamRadars(league);
    const current = rows.find(row => row.team.jogador === coach.nome);
    if (!current) return "<p>Sem jogos nesta competição.</p>";
    const other = rows.find(row => row.team.jogador === rival && row !== current);
    const format = formatRadarValue;
    const draw = (title, start) => {
        const axes = radarLabels.slice(start, start + 6);
        const point = (i, radius) => [240 + Math.sin(i * Math.PI / 3) * radius, 185 - Math.cos(i * Math.PI / 3) * radius];
        const shape = (values, css) => {
            const points = axes.map((_, i) => Number.isFinite(values[i]) ? point(i, 1.32 * values[i]) : null);
            const polygon = points.every(Boolean) ? `<polygon points="${points.join(" ")}"/>` : "";
            return `<g class="${css}">${polygon}${points.map(p => p ? `<circle cx="${p[0]}" cy="${p[1]}" r="3.6"/>` : "").join("")}</g>`;
        };
        return `<section><h3>${title}</h3>
            <svg viewBox="0 0 480 370" role="img" aria-label="${title} · ${coach.nome} e ${other?.team.jogador || "Média EMG"}">
                ${[33, 66, 99, 132].map(r => `<polygon points="${axes.map((_, i) => point(i, r)).join(" ")}"/>`).join("")}
                ${axes.map(([label], i) => {
                    const [x,y] = point(i, 132);
                    const [tx,ty] = point(i, 159);
                    return `<path d="M240 185 L${x} ${y}"/><text x="${tx}" y="${ty + 5}" text-anchor="${i % 3 === 0 ? "middle" : i < 3 ? "start" : "end"}">${label}</text>`;
                }).join("")}
                ${shape(current.scores.slice(start, start + 6), "radar-owner")}
                ${other ? shape(other.scores.slice(start, start + 6), "radar-rival") : shape(Array(6).fill(50), "radar-mean")}
            </svg>
            <details><summary>Ver os seis indicadores</summary>
            ${axes.map(([label, explanation], k) => {
                const i = start + k;
                return `<div class="radar-line"><b>${label} · ${format(current.values[i], i)}</b><span>${explanation}</span>
                    ${other ? other.team.jogador + " · " + format(other.values[i], i) + "　" : ""}Média EMG · ${format(means[i], i)}</div>`;
            }).join("")}</details></section>`;
    };
    return `<div class="profile-tools"><div><h3>ADN em campo</h3>${current.team.equipa} · ${league.nome} · ${league.epoca} · ${current.games} jogos</div>
        <label>Comparar com　<select id="radarOpponent" onchange="changeRadar(this.value)"><option value="">Média EMG</option>
        ${rows.filter(row => row !== current).map(row => `<option ${row === other ? "selected" : ""}>${row.team.jogador}</option>`).join("")}</select></label></div>
        <p class="radar-key">● ${coach.nome}　 <span class="${other ? "radar-rival" : ""}">${other ? "● " + other.team.jogador : "┅ Média EMG · 50"}</span></p>
        <div class="profile-radars">${draw("ADN tático", 0)}${draw("ADN competitivo", 6)}</div>
        <details><summary>Como são calculados os radares?</summary><p>Apenas campeonato · ${rows.length} treinadores com jogos. A média vale 50. Cada desvio padrão vale 15 pontos, entre 0 e 100. Menos xG sofrido e menos faltas aumentam o valor. Cada média usa apenas observações válidas. Sem dados suficientes para um eixo, mostramos os pontos disponíveis sem fechar o polígono.</p></details>`;
}

function changeRadar(name) {
    document.getElementById("coachRadars").innerHTML = renderProfileRadar(getCoachById(selectedCoachId), name);
    document.getElementById("radarOpponent")?.focus({ preventScroll: true });
}

function fameCard(rule, coach, main = false, progress = "", overview = false) {
    const scope = fameScopes[rule.competition] || rule.competition || "outros";
    const title = overview ? `<a class="overview-link" href="#coachFames" onclick="openCoachHighlight(event,'fames','${rule.id}','${scope}')">${rule.name}</a>` : rule.name;
    const evidence = rule.earned[coach.id];
    const earned = Object.hasOwn(rule.earned, coach.id);
    const leagueId = rule.competition || calculatedFames.findLast(a => a.ruleId === rule.id && a.coachId === coach.id)?.competition;
    const source = leagues.find(league => league.id === leagueId);
    const team = earned && source?.tabela.find(entry => entry.jogador === coach.nome);
    const scaled = rule.id.startsWith("croacia-") ? danishFameDescription(rule) : rule.description;
    const description = rule.competition && source?.countryId === "dinamarca" ? scaled : rule.description;
    const variation = !rule.competition && scaled !== description ? "<p>Dinamarca · " + scaled + "</p>" : "";
    const others = coachProfiles.filter(c => c.id !== coach.id && Object.hasOwn(rule.earned, c.id));
    return `<article data-fame-id="${rule.id}" class="profile-fame level-${rule.level}${main ? " main" : ""}">
        ${main ? `<small>Feito em destaque　/　${escapeAttribute(coach.nome)}</small>` : ""}
        ${team?.logo ? `<span class="fame-art${source.torneio ? " is-flag" : ""}"><img class="fame-team" src="${escapeAttribute(team.logo)}" alt="${escapeAttribute(team.equipa)}"></span>` : ""}
        <span class="fame-seal"><i aria-hidden="true">${"◆".repeat(rule.level + 1)}</i> ${["Normal", "Raro", "Lendário"][rule.level]}</span>
        <h3>${title}${rule.story ? ` <button type="button" class="fame-info" aria-label="Origem do nome" aria-description="${escapeAttribute(rule.story)}">i<template class="standings-tooltip-template"><span class="fame-origin-tip" role="tooltip">${escapeAttribute(rule.story)}</span></template></button>` : ""}</h3>
        <p>${description}</p>${variation}
        ${rule.provisional ? "<small>Provisório</small>" : ""}
        ${progress}
        ${earned || !progress ? `<b>${earned ? escapeAttribute(String(evidence)) : rule.season ? "A partir da " + rule.season + ".ª época" : "Por desbloquear"}</b>` : ""}
        ${!rule.unlucky && others.length ? `<details><summary>${earned ? "Também conseguiram" : "Quem conseguiu"}</summary>
            ${others.map(c => `<p>${c.nome} · ${escapeAttribute(String(rule.earned[c.id]))}</p>`).join("")}</details>` : ""}
    </article>`;
}

function profileFames(scope) {
    return publicFameRules.filter(rule => (rule.group || rule.id.split("-")[0]) === scope)
        .sort((a,b) => b.level - a.level || Object.keys(a.earned).length - Object.keys(b.earned).length);
}

const danishFeaturedIds = ["dinamarca-a-saga-de-ragnar", "dinamarca-harald-blatand-todos-emparelhados", "dinamarca-o-imperio-de-knud"];

function danishHighlights(coach, list, level) {
    const data = danishFameProgress(leagues.filter(l => l.countryId === "dinamarca"), coach);
    const { saga, harald, knud, started, finished, positions } = data;
    const card = (id, body) => {
        const rule = list.find(r => r.id === id);
        return rule && (level < 0 || rule.level === level) ? fameCard(rule, coach, false, body) : "";
    };
    const failed = saga.findIndex(s => s === "Falhou" || s === "Impossível");
    const count = saga.filter((status,i) => status === "Confirmado" && (failed < 0 || i < failed)).length;
    const goals = ["Metade inferior", "Pódio", "Campeão"];
    const steps = goals.map((goal,i) => {
        const status = failed >= 0 && i > failed ? "Fora de alcance" : saga[i];
        return `<div><small>Época ${i+1} · ${status}</small><h3>${goal}</h3>
            ${positions[i] ? `<b>${positions[i]}.º lugar</b>` : ""}</div>`;
    }).join("");
    const headline = failed >= 0 ? "Fora de alcance" : count === 3 ? "Desbloqueada" : "Etapas cumpridas";
    const [ragnarId, haraldId, knudId] = danishFeaturedIds;
    const ragnar = card(ragnarId, `<b>${count} / 3 · ${headline}</b><div class="saga-steps">${steps}</div>`);
    const rivals = !started ? "A aguardar os primeiros jogos." : harald.total < 5
        ? "São necessários cinco adversários elegíveis." : harald.missing.length
        ? (finished ? "Por vencer · " : "Falta vencer · ") + harald.missing.map(escapeAttribute).join(" · ")
        : harald.earned ? "Todos emparelhados." : "Todos vencidos até agora. Confirmação no fim da terceira época.";
    const haraldCard = card(haraldId, `
        <b>${harald.earned ? "Concluída" : finished ? "Fora de alcance" : started ? "Em curso" : "Por disputar"}</b>
        ${harald.total ? `<progress aria-label="Adversários vencidos" value="${harald.wins}" max="${harald.total}"></progress>
        <b>${harald.wins} / ${harald.total} adversários vencidos</b>` : ""}<p>${rivals}</p>`);
    const reason = knud.missedYear ? `Época ${knud.missedYear} · ${knud.position}.º lugar. Era obrigatório conquistar o título.`
        : knud.changedYear ? `Mudança de clube na época ${knud.changedYear}. Os três títulos exigem o mesmo clube.`
        : knud.lostEverySeason ? "Já houve derrotas nas três épocas." : "";
    const knudCard = card(knudId, `<b>${reason ? "Fora de alcance" : knud.earned ? "Desbloqueada" : started ? "Em curso" : "Por disputar"}</b>
        <p>${reason || `${knud.titles} / 3 títulos · ${knud.unbeaten ? "Época invicta confirmada" : "Falta uma época invicta"}`}</p>`);
    return `<div class="saga">${ragnar}<div class="profile-fames">${haraldCard}${knudCard}</div></div>`;
}

function compareFameHighlights(a, b) {
    // The league list is newest first. Undated discoveries lose recency ties.
    const order = rule => {
        const index = leagues.findIndex(league => league.id === rule.competition);
        return index < 0 ? leagues.length : index;
    };
    return b.level - a.level
        || Object.keys(a.earned).length - Object.keys(b.earned).length
        || Number(worldMilestones.includes(b.id)) - Number(worldMilestones.includes(a.id))
        || order(a) - order(b);
}

function coachFameHistory(coach) {
    const awards = calculatedFames.filter(a => a.coachId === coach.id);
    for (const rule of profileFames("secretas")) {
        const evidence = rule.earned[coach.id];
        if (evidence == null) continue;
        const publication = publishedFames.find(p => p.ruleId === rule.id && p.coachId === coach.id && !p.revoked);
        const league = leagues.find(l => publication?.competition ? l.id === publication.competition :
            l.tabela.some(t => t.jogador === coach.nome && String(evidence).includes(t.equipa)) &&
            l.fixtures.some(f => evidence === f.home + " " + f.homeGoals + "–" + f.awayGoals + " " + f.away));
        awards.push({ ruleId: rule.id, competition: league?.id, level: rule.level, evidence });
    }
    return awards.map(a => {
        const rule = publicFameRules.find(r => r.id === a.ruleId);
        return { ...rule, level: a.level, competition: a.competition, provisional: a.provisional,
            earned: { ...rule.earned, [coach.id]: a.evidence } };
    }).sort(compareFameHighlights);
}

function renderFameExpectation(league, team) {
    if (!league || !team) return "";
    const closed = league.status === "completed";
    const stat = (label, value) => `<div><dt>${label}</dt><dd>${escapeAttribute(String(value))}</dd></div>`;
    let stats;
    if (league.id === "mundial") {
        const run = worldCampaign(team, fameMatches(league, team));
        if (!run?.expected) return "";
        stats = stat("Ranking FIFA", run.rank + ".º · Escalão " + "SABCDE"[fifaBand(run.rank)]) + stat("Expectativa", run.expected) +
            stat(closed ? "Resultado" : "Fase atual", run.result);
        if (closed) {
            const n = Math.abs(run.delta);
            stats += stat("Balanço", !n ? "Cumpriu" : (run.delta > 0 ? "↑ " : "↓ ") + n + (n === 1 ? " fase" : " fases"));
        }
    } else {
        if (!team.j || !validPrediction(team, league.tabela.length)) return "";
        const delta = team.prevista - team.pos;
        stats = stat("Previsão FM", team.prevista + ".º") + stat(closed ? "Posição final" : "Posição atual", team.pos + ".º") +
            stat("Variação", delta ? (delta > 0 ? "↑ " : "↓ ") + Math.abs(delta) + (Math.abs(delta) === 1 ? " lugar" : " lugares") : "Sem alteração");
    }
    return `<dl class="fame-expectation">${stats}</dl>`;
}

function renderWorldProgress(coach, rules) {
    const labels = ["16 avos", "Oitavos", "Quartos", "Meias-finais", "Final", "Campeão"];
    const catalog = profileFames("mundial");
    const step = (id, label) => {
        const rule = catalog.find(r => r.id === id);
        const unlocked = rules.find(r => r.id === id);
        const proof = unlocked ? escapeAttribute(String(unlocked.earned[coach.id])) : "";
        const status = unlocked ? "Desbloqueado" : "Por desbloquear";
        const rarity = ["Normal", "Raro", "Lendário"][rule.level];
        return `<div class="world-step fame-info${unlocked ? " earned" : ""}" tabindex="0" role="group"
            aria-label="${label} · ${rule.name} · ${rarity} · ${status}" aria-description="${rule.description} ${proof}">
            <span aria-hidden="true">${unlocked ? "✓" : "–"}</span>${label}
            <template class="standings-tooltip-template"><span class="fame-origin-tip" role="tooltip">
                <strong>${rule.name}</strong> · ${rarity}<br>${rule.description}<br><b>${proof || status}</b>
            </span></template>
        </div>`;
    };
    return `<div class="world-progress" role="group" aria-label="Percurso no Mundial">
        <div class="world-track">${worldMilestones.map((id,i) => step(id, labels[i])).join("")}
            ${step("mundial-bronze", "Bronze")}
        </div>
    </div>`;
}

function renderFameCollection(coach) {
    const select = (items, value, field, label) => `<select aria-label="${label}" data-filter="${field}" onchange="filterFame('${field}',this.value)">
        ${items.map(([id,text]) => `<option value="${id}"${id === value ? " selected" : ""}>${text}</option>`).join("")}
    </select>`;
    const history = coachFameHistory(coach);
    const catalog = showAllFames;
    const groups = [["universal","Universais"],["jogo","Jogo"],["carreira","Carreira"],["hnl","Croácia"],["dinamarca","Dinamarca"],["mundial","Mundial"],["secretas","Secretas"]];
    const competitions = leagues.map(l => [fameScopes[l.id] || l.id, l.nome, l]);
    if (history.some(r => !r.competition)) competitions.push(["outros","Outras descobertas"]);
    const options = catalog ? groups : competitions.filter(([key, , l]) => key === fameScope || history.some(r => r.competition === l?.id));
    const level = r => fameLevel < 0 || r.level === fameLevel;
    const sections = options.filter(([key]) => fameScope === "all" || fameScope === key).map(([key,title,league]) => {
        const list = catalog ? profileFames(key).filter(r => !r.unlucky || Object.hasOwn(r.earned, coach.id))
            : history.filter(r => r.competition === league?.id);
        const rules = list.filter(level).map(r => {
            if (!catalog || key !== "secretas") return r;
            return { ...r, competition: history.find(item => item.id === r.id)?.competition };
        });
        if (!rules.length) return "";
        const featured = catalog && key === "dinamarca" && fameLevel !== 0;
        const progress = league?.id === "mundial" && fameLevel < 0;
        const positive = rules.filter(r => !r.unlucky && !(featured && danishFeaturedIds.includes(r.id)));
        const negative = rules.filter(r => r.unlucky);
        const count = rules.length - negative.length;
        const main = !catalog && fameLevel < 0 ? positive.shift() : null;
        const grid = rows => rows.length ? `<div class="profile-fames">${rows.map(r => fameCard(r, coach)).join("")}</div>` : "";
        const team = league?.tabela.find(t => t.jogador === coach.nome);
        const caption = [team?.equipa, league?.epoca !== title && league?.epoca].filter(Boolean).join(" · ");
        const hint = key === "secretas" ? (18 - profileFames(key).length) + " por descobrir"
            : key === "mundial" ? "Escalões FIFA · S 1–4 · A 5–10 · B 11–20 · C 21–40 · D 41–60 · E 61+" : "";
        return `<section class="fame-season">
            <header><h3>${title}</h3><span>${caption || hint}</span></header>
            ${renderFameExpectation(league, team)}
            ${count ? `<h4 class="fame-kind">Feitos · ${count}</h4>` : ""}
            ${progress ? renderWorldProgress(coach, rules) : ""}
            ${featured ? danishHighlights(coach, list, fameLevel) : ""}
            ${main ? fameCard(main, coach, true) : ""}${grid(positive)}
            ${negative.length ? `<section class="fame-unlucky"><h4 class="fame-kind">Infortúnios · ${negative.length}</h4>${grid(negative)}</section>` : ""}
        </section>`;
    }).join("");
    const collectionHint = "Mostra os Feitos e Infortúnios deste treinador por competição, da mais recente à mais antiga.";
    const catalogHint = "Mostra os Feitos por categoria, incluindo os que faltam desbloquear, e os critérios de cada um. Só aparecem os Infortúnios que este treinador já teve.";
    const hint = catalog ? catalogHint : collectionHint;
    const destinationHint = catalog ? collectionHint : catalogHint;
    const tooltip = text => `<template class="standings-tooltip-template"><span class="fame-origin-tip" role="tooltip">${text}</span></template>`;
    return `<div class="fame-filters">
        <h3 class="fame-info" tabindex="0" aria-description="${hint}">${catalog ? "Catálogo" : "Coleção"} <span aria-hidden="true">ⓘ</span>${tooltip(hint)}</h3>
        ${select([["all",catalog ? "Todas as categorias" : "Todas as competições"],...options],fameScope,"scope",catalog ? "Categoria" : "Competição")}
        ${select([[-1,"Todas as raridades"],[0,"Normal"],[1,"Raro"],[2,"Lendário"]],fameLevel,"level","Raridade")}
        <button type="button" class="fame-info" data-filter="list" aria-description="${destinationHint}" onclick="filterFame('list','${catalog ? "won" : "all"}')">${catalog ? "← Coleção" : "Ver catálogo →"}${tooltip(destinationHint)}</button>
    </div>
    ${sections || "<p>Sem registos no Legado para esta seleção.</p>"}`;
}

function filterFame(field, value) {
    if (field === "scope") fameScope = value;
    else if (field === "level") fameLevel = Number(value);
    else {
        showAllFames = value === "all";
        fameScope = "all";
        fameLevel = -1;
    }
    const root = document.getElementById("coachFames");
    const restoreFocus = field !== "list" || document.activeElement?.matches(":focus-visible");
    removeStandingsTooltip();
    root.innerHTML = renderFameCollection(getCoachById(selectedCoachId));
    if (restoreFocus) root.querySelector(`[data-filter="${field}"]`)?.focus({ preventScroll: true });
}

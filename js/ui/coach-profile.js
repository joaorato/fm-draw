let coachOrder = "alpha";
let profilePage = "presentation";
let fameScope = "croacia";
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
    const [size, offset, minWidth = 100] = coachPhotoFrames[src] || [110, 50];
    media.style.setProperty?.("--photo-min-width", minWidth + "%");
    media.style.setProperty?.("--size", size + "%");
    media.style.setProperty?.("--offset", -offset + "%");
    const counter = media.querySelector(".photo-count");
    if (counter) counter.textContent = String(index + 1).padStart(2, "0") + " / " + String(length).padStart(2, "0");
}

function renderProfileRadar(coach, rival = "") {
    const league = getEditionLeagues(coachStatsScope).find(l => l.id === "croatia");
    if (!league) return "<p>Sem jogos nesta edição.</p>";
    const { rows, means } = buildTeamRadars(league);
    const current = rows.find(row => row.team.jogador === coach.nome);
    if (!current) return "<p>Sem jogos nesta competição.</p>";
    const other = rows.find(row => row.team.jogador === rival && row !== current);
    const format = (v, i) => Number.isFinite(v) ? v.toLocaleString("pt-PT", {maximumFractionDigits: 2}) + (radarLabels[i][2] || "") : "Sem dados";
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
    const styles = ["Criador de oportunidades", "Pontaria afinada", "Muralha defensiva", "Jogo limpo", "Passe seguro", "Controlo da posse"];
    const best = current.scores.slice(0, 6).reduce((max, score, i) => score > (current.scores[max] ?? 50) ? i : max, -1);
    const signature = profileFames("croacia").find(rule => rule.earned[coach.id] !== undefined);
    return `<div class="profile-fames">
        <article class="profile-fame"><small>Estilo de jogo · Liga Croata</small><h3>${styles[best] || "Sem traço dominante"}</h3>
            ${best >= 0 ? radarLabels[best][1] + " · " + format(current.values[best], best) : "Nenhum indicador tático acima da média"}</article>
        ${signature ? fameCard(signature, coach, true) : ""}
    </div><div class="profile-tools"><div><h3>ADN em campo</h3>${current.team.equipa} · ${league.nome} · ${league.epoca} · ${current.games} jogos</div>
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

function fameCard(rule, coach, main = false, progress = "") {
    const evidence = rule.earned[coach.id];
    const earned = Object.hasOwn(rule.earned, coach.id);
    const leagueId = { croacia: "croatia", escocia: "scotland", mundial: "mundial" }[rule.id.split("-")[0]];
    const team = main && leagueId && leagues.find(league => league.id === leagueId)?.tabela.find(entry => entry.jogador === coach.nome);
    const others = coachProfiles.filter(c => c.id !== coach.id && Object.hasOwn(rule.earned, c.id));
    return `<article data-fame-id="${rule.id}" class="profile-fame level-${rule.level}${main ? " main" : ""}">
        ${main ? `<small>Achievement principal　/　${escapeAttribute(coach.nome)}</small>` : ""}
        ${team?.logo ? `<img class="fame-team" src="${escapeAttribute(team.logo)}" alt="${escapeAttribute(team.equipa)}">` : ""}
        <span class="fame-seal"><i aria-hidden="true">${"◆".repeat(rule.level + 1)}</i> ${["Normal", "Raro", "Lendário"][rule.level]}</span>
        <h3>${rule.name}</h3><p>${rule.description}</p>
        ${progress}
        ${earned || !progress ? `<b>${earned ? escapeAttribute(String(evidence)) : rule.season ? "A partir da " + rule.season + ".ª época" : "Por desbloquear"}</b>` : ""}
        ${others.length ? `<details><summary>${earned ? "Também conseguiram" : "Quem conseguiu"}</summary>
            ${others.map(c => `<p>${c.nome} · ${escapeAttribute(String(rule.earned[c.id]))}</p>`).join("")}</details>` : ""}
    </article>`;
}

function profileFames(scope) {
    return publicFameRules.filter(rule => rule.id.startsWith(scope + "-"))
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

function renderFameCollection(coach) {
    const controls = (items, value, field) => items.map(([id, label]) => `<button type="button" aria-pressed="${id === value}" onclick="filterFame('${field}','${id}')">${label}</button>`).join("");
    const list = profileFames(fameScope);
    const earned = list.filter(rule => rule.earned[coach.id] !== undefined);
    const sample = rule => Math.max(0, ...calculatedFames.filter(a => a.ruleId === rule.id && a.coachId === coach.id).map(a => a.sample));
    earned.sort((a,b) => b.level - a.level || Object.keys(a.earned).length - Object.keys(b.earned).length || sample(b) - sample(a));
    const future = fameScope === "dinamarca";
    const global = fameScope === "secretas";
    const catalog = showAllFames || future || global;
    const visible = (catalog ? list : earned).filter(rule => fameLevel < 0 || rule.level === fameLevel);
    const highlights = future && fameLevel !== 0 ? danishHighlights(coach, list, fameLevel) : "";
    const main = !future && fameLevel < 0 ? earned[0] : null;
    return `<div class="profile-tools">${controls([["croacia","Liga Croata"],["escocia","Liga Escocesa"],["mundial","Mundial 2026"],["dinamarca","Dinamarca"],["secretas","Secretas"]], fameScope, "scope")}</div>
        ${highlights}
        ${global ? `<p>Descobertas globais · ${18 - list.length} achievements por descobrir</p>` : ""}
        ${fameLevel >= 0 ? (visible.length ? "" : "<p>Sem achievements deste nível.</p>") : main ? fameCard(main, coach, true) : future ? "" : "<p>Sem achievements atribuídos neste âmbito.</p>"}
        <div class="profile-tools fame-filters">
            <h3>${catalog ? "Catálogo" : "Coleção"}</h3>
            ${global || future ? "" : controls([["won","Coleção · " + earned.length],["all","Catálogo · " + list.length]],showAllFames ? "all" : "won","list")}
            ${controls([[-1,"Todos"],[0,"Normal"],[1,"Raro"],[2,"Lendário"]], fameLevel, "level")}
        </div>
        <div class="profile-fames">${visible.filter(rule => rule !== main && !(future && danishFeaturedIds.includes(rule.id))).map(rule => fameCard(rule, coach)).join("")}</div>`;
}

function filterFame(field, value) {
    if (field === "scope") {
        fameScope = value;
        fameLevel = -1;
        showAllFames = false;
    } else if (field === "level") fameLevel = Number(value);
    else showAllFames = value === "all";
    document.getElementById("coachFames").innerHTML = renderFameCollection(getCoachById(selectedCoachId));
}

function switchStory(button, section) {
    button.closest(".profile-stories").dataset.story = section;
    button.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
}

let selectedEditionId = leagues[0]?.editionId || "all";
let headToHeadFirst = "";
let headToHeadSecond = "";
let headToHeadLeague = "all";
const HEAD_TO_HEAD_STORAGE_KEY = "emg-head-to-head-coaches";

function restoreHeadToHead() {
    headToHeadFirst = "";
    headToHeadSecond = "";
    try {
        const saved = JSON.parse(localStorage.getItem(HEAD_TO_HEAD_STORAGE_KEY));
        headToHeadFirst = coachProfiles.find((coach) => coach.id === saved?.first)?.nome || "";
        headToHeadSecond = coachProfiles.find((coach) => coach.id === saved?.second && coach.nome !== headToHeadFirst)?.nome || "";
    } catch (_) {}
}

function persistHeadToHead() {
    try {
        localStorage.setItem(HEAD_TO_HEAD_STORAGE_KEY, JSON.stringify({
            first: getCoachByShortName(headToHeadFirst)?.id || "",
            second: getCoachByShortName(headToHeadSecond)?.id || ""
        }));
    } catch (_) {}
}

function getSelectedEdition() {
    return selectedEditionId;
}

function getSelectedEditionName() {
    return emgEditions.find((edition) => edition.id === selectedEditionId).nome;
}

function renderEditionEmpty(copy) {
    return `<div class="edition-empty"><span class="history-kicker">${escapeAttribute(getSelectedEditionName())}</span><h3>O próximo capítulo está por escrever</h3><p>${escapeAttribute(copy)}</p><button type="button" class="history-button" onclick="selectEdition('fm26')">Revisitar o FM26</button></div>`;
}

function renderEditionSelector() {
    document.getElementById("homeEdition").innerHTML = emgEditions.map((edition) =>
        `<option value="${edition.id}" ${edition.id === selectedEditionId ? "selected" : ""}>${escapeAttribute(edition.nome)}</option>`
    ).join("");
    document.getElementById("editionSelector").innerHTML = `
        <span class="edition-caption">Edição</span>
        <div class="edition-tabs" role="group" aria-label="Edição do Football Manager">
            ${emgEditions.map((edition) => `<button type="button" onclick="selectEdition('${edition.id}')" aria-pressed="${edition.id === selectedEditionId}">${edition.nome}</button>`).join("")}
        </div>
        <span class="edition-status">${emgEditions.find((edition) => edition.id === selectedEditionId).estado}</span>`;
    document.getElementById("generalEditionLabel").textContent = `Pontos · ${getSelectedEditionName()}`;
    document.getElementById("historyTitle").textContent = selectedEditionId === "all" ? "A história EMG em números" : `${getSelectedEditionName()} em números`;
}

function selectEdition(editionId) {
    if (!emgEditions.some((edition) => edition.id === editionId)) return;
    selectedEditionId = editionId;
    headToHeadLeague = "all";
    removeStandingsTooltip();
    // Não deixar um modal da edição anterior aberto por cima da seleção nova.
    closeCoachModal();
    getMusicElement()?.pause();
    renderEditionSelector();
    syncGeneralScoreModes();
    renderGeneralTable();
    renderEditionHome();
    renderEditionHistory();
    renderHeadToHead();
}

function historyMatchMarkup(match) {
    const { league, fixture } = match;
    return `<button type="button" class="history-match" data-history-league="${escapeAttribute(league.id)}" data-history-fixture="${escapeAttribute(fixture.fixtureKey)}">
        <span class="history-match-teams">${escapeAttribute(fixture.home)} <strong>${escapeAttribute(getFixtureScoreLabel(fixture))}</strong> ${escapeAttribute(fixture.away)}</span>
        <span class="history-note">${escapeAttribute(league.nome)} · ${escapeAttribute(fixture.date)} · ${escapeAttribute(fixture.competition)}${fixture.note ? ` · ${escapeAttribute(fixture.note)}` : ""}</span>
        <span class="history-match-action">${fixture.report ? "Ver relatório ↗" : "Ver no calendário ↗"}</span>
    </button>`;
}

function bindHistoryMatches(root) {
    root.querySelectorAll("[data-history-fixture]").forEach((button) => button.addEventListener("click", () => {
        const league = leagues.find((entry) => entry.id === button.dataset.historyLeague);
        const fixture = league?.fixtures.find((entry) => entry.fixtureKey === button.dataset.historyFixture);
        if (!fixture) return;
        if (fixture.report) openMatchReport(fixture.report.id);
        else {
            openHistoryCompetition(league.id);
            selectLeagueCalendarRound(league.id, league.fixtureGroupBy === "round" ? String(fixture.round) : fixture.month);
            const rows = document.querySelectorAll(".league-calendar-card [data-fixture-key]");
            const row = [...rows].find((item) => item.dataset.fixtureKey === fixture.fixtureKey);
            row?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }));
    bindCoachLinks(root);
}

function historyNoun(count, singular) {
    return count === 1 ? singular : singular + "s";
}

function historyMatchGroup(title, matches, note = "") {
    return `<article class="history-card"><h3>${title}</h3>${note ? `<p class="history-note">${note}</p>` : ""}${matches.length
        ? `${historyMatchMarkup(matches[0])}${matches.length > 1 ? `<details class="history-more"><summary>Mais ${matches.length - 1} ${historyNoun(matches.length - 1, "jogo")}</summary>${matches.slice(1).map(historyMatchMarkup).join("")}</details>` : ""}`
        : `<p class="history-note">${title.startsWith("Maior vitória") ? "Sem vitórias registadas neste confronto." : "Sem jogos registados."}</p>`}</article>`;
}

function getHistoryChampion(league) {
    if (league.status !== "completed") return null;
    if (!league.torneio) return league.tabela.find((team) => team.pos === 1);
    const final = league.fixtures.find((fixture) => fixture.round === "final");
    if (!final || !getFixtureOutcome(final, final.home)) return null;
    const winner = final.homeGoals === final.awayGoals ? final.winner : final.homeGoals > final.awayGoals ? "home" : "away";
    return winner ? league.tabela.find((team) => team.equipa === final[winner]) : null;
}

function openHistoryCompetition(leagueId) {
    if (activeLeagueId !== leagueId) selectMainLeague(leagueId);
    setActiveTab("past");
}

function homeIcon(symbol) {
    const paths = {
        crown: "M2 6l5.5 4L12 3l4.5 7L22 6l-2.5 10h-15ZM5 20h14",
        shield: "M12 2l8.5 3v6c0 5-4 9-8.5 11-4.5-2-8.5-6-8.5-11V5ZM12 6.5l1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3L7.2 10l3.3-.5Z",
        replay: "M3 4v5h5M3.5 9a9 9 0 1 1 .2 6M10 8.5v7l5.5-3.5Z",
        arrow: "M4 12H20M14 6L20 12L14 18",
        more: "M9 5L16 12L9 19"
    };
    return `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[symbol]}"/></svg>`;
}

function homeBadge(league, name) {
    const logo = getLeagueTeamLogo(league, name);
    return logo ? `<img class="home-badge ${league.torneio ? "flag" : ""}" alt="" src="${escapeAttribute(logo)}">` : "";
}

function homeCompetition(league) {
    const champion = getHistoryChampion(league);
    return `<button type="button" class="home-competition" onclick="openHistoryCompetition('${league.id}')">
        ${champion ? homeBadge(league, champion.equipa) : ""}
        <span><small>${escapeAttribute(league.nome)}</small><b>${escapeAttribute(champion?.equipa || "Por decidir")}</b></span>
        <span>${escapeAttribute(champion ? champion.jogador || "Treinador PC" : league.statusLabel)}</span>
        ${homeIcon("more")}
    </button>`;
}

function homeMatch({ league, fixture }) {
    const label = league.torneio ? fixture.competition : league.nome;
    return `<button type="button" class="home-result" data-history-league="${league.id}" data-history-fixture="${escapeAttribute(fixture.fixtureKey)}">
        <small>${escapeAttribute(label)} <span>· ${escapeAttribute(fixture.date)}</span></small>
        <span class="home-score">
            <span>${escapeAttribute(fixture.home)}</span>${homeBadge(league, fixture.home)}
            <b>${escapeAttribute(getFixtureScoreLabel(fixture))}</b>
            ${homeBadge(league, fixture.away)}<span>${escapeAttribute(fixture.away)}</span>
        </span>${homeIcon("more")}
    </button>`;
}

function homeHighlights(recap) {
    // Um jogo pode liderar os dois recordes. Mostrar primeiro o jogo com mais golos
    // e depois a maior goleada distinta, incluindo empates e jogos sem relatório.
    const first = recap.chaotic[0];
    if (!first) return [];
    const others = recap.humanMatches.filter((match) => match.fixture !== first.fixture);
    const second = getHistoryMatchLeaders(others, ({ fixture }) => Math.abs(fixture.homeGoals - fixture.awayGoals))[0];
    return second ? [first, second] : [first];
}

function renderEditionHome() {
    const root = document.getElementById("editionHome");
    const editionLeagues = getEditionLeagues(selectedEditionId);
    const standings = buildGeneralStandings(editionLeagues);
    if (!standings.length) {
        root.innerHTML = `<div class="edition-empty"><span class="history-kicker">${escapeAttribute(getSelectedEditionName())}</span>
            <h1>O próximo capítulo está por escrever</h1>
            <p>À espera do primeiro sorteio. Os pontos de cada edição começam do zero.</p>
            <button type="button" class="home-primary" onclick="setActiveTab('draw')">Sorteios ${homeIcon("arrow")}</button>
            <button type="button" class="history-button" onclick="selectEdition('fm26')">Revisitar o FM26</button></div>`;
        return;
    }
    const live = editionLeagues.find((league) => league.status === "live");
    const leader = standings[0];
    const coach = getCoachByShortName(leader.jogador);
    const media = coach && resolveCoachMedia(coach);
    const portrait = media?.profilePhotos.find((file) => file.endsWith("/" + coach.assetFolder + "_profile.webp"))
        || media?.profilePhotos[0] || media?.cardPhoto;
    const label = selectedEditionId === "all" ? "Líder histórico" : live ? "Líder provisório" : "Campeão da Liga EMG";
    const recap = buildEditionRetrospective(selectedEditionId);
    const matches = live ? recap.humanMatches.filter((match) => match.league === live)
        .sort((a, b) => getFixtureDateSortValue(b.fixture) - getFixtureDateSortValue(a.fixture)).slice(0, 2)
        : homeHighlights(recap);
    const news = live?.livePages?.find((page) => page.id === "noticias")?.news?.[0];
    const podium = standings.slice(1, 3).map((entry) => {
        const profile = getCoachByShortName(entry.jogador);
        const photo = profile && resolveCoachMedia(profile).cardPhoto;
        const rank = 1 + standings.filter((other) => other.total > entry.total).length;
        return `<div class="home-runner" data-rank="${rank}">
            <b>${rank}.º</b>${photo ? `<img src="${escapeAttribute(photo)}" alt="">` : ""}
            ${getCoachLinkMarkup(entry.jogador)}
            <strong>${formatPoints(entry.total)} <small>pts</small></strong>
        </div>`;
    }).join("");

    root.innerHTML = `
        <section class="home-cover">
            <div class="home-width">
                ${portrait ? `<img class="home-portrait" alt="" src="${escapeAttribute(portrait)}">` : ""}
                <div class="home-story">
                    <div class="home-kicker">${homeIcon("crown")} ${label} <span>${escapeAttribute(getSelectedEditionName())}</span></div>
                    <h1>${getCoachLinkMarkup(leader.jogador)} <strong>${formatPoints(leader.total)} <small>pts</small></strong></h1>
                    <p>${live ? "Classificação provisória com os pontos em projeção." : "Uns levam os títulos. Outros levam as desculpas."}</p>
                    <div class="home-actions">
                        <button class="home-primary" type="button" onclick="setActiveTab('general')">Ver classificação ${homeIcon("arrow")}</button>
                        <button class="home-duel" type="button" onclick="openHeadToHead()" aria-controls="headToHead" title="Compara os resultados de dois treinadores">
                            <span aria-hidden="true">VS</span> Frente a frente ${homeIcon("arrow")}
                        </button>
                    </div>
                    <div class="home-podium">${podium}</div>
                </div>
            </div>
        </section>
        <div class="home-width home-recap">
            <section>
                <div class="home-heading home-honours"><h2>${homeIcon("shield")}${live ? "Competições" : "Campeões por competição"}</h2></div>
                ${editionLeagues.map(homeCompetition).join("")}
                ${news ? `<button type="button" class="home-news" onclick="openLeagueNewsArticle('${live.id}', 0)">Notícias · ${escapeAttribute(news.cardTitle || news.title)} ${homeIcon("arrow")}</button>` : ""}
            </section>
            <section>
                <div class="home-heading"><h2>${homeIcon("replay")}${live ? "Últimos jogos" : "Jogos para recordar"}</h2></div>
                ${matches.map(homeMatch).join("") || "<p>A aguardar os primeiros resultados.</p>"}
            </section>
        </div>`;
    bindHistoryMatches(root);
}

function openHeadToHead() {
    if (getTabFromHash() !== "summary") setActiveTab("summary");
    const target = document.getElementById("headToHead");
    target?.querySelector("select")?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
}

function updateHeadToHead(field, value) {
    if (field === "first") {
        if (value && (!getCoachByShortName(value) || value === headToHeadSecond)) return;
        headToHeadFirst = value;
    } else if (field === "second") {
        if (value && (!getCoachByShortName(value) || value === headToHeadFirst)) return;
        headToHeadSecond = value;
    } else headToHeadLeague = value;
    persistHeadToHead();
    renderHeadToHead();
}

function swapHeadToHead() {
    [headToHeadFirst, headToHeadSecond] = [headToHeadSecond, headToHeadFirst];
    persistHeadToHead();
    renderHeadToHead();
    document.querySelector(".h2h-swap")?.focus();
}

function renderHeadToHeadPortrait(name, side) {
    const coach = getCoachByShortName(name);
    if (!coach) return "";
    const media = resolveCoachMedia(coach);
    const photo = media.cardPhoto;
    if (!photo) return "";
    return `<img class="h2h-portrait h2h-portrait-${side}" src="${escapeAttribute(photo)}" alt="" aria-hidden="true" loading="lazy">`;
}

function renderHeadToHead() {
    const root = document.getElementById("headToHead");
    const editionLeagues = getEditionLeagues(selectedEditionId);
    if (!editionLeagues.length) {
        root.innerHTML = renderEditionEmpty("Os confrontos do FM27 começam quando houver jogos registados.");
        return;
    }
    const options = (selected, excluded) => `<option value=""${selected ? "" : " selected"}>Escolher treinador</option>` + [...coachProfiles].filter((coach) => coach.nome !== excluded).sort((a, b) => a.nome.localeCompare(b.nome, "pt")).map((coach) => `<option${selected === coach.nome ? " selected" : ""} value="${escapeAttribute(coach.nome)}">${escapeAttribute(coach.nome)}</option>`).join("");
    const hasPair = Boolean(headToHeadFirst && headToHeadSecond);
    const stats = hasPair ? buildCoachHeadToHead(selectedEditionId, headToHeadFirst, headToHeadSecond, headToHeadLeague) : null;
    const max = Math.max(1, stats?.matches || 0);
    root.innerHTML = `
        <div class="history-heading panel-head"><div><span class="history-kicker">Rivalidades · ${getSelectedEditionName()}</span><h2>Frente a frente</h2><p>Escolhe dois treinadores e revisita os confrontos entre eles.</p></div><button type="button" class="history-button" onclick="document.getElementById('summaryView').scrollIntoView({ behavior: 'smooth', block: 'start' })">Voltar aos números ↑</button></div>
        <div class="history-filters"><label>Treinador<select onchange="updateHeadToHead('first', this.value)">${options(headToHeadFirst, headToHeadSecond)}</select></label><button type="button" class="history-button h2h-swap" onclick="swapHeadToHead()" aria-label="Trocar lados dos treinadores" title="Trocar lados">⇄</button><label>Adversário<select onchange="updateHeadToHead('second', this.value)">${options(headToHeadSecond, headToHeadFirst)}</select></label><label>Competição<select onchange="updateHeadToHead('league', this.value)"><option value="all">Todas as competições</option>${editionLeagues.map((league) => `<option value="${league.id}"${headToHeadLeague === league.id ? " selected" : ""}>${escapeAttribute(league.nome)}</option>`).join("")}</select></label></div>
        ${hasPair ? `<div class="h2h-scoreboard">${renderHeadToHeadPortrait(headToHeadFirst, "left")}${renderHeadToHeadPortrait(headToHeadSecond, "right")}<div>${getCoachLinkMarkup(headToHeadFirst)}<strong>${stats.wins}</strong><span>${historyNoun(stats.wins, "vitória")}</span><small>${stats.goalsFor} ${historyNoun(stats.goalsFor, "golo")}</small></div><div><span>${stats.matches} ${historyNoun(stats.matches, "jogo")}</span><strong>${stats.draws}</strong><span>${historyNoun(stats.draws, "empate")}</span></div><div>${getCoachLinkMarkup(headToHeadSecond)}<strong>${stats.losses}</strong><span>${historyNoun(stats.losses, "vitória")}</span><small>${stats.goalsAgainst} ${historyNoun(stats.goalsAgainst, "golo")}</small></div></div>
        <div class="h2h-balance" aria-hidden="true"><span style="flex:${stats.wins / max}"></span><span style="flex:${stats.draws / max}"></span><span style="flex:${stats.losses / max}"></span></div>
        <p class="history-note">Só contam confrontos registados entre os dois treinadores. Os desempates por penáltis mantêm o empate no registo V/E/D; o vencedor do desempate é indicado no jogo. A Escócia tem um calendário parcial.</p>
        ${stats.matches ? `<div class="history-grid">${historyMatchGroup(`Maior vitória · ${escapeAttribute(headToHeadFirst)}`, stats.firstWins)}${historyMatchGroup(`Maior vitória · ${escapeAttribute(headToHeadSecond)}`, stats.secondWins)}</div><details class="history-card history-more" open><summary>Todos os confrontos · ${stats.matches}</summary><div class="history-match-list">${[...stats.records].sort((a, b) => a.league === b.league ? getFixtureDateSortValue(b.fixture) - getFixtureDateSortValue(a.fixture) || b.index - a.index : editionLeagues.indexOf(a.league) - editionLeagues.indexOf(b.league)).map(historyMatchMarkup).join("")}</div></details>` : `<div class="history-card"><p>Ainda não há confrontos registados entre estes treinadores nesta seleção.</p></div>`}` : `<div class="history-card"><p>Escolhe os dois treinadores para ver o frente a frente.</p></div>`}`;
    bindHistoryMatches(root);
}

function renderEditionHistory() {
    const root = document.getElementById("editionHistory");
    const recap = buildEditionRetrospective(selectedEditionId);
    if (!recap.competitions.length) {
        root.innerHTML = renderEditionEmpty("Os recordes e os momentos do FM27 vão nascer dos resultados da nova edição.");
        return;
    }
    const runCard = (title, runs) => `<article class="history-card"><h3>${title}</h3>${runs.map((run) => `<p><strong>${run.length} jogos · ${getCoachLinkMarkup(run.team.jogador)}</strong><br><span class="history-note">${escapeAttribute(run.team.equipa)} · ${escapeAttribute(run.league.nome)}<br>${run.start.date} a ${run.end.date}</span></p>`).join("") || `<p class="history-note">Sem sequências registadas.</p>`}</article>`;
    root.innerHTML = `
        <div class="history-totals">${[[recap.competitions.length, "competições"], [recap.matches.length, "resultados registados"], [recap.goals, "golos nos jogos registados"], [recap.reports, "relatórios de jogo"]].map(([value, label]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join("")}</div>
        <p class="history-note">Resultados registados, sem golos de desempates por penáltis. Escócia: calendário parcial e sem relatórios; os restantes jogos publicados e as tabelas finais são preservados.</p>
        <div class="history-grid">${historyMatchGroup("Maior goleada", recap.biggestWins, "Diferença de golos · jogos com participação EMG.")}${historyMatchGroup("Jogo com mais golos", recap.chaotic, "Soma dos golos das duas equipas · jogos com participação EMG.")}
        <article class="history-card"><h3>Maior surpresa</h3>${recap.surprises.map(({ league, team, gain }) => `<p>${getCoachLinkMarkup(team.jogador)}<br><strong>+${gain} lugares face à previsão</strong><br><span class="history-note">${team.equipa} · ${league.nome} · previsto ${team.prevista}.º → ${team.pos}.º</span></p>`).join("") || "Sem subidas face à previsão."}</article>
        ${runCard("Maior série de vitórias", recap.winningRuns)}${runCard("Maior série de derrotas", recap.losingRuns)}</div>
        <p class="history-note">Sequências dos treinadores EMG: apenas jogos da liga na Croácia e jogos do Mundial. A Escócia fica de fora por ter calendário parcial. Datas referem-se ao calendário do save.</p>
        <h2 class="history-section-title">Ataques e defesas por competição</h2><p class="history-note">Entre equipas de treinadores EMG. Na Escócia e na Croácia conta a tabela da liga; no Mundial, o torneio completo. Médias por jogo, com empates preservados.</p>
        <div class="history-champions">${recap.competitions.map((league) => {
            const entries = recap.teamStats.filter((entry) => entry.league === league && entry.games > 0);
            const attack = Math.max(...entries.map((entry) => entry.gf / entry.games));
            const defense = Math.min(...entries.map((entry) => entry.ga / entry.games));
            const leaders = (key, maximum) => entries.filter((entry) => Math.abs(entry[key] / entry.games - maximum) < 0.000001).map((entry) => `${escapeAttribute(entry.team.jogador)} · ${(entry[key] / entry.games).toFixed(2).replace(".", ",")} por jogo (${entry[key]}/${entry.games}J)`).join("<br>");
            return `<article class="history-card"><span class="history-kicker">${league.nome}</span><h3>Melhor ataque</h3><p>${leaders("gf", attack) || "Sem dados"}</p><h3>Melhor defesa</h3><p>${leaders("ga", defense) || "Sem dados"}</p></article>`;
        }).join("")}</div>
        <h2 class="history-section-title">Jogos de decisão</h2><div class="history-grid">${recap.titleDecisions.map((match) => historyMatchGroup(`${escapeAttribute(match.league.nome)} · Título assegurado`, [match], `${escapeAttribute(match.champion.equipa)} já somava mais pontos do que qualquer rival poderia alcançar. Critério estrito, sem antecipar desempates.`)).join("")}
        ${recap.competitions.filter((league) => !league.torneio && recap.matches.some((match) => match.league === league && match.fixture.round === "cup-final")).map((league) => historyMatchGroup(`${escapeAttribute(league.nome)} · Finais de taças`, recap.matches.filter((match) => match.league === league && match.fixture.round === "cup-final"))).join("")}
        ${recap.competitions.filter((league) => league.torneio).map((league) => historyMatchGroup(`${escapeAttribute(league.nome)} · Pódio`, recap.matches.filter((match) => match.league === league && ["final", "3p"].includes(match.fixture.round)), "Os jogos que decidiram o título e o terceiro lugar.")).join("")}
        ${recap.competitions.filter((league) => league.torneio).map((league) => historyMatchGroup(`${escapeAttribute(league.nome)} · Eliminações EMG`, recap.humanMatches.filter((match) => {
            if (match.league !== league || !["r32", "r16", "qf", "sf"].includes(match.fixture.round)) return false;
            const fixture = match.fixture;
            const loser = fixture.homeGoals === fixture.awayGoals ? (fixture.winner === "home" ? "away" : fixture.winner === "away" ? "home" : null) : fixture.homeGoals < fixture.awayGoals ? "home" : "away";
            return loser && (loser === "home" ? match.homeCoach : match.awayCoach);
        }), "Derrotas nas eliminatórias; a fase de grupos pode decidir-se por vários resultados.")).join("")}</div>`;
    bindHistoryMatches(root);
}

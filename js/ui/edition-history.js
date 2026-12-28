let selectedEditionId = leagues[0]?.editionId || "all";
let lastDuel = null;
let pendingCoach = "";
let duelPinRight = false;
let editingDuelPin = false;
let headToHeadFirst = "";
let headToHeadSecond = "";
let headToHeadLeague = "all";
const HEAD_TO_HEAD_STORAGE_KEY = "emg-head-to-head-coaches";

function restoreHeadToHead() {
    duelPinRight = editingDuelPin = false;
    pendingCoach = "";
    headToHeadFirst = "";
    headToHeadSecond = "";
    try {
        const saved = JSON.parse(localStorage.getItem(HEAD_TO_HEAD_STORAGE_KEY));
        duelPinRight = saved?.pinRight === true;
        headToHeadFirst = coachProfiles.find((coach) => coach.id === saved?.first)?.nome || "";
        headToHeadSecond = coachProfiles.find((coach) => coach.id === saved?.second && coach.nome !== headToHeadFirst)?.nome || "";
    } catch (_) {}
    lastDuel = headToHeadFirst && headToHeadSecond ? [headToHeadFirst, headToHeadSecond, duelPinRight] : null;
}

function persistHeadToHead() {
    if (!headToHeadFirst || !headToHeadSecond) return;
    lastDuel = [headToHeadFirst, headToHeadSecond, duelPinRight];
    try {
        localStorage.setItem(HEAD_TO_HEAD_STORAGE_KEY, JSON.stringify({
            pinRight: duelPinRight,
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
    document.getElementById("editionSelector").innerHTML = editionMenu("siteEdition", selectedEditionId, "selectEdition");
    document.getElementById("generalEditionLabel").textContent = `Pontos · ${getSelectedEditionName()}`;
}

function selectEdition(editionId) {
    if (!emgEditions.some((edition) => edition.id === editionId)) return;
    selectedEditionId = editionId;
    editingDuelPin = false;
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

function openDuelFixture(button, league, fixture) {
    const dialog = document.getElementById("duelFixture");
    const coaches = [fixture.home, fixture.away].map(team => getLeagueTeamEntry(league, team)?.jogador);
    dialog.innerHTML = `<form method="dialog"><h2>Ficha do calendário</h2><button autofocus>Fechar ×</button></form>
        <p>${league.nome} · ${fixture.date} · ${fixture.competition}</p>
        ${button.querySelector(".match").outerHTML}
        <p>${coaches.map(escapeAttribute).join("　 /　 ")}</p>
        ${fixture.note ? `<p>${escapeAttribute(fixture.note)}</p>` : ""}
        <button type="button" class="link">Ver no calendário ↗</button>`;
    dialog.querySelector(".link").onclick = () => {
        dialog.close();
        jumpToFixture(league, fixture);
    };
    dialog.showModal();
}

function jumpToFixture(league, fixture) {
    openHistoryCompetition(league.id);
    selectLeagueCalendarRound(league.id, league.fixtureGroupBy === "round" ? String(fixture.round) : fixture.month);
    const rows = document.querySelectorAll(".league-calendar-card [data-fixture-key]");
    const row = [...rows].find(item => item.dataset.fixtureKey === fixture.fixtureKey);
    row?.scrollIntoView({ block: "center" });
}

function bindHistoryMatches(root) {
    root.querySelectorAll("[data-history-fixture]").forEach((button) => button.addEventListener("click", () => {
        const league = leagues.find((entry) => entry.id === button.dataset.historyLeague);
        const fixture = league?.fixtures.find((entry) => entry.fixtureKey === button.dataset.historyFixture);
        if (!fixture) return;
        if (fixture.report) openMatchReport(fixture.report.id);
        else if (root.id === "headToHead") openDuelFixture(button, league, fixture);
        else jumpToFixture(league, fixture);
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
    if (document.getElementById("leaguePanel").dataset.league !== leagueId) selectMainLeague(leagueId);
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

function fameNewsContext(rule, coach, record) {
    const evidence = String(record?.evidence ?? rule.earned[coach.id] ?? "");
    const score = evidence.replace(/[–—]/g, "-");
    const matches = [];
    for (const league of leagues) {
        if (record?.edition && league.editionId !== record.edition) continue;
        if (record?.competition && league.id !== record.competition) continue;
        for (const f of league.fixtures) {
            if (!Number.isFinite(f.homeGoals) || !Number.isFinite(f.awayGoals)) continue;
            if (record?.event && record.event === f.fixtureKey ||
                score === `${f.home} ${f.homeGoals}-${f.awayGoals} ${f.away}`) {
                matches.push(`${f.competition} · ${f.date}`);
            }
        }
    }
    return `<span class="fame-news-context">${matches.length === 1 ? `<span>${escapeAttribute(matches[0])}</span>` : ""}${escapeAttribute(evidence)}</span>`;
}
function renderFameNews(now = Date.now()) {
    const slides = activeFameNews("all", now);
    if (!slides.length) return "";
    const items = slides.map(({coach, rule, record}, index) => {
        const media = resolveCoachMedia(coach);
        const portrait = media.profilePhotos.find(file => file.endsWith("/" + coach.assetFolder + "_profile.webp")) || media.cardPhoto;
        const diamonds = rule.level === 2 ? "◆◆◆" : "◆◆";
        const title = record.title || rule.name;
        const paragraphs = record.paragraphs || [rule.description];
        const article = paragraphs.map(text => {
            const parts = text.split(title).map(escapeAttribute);
            return `<p>${parts.join("<b>" + escapeAttribute(title) + "</b>")}</p>`;
        }).join("");
        return `<button type="button" class="fame-news-slide level-${rule.level}" aria-haspopup="dialog"
            aria-controls="fameStory${index}" ${index ? "hidden" : ""}>
            <span class="fame-photo" data-coach="${escapeAttribute(coach.id)}"><img src="${escapeAttribute(portrait)}" alt=""></span>
            <span><small>${diamonds}　${rule.level === 2 ? "Lendário" : "Raro"} · ${escapeAttribute(coach.nome)}</small>
            <strong>${escapeAttribute(title)}</strong></span>
            ${fameNewsContext(rule, coach, record)}
            <span class="fame-news-link">Ler notícia →</span>
        </button>
        <dialog id="fameStory${index}" class="fame-story level-${rule.level}" aria-labelledby="fameHeadline${index}">
            <form method="dialog"><button aria-label="Fechar notícia" autofocus>×</button></form>
            <small>${diamonds}　${escapeAttribute(record.dateline || rule.name)}</small>
            <h2 id="fameHeadline${index}">${escapeAttribute(record.headline || title)}</h2>
            <p><b>${escapeAttribute(record.evidence ?? rule.earned[coach.id])}</b></p>
            ${article}
            <button type="button" data-coach="${escapeAttribute(coach.id)}" data-rule="${escapeAttribute(rule.id)}">Ver a descoberta no perfil de ${escapeAttribute(coach.nome)} →</button>
        </dialog>`;
    });
    return `<section class="home-width fame-news" aria-label="Achievements descobertos">
        ${items.join("")}
        ${slides.length > 1 ? `<div class="fame-news-nav">
            <button type="button" aria-label="Notícia anterior" data-step="-1">‹</button>
            <span>01 / ${String(slides.length).padStart(2, "0")}</span>
            <button type="button" aria-label="Notícia seguinte" data-step="1">›</button>
            <button type="button" aria-label="Pausar notícias" data-pause>Ⅱ</button>
        </div>` : ""}
    </section>`;
}

let fameNewsTimer;
function bindFameNews(root) {
    const box = root.querySelector(".fame-news");
    if (!box) return;
    const slides = [...box.querySelectorAll(".fame-news-slide")];
    const pause = box.querySelector("[data-pause]");
    let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let startX = null;
    let dragged = false;
    function step(direction) {
        const current = slides.findIndex(slide => !slide.hidden);
        const next = (current + direction + slides.length) % slides.length;
        slides[current].hidden = true;
        slides[next].hidden = false;
        box.querySelector(".fame-news-nav span").textContent =
            [next + 1, slides.length].map(value => String(value).padStart(2, "0")).join(" / ");
    }
    slides.forEach(button => {
        const dialog = document.getElementById(button.getAttribute("aria-controls"));
        const link = dialog.querySelector("[data-rule]");
        link.onclick = () => {
            dialog.close();
            openFameNews(link.dataset.coach, link.dataset.rule);
        };
        dialog.onclick = event => {
            if (event.target !== dialog) return;
            const rect = dialog.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
        };
        button.onclick = event => {
            if (!dragged || !event.detail) dialog.showModal();
        };
        if (!pause) return;
        button.onpointerdown = event => {
            if (!event.isPrimary || event.button !== 0) return;
            dragged = false;
            startX = event.clientX;
            button.setPointerCapture(event.pointerId);
        };
        button.onpointercancel = () => { startX = null; };
        button.onpointerup = event => {
            if (startX === null) return;
            const distance = event.clientX - startX;
            startX = null;
            dragged = Math.abs(distance) > 36;
            if (dragged) step(distance < 0 ? 1 : -1);
        };
    });
    if (!pause) return;
    box.querySelectorAll("[data-step]").forEach(button => {
        button.onclick = () => step(Number(button.dataset.step));
    });
    function updatePause() {
        pause.textContent = paused ? "▷" : "Ⅱ";
        pause.setAttribute("aria-label", paused ? "Retomar notícias" : "Pausar notícias");
    }
    pause.onclick = event => {
        paused = !paused;
        updatePause();
        if (!paused && event.detail) pause.blur();
    };
    updatePause();
    fameNewsTimer = setInterval(() => {
        if (!paused && !document.hidden && box.offsetWidth && startX === null &&
            !box.matches(":hover,:focus-within") && !box.querySelector("dialog[open]")) step(1);
    }, 8000);
}

function openFameNews(coachId, ruleId) {
    openCoachModal(coachId);
    fameScope = "all";
    showAllFames = false;
    fameLevel = -1;
    setCoachModalView("fames");
    const card = document.querySelector(`#coachFames [data-fame-id="${ruleId}"]`);
    const group = card?.closest("details");
    if (group) group.open = true;
    card?.scrollIntoView({ block: "nearest" });
}

function renderEditionHome() {
    if (fameNewsTimer) clearInterval(fameNewsTimer);
    const root = document.getElementById("editionHome");
    const editionLeagues = getEditionLeagues("all");
    const standings = buildGeneralStandings(editionLeagues);
    if (!standings.length) {
        root.innerHTML = `<div class="edition-empty"><span class="history-kicker">Histórico EMG</span>
            <h1>O próximo capítulo está por escrever</h1>
            <p>À espera do primeiro sorteio. Os pontos de cada edição começam do zero.</p>
            <button type="button" class="home-primary" onclick="setActiveTab('draw')">Sorteios ${homeIcon("arrow")}</button>
            </div>`;
        return;
    }
    const live = editionLeagues.find((league) => league.status === "live");
    const leader = standings[0];
    const coach = getCoachByShortName(leader.jogador);
    const media = coach && resolveCoachMedia(coach);
    const portrait = media?.profilePhotos.find((file) => file.endsWith("/" + coach.assetFolder + "_profile.webp"))
        || media?.profilePhotos[0] || media?.cardPhoto;
    const label = "Líder histórico";
    const recap = buildEditionRetrospective("all");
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
                    <div class="home-kicker">${homeIcon("crown")} ${label} <span>Histórico EMG</span></div>
                    <h1>${getCoachLinkMarkup(leader.jogador)} <strong>${formatPoints(leader.total)} <small>pts</small></strong></h1>
                    <p>${live ? "Classificação provisória com os pontos em projeção." : "Uns levam os títulos. Outros levam as desculpas."}</p>
                    <div class="home-actions">
                        <button class="home-primary" type="button" onclick="selectEdition('all'); setActiveTab('general')">Ver classificação ${homeIcon("arrow")}</button>
                        <button class="home-duel" type="button" onclick="selectEdition('all'); openHeadToHead()" aria-controls="headToHead" title="Compara os resultados de dois treinadores">
                            <span aria-hidden="true">VS</span> Frente a frente ${homeIcon("arrow")}
                        </button>
                    </div>
                    <div class="home-podium">${podium}</div>
                </div>
            </div>
        </section>
        ${renderFameNews()}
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
    bindFameNews(root);
    bindHistoryMatches(root);
}

function openHeadToHead() {
    setActiveTab("duel");
    document.querySelector("#duelLeague .league-main-select")?.focus({ preventScroll: true });
}

function selectDuel(first, second, pinRight = false) {
    if (!getCoachByShortName(first) || !getCoachByShortName(second) || first === second) return;
    duelPinRight = pinRight;
    editingDuelPin = false;
    headToHeadFirst = first;
    headToHeadSecond = second;
    pendingCoach = "";
    persistHeadToHead();
    renderHeadToHead();
    document.querySelector("#duelHero")?.focus({ preventScroll: true });
}

function pickDuelCoach(name) {
    if (!getCoachByShortName(name)) return;
    if (!pendingCoach && headToHeadFirst && headToHeadSecond) {
        const replaceRight = editingDuelPin ? duelPinRight : !duelPinRight;
        if (headToHeadFirst === name || headToHeadSecond === name) return;
        return replaceRight ? selectDuel(headToHeadFirst, name, duelPinRight)
            : selectDuel(name, headToHeadSecond, duelPinRight);
    }
    if (pendingCoach && pendingCoach !== name) return selectDuel(pendingCoach, name);
    pendingCoach = pendingCoach === name ? "" : name;
    headToHeadFirst = pendingCoach;
    headToHeadSecond = "";
    editingDuelPin = duelPinRight = false;
    renderHeadToHead();
    document.querySelector("#headToHead [data-coach-index='" + coachProfiles.findIndex(c => c.nome === name) + "']")?.focus({ preventScroll: true });
}

function selectDuelLeague(id) {
    updateHeadToHead("league", id);
}

function updateHeadToHead(field, value) {
    if (field === "league") {
        headToHeadLeague = value;
        renderHeadToHead();
        document.querySelector("#duelLeague .league-main-select")?.focus({ preventScroll: true });
        return;
    }
    const first = field === "first" ? value : headToHeadFirst;
    const second = field === "second" ? value : headToHeadSecond;
    if (first && second) return selectDuel(first, second);
    if (!getCoachByShortName(value)) return;
    headToHeadFirst = first;
    headToHeadSecond = second;
    pendingCoach = value;
    renderHeadToHead();
}

function swapHeadToHead() {
    if (!headToHeadFirst || !headToHeadSecond) return;
    selectDuel(headToHeadSecond, headToHeadFirst, !duelPinRight);
}

function duelGame(match, compact = false, latest = false) {
    const { league, fixture: f } = match;
    const flag = team => {
        const logo = getLeagueTeamLogo(league, team);
        return logo ? `<img alt="" src="${escapeAttribute(logo)}" loading="lazy">` : "";
    };
    const teams = `<span class="match"><span class="teams home">${escapeAttribute(f.home)}${flag(f.home)}</span>
        <span class="result">${escapeAttribute(getFixtureScoreLabel(f))}</span>
        <span class="teams away">${flag(f.away)}${escapeAttribute(f.away)}</span></span>`;
    const meta = `<span class="meta"><b>${latest ? "Último · " : ""}${league.nome} · ${f.date}</b>
        <span>${f.competition}${f.note ? " · " + escapeAttribute(f.note) : ""}</span></span>`;
    return `<button type="button" class="${compact ? "matchBtn" : "record"}" data-history-league="${league.id}" data-history-fixture="${escapeAttribute(f.fixtureKey)}">
        ${compact ? teams + meta : meta + teams}
        <span class="link">${f.report ? "Ver relatório ↗" : "Ficha do jogo ↗"}</span></button>`;
}

function duelSuggestions(pairs, first, second) {
    const pool = pairs.filter(p => !([first, second].includes(p.first) && [first, second].includes(p.second)));
    const used = new Set();
    const gap = p => Math.abs(p.wins - p.losses);
    const rate = p => (p.goalsFor + p.goalsAgainst) / p.matches;
    const types = [
        ["Mais encontros", p => p.matches, p => p.matches + " " + historyNoun(p.matches, "jogo")],
        ["Mais equilibrado", p => -gap(p), p => p.wins + " – " + p.losses + " em vitórias"],
        ["Maior domínio", gap, p => gap(p) + " " + historyNoun(gap(p), "vitória") + " de diferença"],
        ["Mais golos por jogo", rate, p => rate(p).toFixed(2).replace(".", ",") + " golos por jogo"]
    ];
    return types.map(([title, metric, describe]) => {
        const sorted = pool.slice().sort((a, b) => metric(b) - metric(a) || b.matches - a.matches);
        const pair = sorted.find(p => !used.has(p) && metric(p) === metric(sorted[0]));
        if (!pair) return "";
        used.add(pair);
        return `<button type="button" data-pair="${pairs.indexOf(pair)}"><small>${title} ↗</small>
            <span class="versus">${pair.first} <i>VS</i> ${pair.second}</span>${describe(pair)}</button>`;
    }).join("");
}

function renderHeadToHead() {
    const root = document.getElementById("headToHead");
    const leaguesInEdition = getEditionLeagues(selectedEditionId);
    if (!leaguesInEdition.length) {
        root.innerHTML = renderEditionEmpty("Os confrontos do FM27 começam quando houver jogos registados.");
        return;
    }
    const pairs = getRivalries(selectedEditionId, headToHeadLeague);
    const custom = Boolean(headToHeadFirst && headToHeadSecond);
    const featured = pendingCoach ? null : featuredRivalry(pairs);
    const first = custom ? headToHeadFirst : featured?.first;
    const second = custom ? headToHeadSecond : featured?.second;
    const stats = custom ? buildCoachHeadToHead(selectedEditionId, first, second, headToHeadLeague) : featured;
    const photo = name => escapeAttribute(resolveCoachMedia(getCoachByShortName(name)).cardPhoto || "");
    const count = (n, noun) => n + " " + historyNoun(n, noun);
    const pinned = custom ? (duelPinRight ? second : first) : pendingCoach;
    const target = editingDuelPin ? pinned : duelPinRight ? first : second;
    const lock = '<svg width="12" height="14" viewBox="0 0 16 18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2" y="7" width="12" height="9" rx="1"/><path d="M5 7V5a3 3 0 016 0v2"/></svg>';
    const score = (name, value, goals) => `<div class="score">
        <button type="button" class="duel-edit" data-edit-right="${name === second}" aria-pressed="${custom && name === target}" aria-label="Alterar ${name}${name === pinned ? ', treinador fixo' : ''}">
            ${name === pinned ? lock + " Fixo · " : custom ? "Adversário · " : ""}Alterar
        </button><div class="name">${getCoachLinkMarkup(name)}</div>
        <strong>${value}</strong><span>${historyNoun(value, "vitória")}</span><small>${count(goals, "golo")}</small></div>`;
    const best = (name, games) => `<div class="card"><label>Maior vitória　/　${name}</label>
        ${games.map(m => duelGame(m, true)).join("") || "Sem vitórias nesta seleção."}</div>`;
    const gap = stats ? Math.abs(stats.wins - stats.losses) : 0;
    const caption = !stats?.matches ? "Ainda não há confrontos registados nesta seleção."
        : gap ? `<b>${stats.wins > stats.losses ? first : second}</b> leva ${count(gap, "vitória")} de vantagem.`
        : stats.draws === stats.matches ? "Todos os jogos terminaram empatados." : "Igualdade em vitórias. Quem vai desempatar?";
    const records = [...(stats?.records || [])].sort((a, b) => a.league === b.league
        ? getFixtureDateSortValue(b.fixture) - getFixtureDateSortValue(a.fixture) || b.index - a.index
        : leaguesInEdition.indexOf(a.league) - leaguesInEdition.indexOf(b.league));
    const suggestions = duelSuggestions(pairs, first, second);
    const saved = lastDuel && !custom;
    root.innerHTML = `
        <div class="toolbar"><h1>Frente a frente</h1>
            ${competitionMenu("duelLeague", "Competição", headToHeadLeague, [
                { id: "all", nome: "Todas as competições" }, ...leaguesInEdition
            ], "selectDuelLeague")}
        </div>
        ${stats ? `<section id="duelHero" tabindex="-1" aria-live="polite">
            <img class="portrait" src="${photo(first)}" alt=""><img class="portrait right" src="${photo(second)}" alt="">
            <div class="kicker">${custom ? "O teu duelo" : "Rivalidade em destaque"}</div>
            <div class="duel">${score(first, stats.wins, stats.goalsFor)}
                <div class="score mid"><i>VS</i><strong>${stats.draws}</strong><span>${historyNoun(stats.draws, "empate")}</span><small>${count(stats.matches, "jogo")}</small></div>
                ${score(second, stats.losses, stats.goalsAgainst)}</div>
            <div class="balance" aria-hidden="true">${[stats.wins, stats.draws, stats.losses].map(n => `<i style="flex:${n};${n ? "" : "display:none"}"></i>`).join("")}</div>
            <div class="caption">${caption}</div>
        </section>` : pendingCoach ? `<section id="duelHero" tabindex="-1" aria-live="polite">
            <img class="portrait" src="${photo(pendingCoach)}" alt="">
            <div class="duel">
                <div class="score"><span>${lock} Fixo</span><div class="name">${pendingCoach}</div></div>
                <div class="mid"><i>VS</i></div>
                <div class="waiting">Escolhe um adversário ↓</div>
            </div>
        </section>` : ""}
        <section><div class="section"><h2>${editingDuelPin ? "Substituir " + pinned : pinned ? "Escolhe o adversário de " + pinned : "Escolhe o teu duelo"}</h2><div class="actions">
            ${saved ? '<button type="button" onclick="selectDuel(...lastDuel)">Última dupla</button>' : ""}
            ${stats ? '<button type="button" id="duelSwap">⇄　Trocar lados</button>' : ""}
        </div></div>
        <div id="duelFaces" style="--roster:${coachProfiles.length}">${coachProfiles.map((c, i) => {
            const side = pendingCoach ? Number(c.nome === pendingCoach) : !custom ? 0 : c.nome === first ? 1 : c.nome === second ? 2 : 0;
            return `<button type="button" class="tile" data-coach-index="${i}" aria-pressed="${Boolean(side)}" ${side ? `data-side="${c.nome === pinned ? "Fixo" : "Rival"}" ${custom ? "disabled" : ""} style="--side:var(--${side === 1 ? "a" : "b"})"` : ""}>
                <img alt="" src="${photo(c.nome)}"><b>${c.nome}</b></button>`;
        }).join("")}</div>
        <div class="hint"><span role="status">${editingDuelPin ? "O novo treinador fica fixado. O adversário mantém-se." : custom ? "Para mudar o treinador fixo, clica na fotografia de " + pinned + " no banner." : pendingCoach ? "Escolhe um adversário na galeria." : "Seleciona dois retratos para comparar os treinadores."}</span>
            ${pendingCoach || editingDuelPin ? '<button type="button" id="duelCancel">Cancelar</button>' : ""}</div></section>
        ${records.length ? `<div class="pair">${best(first, stats.firstWins)}${best(second, stats.secondWins)}</div>
            <div class="section"><h2>Histórico de jogos</h2><small>${count(stats.matches, "jogo")}</small></div>
            <div class="history-list"><div class="head"><span>Competição</span><span>Resultado</span><span>Detalhes</span></div>
            ${records.map((m, i) => duelGame(m, false, i === 0)).join("")}</div>` : ""}
        ${suggestions ? `<div class="section"><h2>Explora as rivalidades</h2></div><div id="duelSuggest">${suggestions}</div>` : ""}
        <p class="note">Só contam jogos registados entre treinadores EMG. O calendário escocês é parcial. Os desempates por penáltis contam como empates no balanço de vitórias, empates e derrotas.</p>`;
    root.querySelectorAll("[data-coach-index]").forEach(button => {
        button.onclick = () => pickDuelCoach(coachProfiles[button.dataset.coachIndex].nome);
    });
    root.querySelectorAll("[data-pair]").forEach(button => {
        const pair = pairs[button.dataset.pair];
        button.onclick = () => selectDuel(pair.first, pair.second);
    });
    const swap = root.querySelector("#duelSwap");
    if (swap) swap.onclick = custom ? swapHeadToHead : () => selectDuel(second, first, true);
    root.querySelectorAll("[data-edit-right]").forEach(button => {
        button.onclick = () => {
            if (!custom) {
                headToHeadFirst = first;
                headToHeadSecond = second;
                duelPinRight = false;
            }
            editingDuelPin = (button.dataset.editRight === "true") === duelPinRight;
            renderHeadToHead();
            root.querySelector(".tile:not(:disabled)")?.focus({ preventScroll: true });
        };
    });
    const cancel = root.querySelector("#duelCancel");
    if (cancel) cancel.onclick = () => {
        if (pendingCoach) return pickDuelCoach(pendingCoach);
        editingDuelPin = false;
        renderHeadToHead();
        root.querySelector("#duelHero")?.focus({ preventScroll: true });
    };
    bindHistoryMatches(root);
}

function renderEditionHistory() {
    const root = document.getElementById("editionHistory");
    const recap = buildEditionRetrospective(selectedEditionId);
    if (!recap.matches.length) {
        root.innerHTML = renderEditionEmpty("Os recordes e os momentos do FM27 vão nascer dos resultados da nova edição.");
        return;
    }
    const overview = numberOverview(recap);
    const runCard = (title, runs) => `<article class="num-run"><span class="num-label">${title}</span>${runs.map(run =>
        `<div><b>${run.length}</b><span>${getCoachLinkMarkup(run.team.jogador)}<small>${run.team.equipa} · ${run.league.nome}<br>${run.start.date} a ${run.end.date}</small></span></div>`).join("") || "Sem sequências registadas."}</article>`;
    root.innerHTML = `
        ${overview.markup}${numberFeatures(recap)}${numberRecords(recap)}
        <h2>Séries dos treinadores</h2><div class="num-pair">${runCard("Vitórias consecutivas", recap.winningRuns)}${runCard("Derrotas consecutivas", recap.losingRuns)}</div>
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
    bindNumberChart(root, overview.groups);
}

let activeLeagueId = (leagues.find((league) => league.status === "live") || leagues[0]).id;

function openLeagueGallery() {
    showLeagueGallery();
    setActiveTab("past");
}

function showLeagueGallery(restoreFocus = false) {
    stopLeagueLiveAutoAdvance();
    closeMainLeagueMenu();
    removeStandingsTooltip();
    const panel = document.getElementById("leaguePanel");
    panel.releaseTree?.();
    panel.releaseTree = null;
    delete panel.dataset.league;
    panel.innerHTML = "";
    const selector = document.getElementById("leagueSelector");
    selector.innerHTML = `<div class="league-album">
        <small>Liga EMG</small>
        <h2>Ligas e torneios</h2>
        ${[...leagues].reverse().map(league => competitionBand(league, league.torneio ? "Seleções" : league.epoca, league.statusLabel, "selectMainLeague")).join("")}
    </div>`;
    if (restoreFocus) selector.querySelector(`[data-competition="${activeLeagueId}"]`)?.focus({preventScroll:true});
}

function competitionBand(league, subtitle, label, action) {
    const art = {
        scotland: "assets/flags/scotland-wave-hd.webp",
        croatia: "assets/flags/croatia-wave-hd.webp",
        mundial: "assets/logos/trophy_cabinet/worldcup/FIFA_World_Cup_Trophy.webp"
    };
    return `
            <button type="button" class="league-band" data-competition="${escapeAttribute(league.id)}"
                onclick="${action}(this.dataset.competition)">
                <span><small>${escapeAttribute(league.editionId)} · ${escapeAttribute(subtitle)}</small>
                <strong>${escapeAttribute(league.nome)}</strong></span>
                <img alt="" src="${escapeAttribute(art[league.id] || league.logo)}">
                <span class="league-band-status">${escapeAttribute(label)}</span>
                ${homeIcon("arrow")}
            </button>`;
}

function renderLeagueSelector() {
    let selector = document.getElementById("leagueSelector");
    if (!selector) return;
    let editionLeagues = leagues;
    if (!editionLeagues.length) {
        selector.innerHTML = "";
        document.getElementById("leaguePanel").innerHTML = renderEditionEmpty("As competições do FM27 vão aparecer aqui depois do primeiro sorteio.");
        return;
    }

    let activeLeague = editionLeagues.find((league) => league.id === activeLeagueId) || editionLeagues[0];
    activeLeagueId = activeLeague.id;

    let options = editionLeagues.map((league) => {
        let label = league.statusLabel ? `${league.nome} — ${league.statusLabel}` : league.nome;
        return `
            <button
                class="league-main-option ${league.id === activeLeague.id ? "active" : ""}"
                type="button"
                onclick="selectMainLeague('${league.id}')"
                aria-pressed="${league.id === activeLeague.id ? "true" : "false"}"
            >
                ${label}
            </button>
        `;
    }).join("");

    let activeLabel = activeLeague.statusLabel ? `${activeLeague.nome} — ${activeLeague.statusLabel}` : activeLeague.nome;
    selector.innerHTML = `
        <button type="button" class="league-return" onclick="showLeagueGallery(true)">← Todas as competições</button>
        <div class="league-main-select-wrap">
            <button class="league-main-select" type="button" onclick="toggleMainLeagueMenu()" aria-expanded="false" aria-label="Escolher liga">
                ${activeLabel}
            </button>
            <div class="league-main-menu">
                ${options}
            </div>
        </div>
    `;

    renderLeague(activeLeague.id);
}

function closeMainLeagueMenu() {
    let menu = document.querySelector(".league-main-select-wrap.open");
    if (!menu) return;
    menu.classList.remove("open");
    menu.querySelector(".league-main-select")?.setAttribute("aria-expanded", "false");
}

// Escopado ao #leagueSelector: o selector de sorteios reutiliza estas classes e
// aparece antes deste no documento, por isso um querySelector solto apanhava o
// dropdown errado.
function toggleMainLeagueMenu() {
    toggleCompetitionMenu(document.querySelector("#leagueSelector .league-main-select-wrap"));
}

function editionMenu(id, value, action) {
    return competitionMenu(id, "Edição", value, emgEditions, action);
}

function competitionMenu(id, label, value, choices, action) {
    const current = choices.find(item => item.id === value) || choices[0];
    return `<div class="league-main-select-wrap" id="${id}">
        <button type="button" class="league-main-select" aria-expanded="false"
            aria-label="${label} · ${escapeAttribute(current.nome)}" onclick="toggleCompetitionMenu(this.parentElement)">${escapeAttribute(current.nome)}</button>
        <div class="league-main-menu">
            ${choices.map(item => `<button type="button" class="league-main-option ${current === item ? "active" : ""}"
                aria-pressed="${current === item}" data-value="${escapeAttribute(item.id)}"
                onclick="closeMainLeagueMenu(); ${action}(this.dataset.value); document.querySelector('#${id} .league-main-select')?.focus({preventScroll:true})">${escapeAttribute(item.nome)}</button>`).join("")}
        </div>
    </div>`;
}

function toggleCompetitionMenu(menu) {
    if (!menu) return;
    let willOpen = !menu.classList.contains("open");
    closeMainLeagueMenu();
    if (willOpen) {
        menu.classList.add("open");
        menu.querySelector(".league-main-select")?.setAttribute("aria-expanded", "true");
    }
}

function selectMainLeague(leagueId) {
    removeStandingsTooltip();
    activeLeagueId = leagueId;
    closeMainLeagueMenu();
    renderLeagueSelector();
    document.querySelector("#leagueSelector .league-main-select")?.focus({preventScroll:true});
}

function getLeagueTeamEntry(league, teamName) {
    return league.tabela.find((entry) => entry.equipa === teamName) || null;
}

function getLeagueTeamLogo(league, teamName) {
    let entry = getLeagueTeamEntry(league, teamName);
    return entry?.logo || league?.extraTeamLogos?.[teamName] || "";
}

function renderLeagueTeamName(league, teamName, extraClass = "") {
    let entry = getLeagueTeamEntry(league, teamName);
    let coach = entry?.jogador;
    let coachMarkup = coach ? getCoachLinkMarkup(coach, "league-match-coach-link") : `<span class="league-match-coach-empty">PC</span>`;
    let logo = getLeagueTeamLogo(league, teamName);
    let logoMarkup = logo ? `<img src="${logo}" alt="${teamName}" class="league-match-logo" loading="lazy">` : "";
    return `
        <span class="league-match-team ${extraClass}">
            <span class="league-match-club-row">
                ${logoMarkup}
                <span class="league-match-club">${teamName}</span>
            </span>
            <span class="league-match-coach">${coachMarkup}</span>
        </span>
    `;
}

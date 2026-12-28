let activeLeagueCalendarRound = {};

function getFixtureDateSortValue(fixture) {
    let [dayRaw, monthRaw] = String(fixture.date || "").trim().split(/\s+/);
    let day = Number.parseInt(dayRaw, 10) || 0;
    let month = Number.parseInt(fixtureMonthNumbers[monthRaw], 10) || 0;
    // A época croata vai de Agosto de 2025 a Maio de 2026; um jogo de outro
    // calendário (o Mundial) diz o seu ano em `year`.
    let year = fixture.year || (month >= 7 ? 2025 : 2026);
    return Date.UTC(year, Math.max(0, month - 1), day);
}

function getFixtureDateRangeLabel(matches) {
    let dates = [...new Map(matches
        .filter((fixture) => fixture.date)
        .map((fixture) => [fixture.date, fixture.date])
    ).values()];

    if (!dates.length) return "";
    if (dates.length === 1) return dates[0];
    return `${dates[0]} - ${dates[dates.length - 1]}`;
}

function getCalendarGroupLabel(label, matches) {
    let range = getFixtureDateRangeLabel(matches);
    return range ? `${label} · ${range}` : label;
}

function getLeagueCalendarGroups(league) {
    let groupByRound = league.fixtureGroupBy === "round";
    return groupByRound
        ? [...new Set(league.fixtures.map((fixture) => fixture.round))].map((round) => {
            let matches = league.fixtures.filter((fixture) => fixture.round === round)
                .sort((a, b) => getFixtureDateSortValue(a) - getFixtureDateSortValue(b));
            let baseLabel = matches[0]?.roundLabel || `Jornada ${round}`;
            return {
                key: String(round),
                label: getCalendarGroupLabel(baseLabel, matches),
                matches
            };
        })
        : (league.fixtureMonths || [...new Set(league.fixtures.map((fixture) => fixture.month))]).map((month) => {
            let matches = league.fixtures.filter((fixture) => fixture.month === month)
                .sort((a, b) => getFixtureDateSortValue(a) - getFixtureDateSortValue(b));
            return {
                key: String(month),
                label: getCalendarGroupLabel(month, matches),
                matches
            };
        });
}

function renderLeagueCalendarRoundSelect(league, groups) {
    if (!groups.length) return "";

    let selectedRound = activeLeagueCalendarRound[league.id] || "all";
    if (selectedRound !== "all" && !groups.some((group) => group.key === selectedRound)) {
        selectedRound = "all";
        activeLeagueCalendarRound[league.id] = "all";
    }

    let options = groups.map((group) => `
        <option value="${group.key}" ${group.key === selectedRound ? "selected" : ""}>
            ${group.label}
        </option>
    `).join("");

    return `
        <label class="league-calendar-filter">
            <span>${league.fixtureGroupBy === "round" ? "Jornada" : "Período"}</span>
            <select class="league-calendar-select" onchange="selectLeagueCalendarRound('${league.id}', this.value)" aria-label="Escolher jornada do calendário">
                <option value="all" ${selectedRound === "all" ? "selected" : ""}>Todas</option>
                ${options}
            </select>
        </label>
    `;
}

function selectLeagueCalendarRound(leagueId, roundKey) {
    let previousRound = activeLeagueCalendarRound[leagueId] || "all";
    let nextRound = roundKey || "all";
    activeLeagueCalendarRound[leagueId] = nextRound;
    const league = leagues.find((entry) => entry.id === leagueId);
    const card = document.querySelector("#leaguePanel .league-calendar-card");
    if (!league || leagueId !== activeLeagueId || !card) return;
    const restoreFocus = card.contains(document.activeElement);
    card.outerHTML = renderLeagueCalendar(league);
    const calendar = document.querySelector("#leaguePanel .league-calendar-card");
    bindCoachLinks(calendar);
    if (calendar.matches(".season-calendar")) bindSeasonCalendar(document.getElementById("leaguePanel"), league);
    if (restoreFocus) calendar.querySelector("select")?.focus({ preventScroll: true });
    // Ao voltar a "Todas", manter a vista na jornada que estava selecionada
    if (nextRound === "all" && previousRound !== "all") {
        scrollLeagueCalendarToGroup(previousRound);
    }
}

function scrollLeagueCalendarToGroup(groupKey) {
    let container = document.getElementById("leaguePanel")?.querySelector(".league-calendar-scroll");
    if (!container) return;
    let target = [...container.querySelectorAll("[data-calendar-group]")]
        .find((block) => block.dataset.calendarGroup === String(groupKey));
    if (!target) return;
    let padding = Number.parseFloat(getComputedStyle(container).paddingTop) || 0;
    container.scrollTop += target.getBoundingClientRect().top - container.getBoundingClientRect().top - padding;
}

function renderLeagueCalendar(league) {
    if (league.countryId === "dinamarca" || ["croatia", "scotland", "mundial"].includes(league.id)) return renderSeasonCalendar(league);
    if (!league.fixtures?.length) return "";
    let groups = getLeagueCalendarGroups(league);
    let selectedRound = activeLeagueCalendarRound[league.id] || "all";
    if (selectedRound !== "all" && !groups.some((group) => group.key === selectedRound)) {
        selectedRound = "all";
        activeLeagueCalendarRound[league.id] = "all";
    }
    let visibleGroups = selectedRound === "all"
        ? groups
        : groups.filter((group) => group.key === selectedRound);

    let monthBlocks = visibleGroups.map((group) => {
        let matches = group.matches;
        if (!matches.length) return "";
        let rows = matches.map((fixture) => {
            let hasResult = Number.isFinite(fixture.homeGoals) && Number.isFinite(fixture.awayGoals);
            let homeWinner = (hasResult && fixture.homeGoals > fixture.awayGoals) || fixture.winner === "home" ? "winner" : "";
            let awayWinner = (hasResult && fixture.awayGoals > fixture.homeGoals) || fixture.winner === "away" ? "winner" : "";
            let isPostponed = fixture.status === "postponed";
            let scoreLabel = getFixtureScoreLabel(fixture);
            let scoreMarkup = fixture.report
                ? `<button class="league-fixture-score is-clickable" type="button" onclick="openMatchReport('${fixture.report.id}')" title="Ver estatísticas do jogo">${scoreLabel}</button>`
                : `<span class="league-fixture-score ${hasResult ? "is-result" : ""} ${isPostponed ? "is-postponed" : ""}">${scoreLabel}</span>`;
            let noteMarkup = fixture.note ? `<div class="league-fixture-note">${fixture.note}</div>` : "";
            return `
                <div class="league-fixture-row" data-fixture-key="${escapeAttribute(fixture.fixtureKey)}">
                    <div class="league-fixture-meta">
                        <span>${fixture.date}</span>
                        <span>${fixture.competition}</span>
                    </div>
                    <div class="league-fixture-match">
                        ${renderLeagueTeamName(league, fixture.home, homeWinner)}
                        ${scoreMarkup}
                        ${renderLeagueTeamName(league, fixture.away, awayWinner)}
                    </div>
                    ${noteMarkup}
                </div>
            `;
        }).join("");

        return `
            <div class="league-fixture-month" data-calendar-group="${group.key}">
                <div class="league-fixture-month-title">${group.label}</div>
                <div class="league-fixture-list">${rows}</div>
            </div>
        `;
    }).join("");

    return `
        <section class="league-side-card league-calendar-card">
            <div class="league-side-head league-calendar-head">
                <strong>Calendário</strong>
                ${renderLeagueCalendarRoundSelect(league, groups)}
            </div>
            <div class="league-calendar-scroll">${monthBlocks}</div>
        </section>
    `;
}

// A period selection moves the viewport. Only the coach filter removes fixtures.
function getSeasonCalendarGroups(league, coach) {
    const groups = getLeagueCalendarGroups(league).filter(group => group.matches.length);
    if (!coach) return groups;
    const teams = new Set(league.tabela.filter(t => t.jogador === coach).map(t => t.equipa));
    return groups.map(group => ({
        ...group,
        matches: group.matches.filter(f => teams.has(f.home) || teams.has(f.away))
    })).filter(group => group.matches.length);
}

function renderSeasonFixture(league, fixture) {
    const { home, away, homeGoals, awayGoals, report } = fixture;
    const played = Number.isFinite(homeGoals) && Number.isFinite(awayGoals);
    const score = getFixtureScoreLabel(fixture);
    const open = report ? `<button type="button" class="season-open-report" data-report="${escapeAttribute(report.id)}"
        aria-label="${escapeAttribute(`Abrir relatório de ${home} ${score} ${away}, ${fixture.date}`)}"></button>` : "";
    const action = report ? "Relatório ↗" : played ? "Sem relatório" : fixture.status === "postponed" ? "Adiado" : "Por disputar";
    return `
        <div class="season-game" data-fixture-key="${escapeAttribute(fixture.fixtureKey)}">
            ${open}
            <div class="season-date">${fixture.date}<small>${league.cupLogo && fixture.competition.startsWith("Taça") ? `<img class="season-cup-logo" src="${league.cupLogo}" alt="">` : ""}${fixture.groupLabel || fixture.competition}</small></div>
            <div class="season-pair">
                ${renderLeagueTeamName(league, home, homeGoals > awayGoals || fixture.winner === "home" ? "winner" : "")}
                <strong>${score}</strong>
                ${renderLeagueTeamName(league, away, awayGoals > homeGoals || fixture.winner === "away" ? "winner" : "")}
            </div>
            <span class="season-game-action">${action}</span>
            ${fixture.note ? `<small class="season-note">${escapeAttribute(fixture.note)}</small>` : ""}
        </div>`;
}

function renderSeasonCalendar(league, coach = "") {
    const groups = getSeasonCalendarGroups(league, coach);
    const matches = groups.flatMap(group => group.matches);
    const goals = matches.reduce((total, match) => total + (match.homeGoals || 0) + (match.awayGoals || 0), 0);
    const totals = [[matches.length, "Jogo"], [goals, "Golo"], [matches.filter(f => f.report).length, "Relatório"]];
    const coaches = [...new Set(league.tabela.map(t => t.jogador).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt"));
    return `
        <section class="league-calendar-card season-calendar">
            <header><h2>Calendário</h2>
                <div class="season-totals" aria-live="polite">
                    ${totals.map(([n, label]) => `<span><b>${n}</b>${label}${n === 1 ? "" : "s"}</span>`).join("")}
                </div>
            </header>
            <div class="season-tools">
                <div>
                    <button type="button" data-step="-1" aria-label="Período anterior" disabled>${leagueControlIcon("prev")}</button>
                    <select class="season-round" aria-label="${league.torneio ? "Escolher fase" : league.fixtureGroupBy === "round" ? "Escolher jornada" : "Escolher mês"}" ${groups.length ? "" : "disabled"}>
                        ${groups.map(g => `<option value="${escapeAttribute(g.key)}">${escapeAttribute(g.label)}</option>`).join("")}
                    </select>
                    <button type="button" data-step="1" aria-label="Período seguinte" ${groups.length > 1 ? "" : "disabled"}>${leagueControlIcon("next")}</button>
                </div>
                <label>Treinador
                    <select class="season-coach">
                        <option value="">Todos os treinadores</option>
                        ${coaches.map(name => `<option ${coach === name ? "selected" : ""}>${escapeAttribute(name)}</option>`).join("")}
                    </select>
                </label>
            </div>
            ${league.torneio ? `<p class="season-coverage">Escolhe a fase ou percorre os jogos. Seleciona um jogo para abrir o relatório.</p>` : ""}
            ${league.id === "scotland" ? `<p class="season-coverage">Calendário parcial · Apenas jogos registados. Sem relatórios disponíveis.</p>` : ""}
            <div class="league-calendar-scroll" tabindex="0" role="region" aria-label="Calendário de jogos">
                ${groups.map(g => `<section data-calendar-group="${escapeAttribute(g.key)}">
                    <h3>${escapeAttribute(g.label)}</h3>
                    ${g.matches.map(f => renderSeasonFixture(league, f)).join("")}
                </section>`).join("") || (coach ? "<p>Sem jogos para este treinador.</p>" : "<p>Calendário por anunciar.</p>")}
            </div>
        </section>`;
}

function bindSeasonCalendar(panel, league) {
    const card = panel.querySelector(".season-calendar");
    if (!card) return;
    const list = card.querySelector(".league-calendar-scroll");
    const round = card.querySelector(".season-round");
    const coach = card.querySelector(".season-coach");
    const [prev, next] = card.querySelectorAll("[data-step]");
    const groups = [...list.querySelectorAll("[data-calendar-group]")];
    function sync(index) {
        round.selectedIndex = index;
        prev.disabled = index <= 0;
        next.disabled = index >= groups.length - 1;
    }
    function jump(index) {
        if (!groups[index]) return;
        list.scrollTop = groups[index].offsetTop;
        sync(index);
    }
    function followScroll() {
        // The home shortcut can render the league before its tab becomes visible.
        if (!list.clientHeight) {
            sync(0);
            return;
        }
        const top = list.scrollTop + 2;
        let index = 0;
        while (index + 1 < groups.length && groups[index + 1].offsetTop <= top) index++;
        sync(index);
    }
    prev.onclick = () => jump(round.selectedIndex - 1);
    next.onclick = () => jump(round.selectedIndex + 1);
    round.onchange = () => jump(round.selectedIndex);
    list.onscroll = followScroll;
    list.onclick = event => {
        const report = event.target.closest("[data-report]");
        if (report) openMatchReport(report.dataset.report);
    };
    coach.onchange = () => {
        card.outerHTML = renderSeasonCalendar(league, coach.value);
        bindSeasonCalendar(panel, league);
        const replacement = panel.querySelector(".season-calendar");
        bindCoachLinks(replacement);
        replacement.querySelector(".season-coach").focus({ preventScroll: true });
    };
    followScroll();
}

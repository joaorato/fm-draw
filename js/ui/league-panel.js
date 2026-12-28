function renderSeasonHeader(league) {
    const scottish = league.id === "scotland";
    const latest = league.livePages?.find(page => page.id === "noticias")?.news?.[0];
    const headline = latest ? escapeAttribute(latest.cardTitle || latest.title) : "";
    return `
        <nav class="season-links" aria-label="Secções da liga">
            <button type="button" onclick="jumpToSeasonSection('.league-calendar-card')">Calendário</button>
            ${scottish ? `<button type="button" onclick="jumpToSeasonSection('.season-comparison')">Estatísticas</button>` : league.transfers?.length ? `<button type="button" onclick="jumpToSeasonSection('.season-transfers')">Transferências</button>` : ""}
            ${latest ? `<button type="button" onclick="jumpToSeasonSection('.season-press')">Notícias</button>` : ""}
        </nav>
        <div class="season-intro">
            <img src="${league.logo}" alt="${escapeAttribute(league.logoAlt)}">
            <div>
                <span>Ligas　/　${league.editionId.toUpperCase()} · ${league.epoca}</span>
                <h2>${league.nome}</h2>
            </div>
            <div class="season-meta">${league.statusLabel}　 /　 Fórmula · ${league.formula}</div>
        </div>
        <p class="panel-copy">${league.descricao}</p>
        ${latest ? `<button type="button" class="season-headline" onclick="jumpToLeagueNews('${league.id}')">
            <b>Última hora</b><span>${headline}</span><span aria-hidden="true">↓</span>
        </button>` : ""}
        ${scottish ? "" : `<div class="league-toolbar">
            ${renderLeagueRaceTrigger(league)}
            ${renderLeagueXiTrigger(league)}
        </div>`}
    `;
}

function jumpToSeasonSection(selector) {
    const section = document.querySelector("#leaguePanel " + selector);
    if (!section) return;
    if (section.tagName === "DETAILS") section.open = true;
    section.querySelector("select, summary, [tabindex='0']")?.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
}

function jumpToLeagueNews(leagueId) {
    selectLeagueNews(leagueId, 0);
    const slide = document.querySelector("#leaguePanel .league-live-page.is-news");
    slide?.focus({ preventScroll: true });
    slide?.scrollIntoView({ block: "center" });
}

function bindSeasonRecords(panel, league) {
    const table = panel.querySelector(".standings-standings");
    if (!table) return;
    const output = panel.querySelector(".season-records");
    const rows = table.querySelectorAll(".standings-row:not(.header)");
    rows.forEach((row, i) => {
        const team = league.tabela[i];
        row.querySelectorAll(".standings-record-cell.has-tooltip").forEach(cell => {
            const type = { 6: "V", 7: "E", 8: "D" }[cell.dataset.col];
            const matches = team.resultGroups[type];
            cell.setAttribute("role", "button");
            cell.setAttribute("aria-expanded", "false");
            cell.onclick = () => {
                removeStandingsTooltip();
                const current = table.querySelector('[aria-expanded="true"]');
                current?.setAttribute("aria-expanded", "false");
                output.hidden = current === cell;
                if (output.hidden) return;
                cell.setAttribute("aria-expanded", "true");
                output.innerHTML = `<button type="button">Fechar ×</button>
                    <h3>${escapeAttribute(team.equipa)} · ${getResultGroupMeta(type).label}</h3>
                    ${matches.map(m => {
                        const text = escapeAttribute([m.date, m.home, m.score, m.away].join("　"));
                        return m.reportId ? '<button type="button" data-report="' + escapeAttribute(m.reportId) + '">' + text + ' ↗</button>' : '<span>' + text + '</span>';
                    }).join("")}`;
                const close = output.querySelector("button");
                close.onclick = () => {
                    output.hidden = true;
                    cell.setAttribute("aria-expanded", "false");
                    cell.focus();
                };
                output.querySelectorAll("[data-report]").forEach(button => {
                    button.onclick = () => openMatchReport(button.dataset.report);
                });
                close.focus();
            };
        });
    });
    table.querySelectorAll(".standings-form-dot.is-clickable").forEach(dot => dot.setAttribute("role", "button"));
    table.addEventListener("keydown", event => {
        if (!event.target.matches(".standings-form-dot.is-clickable, .standings-record-cell.has-tooltip")) return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.target.click();
        }
    });
}

function renderSeasonSections(league) {
    const news = league.livePages?.find(page => page.id === "noticias")?.news || [];

    return `
        <div class="season-results">
            ${renderLeagueCalendar(league)}
            ${league.golos ? renderLeagueScorers(league) : renderLeagueSideStats(league)}
        </div>
        ${renderLeagueAwards(league)}
        ${renderLeagueTeamOfYear(league)}
        ${league.transfers?.length ? `
            <details class="season-market season-transfers">
                <summary>Transferências <span>${league.transfers.length} movimentos</span></summary>
                ${renderLeagueTransfers(league)}
            </details>` : ""}
        ${news.length ? `
            <section class="season-press">
                <div class="press-header">
                    <h2>Notícias <span>/　${escapeAttribute(league.nome)}</span></h2>
                    <button type="button" onclick="openSeasonArchive('${league.id}')">Ver todas as notícias　↗</button>
                </div>
                ${renderLeagueLiveCards(league)}
            </section>` : ""}
    `;
}

function renderLeagueLowerPanel(league) {
    let cards = [
        renderLeagueLiveCards(league),
        renderLeagueLowerTabs(league),
        renderLeagueAwards(league),
        renderLeagueTeamOfYear(league),
        renderLeagueCalendar(league)
    ].filter(Boolean);

    if (!cards.length) return "";

    // Uma liga tem três cartões cá em baixo; o Mundial tem dois (não tem notícias
    // nem transferências), e sobrava uma coluna vazia.
    return `
        <div class="league-lower-grid ${cards.length < 3 ? `cols-${cards.length}` : ""}">
            ${cards.join("")}
        </div>
    `;
}

function refreshLeagueLowerPanel(leagueId, options = {}) {
    let league = leagues.find((entry) => entry.id === leagueId);
    let panel = document.getElementById("leaguePanel");
    let livePanel = panel?.querySelector(`[data-league-live-panel="${leagueId}"]`);
    if (!league || !panel || !livePanel) {
        renderLeague(leagueId);
        return;
    }

    const focusIndex = [...livePanel.querySelectorAll("[tabindex='0'], button")].indexOf(document.activeElement);
    livePanel.outerHTML = renderLeagueLiveCards(league);
    if (focusIndex >= 0) {
        const updated = panel.querySelector(`[data-league-live-panel="${leagueId}"]`);
        updated?.querySelectorAll("[tabindex='0'], button")[focusIndex]?.focus({ preventScroll: true });
    }
    if (options.restartAuto) scheduleLeagueLiveAutoAdvance(league);
}

function renderLeagueSideStats(league) {
    if (!league.sideStats?.length) return "";

    let panels = league.sideStats.map((stat, index) => {
        let rows = stat.rows.map((row) => {
            let teamEntry = getLeagueTeamEntry(league, row.team);
            let metric = index === 0 ? row.xgm : row.gls;
            let extra = index === 0 ? row.gls : row.perGame;

            return `
                <div class="side-stat-row">
                    <span class="side-stat-pos">${Number.parseInt(row.pos, 10)}.º</span>
                    <span class="side-stat-team" title="${row.team}">
                        ${teamEntry?.logo ? `<img src="${teamEntry.logo}" alt="${row.team}" class="side-stat-logo" loading="lazy">` : ""}
                        <span>${row.team}</span>
                    </span>
                    <strong>${metric}</strong>
                    <span>${row.jgs}</span>
                    <span>${extra}</span>
                    <span>${row.leaguePos}</span>
                </div>
            `;
        }).join("");

        return `
            <article class="side-stat-table ${index === 0 ? "active" : ""}" data-side-stat-panel="${index}" data-side-stat-title="${stat.title}">
                ${league.id === "scotland" ? `<h3 class="bonuses-title">${escapeAttribute(stat.title)}</h3>` : ""}
                <div class="side-stat-head">
                    ${stat.columns.map((column) => `<span title="${column}">${column}</span>`).join("")}
                </div>
                <div class="side-stat-body">${rows}</div>
            </article>
        `;
    }).join("");

    if (league.id === "scotland") return `<section class="season-comparison" aria-label="Estatísticas da liga">${panels}</section>`;
    return `
        <section class="league-side-stats">
            <div class="side-stats-head">
                <h3 class="side-stats-title">Estatísticas da Liga</h3>
                <div class="side-stat-controls" aria-label="Escolher estatística">
                    <button class="side-stat-arrow" type="button" data-side-stat-direction="-1" aria-label="Estatística anterior">‹</button>
                    <span class="side-stat-current" title="${league.sideStats[0].title}">${league.sideStats[0].title}</span>
                    <button class="side-stat-arrow" type="button" data-side-stat-direction="1" aria-label="Estatística seguinte">›</button>
                </div>
            </div>
            ${panels}
        </section>
    `;
}

function setupLeagueSideStats(scope = document) {
    scope.querySelectorAll(".league-side-stats").forEach((container) => {
        let panels = [...container.querySelectorAll(".side-stat-table")];
        let label = container.querySelector(".side-stat-current");
        let currentIndex = panels.findIndex((panel) => panel.classList.contains("active"));
        if (currentIndex < 0) currentIndex = 0;

        let setActivePanel = (index) => {
            currentIndex = (index + panels.length) % panels.length;
            panels.forEach((panel, panelIndex) => {
                let active = panelIndex === currentIndex;
                panel.classList.toggle("active", active);
                if (active && label) {
                    label.textContent = panel.dataset.sideStatTitle || "";
                    label.title = panel.dataset.sideStatTitle || "";
                }
            });
        };

        panels.forEach((panel, index) => {
            if (index === currentIndex && label) {
                label.textContent = panel.dataset.sideStatTitle || "";
                label.title = panel.dataset.sideStatTitle || "";
            }
        });

        container.querySelectorAll(".side-stat-arrow").forEach((button) => {
            button.addEventListener("click", () => {
                setActivePanel(currentIndex + Number(button.dataset.sideStatDirection || 1));
            });
        });
    });
}

function renderLeague(leagueId) {
    let league = leagues.find((l) => l.id === leagueId);
    let panel = document.getElementById("leaguePanel");
    const useSeasonLayout = league.countryId === "dinamarca" || ["croatia", "scotland"].includes(league.id);
    panel.releaseTree?.();
    panel.releaseTree = null;
    const sameLeague = panel.dataset.league === league.id;
    panel.dataset.league = league.id;
    if (league.torneio) return renderTournament(league, panel, sameLeague);
    let isLive = league.status === "live";
    // Uma liga concluída com cobertura completa dos jogos (a Croácia tem fixtures
    // e relatórios da época toda) mantém a coluna Form e os totais V/E/D
    // clicáveis; uma sem isso (a Escócia) fica com números simples.
    let hasMatchRecords = league.tabela.some((entry) => entry.resultGroups || entry.formDetails?.length);
    let showForm = isLive || hasMatchRecords;
    let transferScrollTop = panel.querySelector(".league-transfers-scroll")?.scrollTop || 0;
    const calendarScrollTop = sameLeague ? panel.querySelector(".league-calendar-scroll")?.scrollTop || 0 : 0;

    let rows = "";
    league.tabela.forEach((entry) => {
        let playerMarkup = entry.jogador && useSeasonLayout
            ? `<div class="standings-player-cell" data-col="4">${renderStandingsCoach(entry.jogador)}</div>`
            : entry.jogador
            ? `<div class="standings-player-cell" data-col="4"><div class="standings-player">${getCoachLinkMarkup(entry.jogador, "standings-player-link")}</div></div>`
            : `<div class="standings-player-cell" data-col="4"><div class="standings-player empty">PC</div></div>`;
        let emgMarkup = entry.emgPontos === null
            ? `<div class="standings-points-cell" data-col="14"><div class="standings-points neutral">--</div></div>`
            : `<div class="standings-points-cell" data-col="14"><div class="standings-points ${getPointsClass(entry.emgPontos)}">${formatPoints(entry.emgPontos)}</div></div>`;
        let formMarkup = showForm
            ? `<div class="standings-form-cell" data-col="15">${renderFormDots(entry.form, entry.formDetails)}</div>`
            : "";
        let infState = entry.inf === "↑" ? "up" : entry.inf === "↓" ? "down" : "";

        if (league.split && (entry.pos === 1 || entry.pos === 7)) {
            rows += `<h3 class="season-group">${entry.pos === 1 ? "Grupo do campeão" : "Grupo de manutenção"}</h3>`;
        }
        rows += `
            <div class="standings-row ${showForm ? "has-form" : ""} ${entry.zone ? `zone-${entry.zone}` : ""}">
                <div class="standings-cell-center standings-pos" data-col="1">${league.countryId === "dinamarca" && !league.evolucao ? "—" : entry.pos}</div>
                <div class="standings-cell-center standings-inf ${infState}" data-col="2">${entry.inf}</div>
                <div class="standings-team" data-col="3">
                    <img class="standings-team-logo" src="${entry.logo}" alt="${entry.equipa}">
                    <div class="standings-team-stack">
                        <span class="standings-team-name">${entry.equipa}</span>
                        <span class="standings-team-sub">${isLive ? league.statusLabel : "Classificação Final"}</span>
                    </div>
                </div>
                ${playerMarkup}
                <div class="standings-cell-center" data-col="5">${entry.j}</div>
                ${showForm ? renderResultRecordCell(entry, "V", entry.v, 6) : `<div class="standings-cell-center" data-col="6">${entry.v}</div>`}
                ${showForm ? renderResultRecordCell(entry, "E", entry.e, 7) : `<div class="standings-cell-center" data-col="7">${entry.e}</div>`}
                ${showForm ? renderResultRecordCell(entry, "D", entry.d, 8) : `<div class="standings-cell-center" data-col="8">${entry.d}</div>`}
                <div class="standings-cell-center" data-col="9">${entry.gm}</div>
                <div class="standings-cell-center" data-col="10">${entry.gs}</div>
                <div class="standings-cell-center" data-col="11">${entry.dg}</div>
                <div class="standings-cell-center" data-col="12">${entry.pts}</div>
                <div class="standings-cell-center" data-col="13">${entry.prevista ?? "—"}</div>
                ${emgMarkup}
                ${formMarkup}
            </div>
        `;
    });

    let bonuses = calcBonuses(league);
    let bonusRows = bonuses.map((b) => `
        <div class="bonus-row">
            <div class="bonus-player">${getCoachLinkMarkup(b.jogador, "bonus-player-link")}</div>
            <div class="bonus-tipo">${b.tipo}</div>
            <div class="bonus-pontos ${getPointsClass(b.pontos)}">${formatPoints(b.pontos)}</div>
        </div>
    `).join("");

    const header = useSeasonLayout ? renderSeasonHeader(league) : `
        <div class="panel-head">
            <div>
                <h2 class="panel-title">${league.nome}</h2>
                <p class="panel-copy">${league.descricao}</p>
            </div>
        </div>
        <div class="league-toolbar">
            <div class="league-chip">
                <img class="league-chip-logo" src="${league.logo}" alt="${league.logoAlt}">
            </div>
            ${league.statusLabel ? `<div class="league-chip league-status-chip ${league.status === "live" ? "live" : "completed"}">${league.statusLabel}</div>` : ""}
            <div class="league-chip muted">${league.epoca}</div>
            <div class="league-chip muted">Fórmula: ${league.formula}</div>
            ${isLive ? `
                <div class="league-live-tip">
                    <button class="info-tip league-info-tip" type="button" aria-label="Explicação da liga em curso">
                        <span class="info-tip-icon">i</span>
                    </button>
                    <div class="league-live-popover">
                        <div class="formula-section">
                            <div class="formula-heading">Liga em curso</div>
                            <div class="formula-line">A classificação da Croácia é atualizada por sessão.</div>
                            <div class="formula-line">A coluna <strong>Form</strong> mostra os últimos 5 jogos: V, E ou D.</div>
                            <div class="formula-line">A coluna <strong>EMG</strong> é uma projeção: a fórmula aplicada à posição de hoje.</div>
                            <div class="formula-line">Na Classificação Geral a projeção leva também os bónus de posição.</div>
                        </div>
                        <div class="formula-section">
                            <div class="formula-heading">Bónus</div>
                            <div class="formula-list">
                                <div>Campeão da Liga: <strong>+10</strong></div>
                                <div>Melhor humano (não acumula se for campeão): <strong>+5</strong></div>
                                <div>Vencedores de Taças: <strong>+5</strong></div>
                                <div>Finalistas de Taças: <strong>+2</strong></div>
                                <div>Vencedor de competição Europeia: <strong>+3</strong></div>
                            </div>
                        </div>
                        <div class="formula-section">
                            <div class="formula-heading">Penalizações</div>
                            <div class="formula-list">
                                <div>Último classificado: <strong>-5</strong></div>
                                <div>Pior humano (não acumula se for último): <strong>-2</strong></div>
                            </div>
                        </div>
                    </div>
                </div>
            ` : ""}
            ${renderLeagueRaceTrigger(league)}
            ${renderLeagueXiTrigger(league)}
        </div>
    `;
    panel.innerHTML = `
        ${header}
        <div class="league-season-layout ${isLive ? "live" : ""}">
            <div class="league-main-column">
                <div class="league-table-wrap">
                    <div class="standings-standings">
                        <div class="standings-row header ${showForm ? "has-form" : ""}">
                            <div data-col="1">Pos</div>
                            <div data-col="2">Inf</div>
                            <div data-col="3">Equipa</div>
                            <div data-col="4">Jogador</div>
                            <div data-col="5">J</div>
                            <div data-col="6">V</div>
                            <div data-col="7">E</div>
                            <div data-col="8">D</div>
                            <div data-col="9">GM</div>
                            <div data-col="10">GS</div>
                            <div data-col="11">DG</div>
                            <div data-col="12">Pts</div>
                            <div data-col="13">Prev.</div>
                            <div data-col="14">EMG</div>
                            ${showForm ? `<div data-col="15">Form</div>` : ""}
                        </div>
                        ${rows}
                    </div>
                </div>
                ${league.split ? `<details class="season-market">
                    <summary>Classificação no fim da fase regular <span>22 jornadas</span></summary>
                    <ol class="season-regular">${league.regularRows.map(row => `<li>${row.equipa} · ${row.pts} pts · DG ${row.dg}</li>`).join("")}</ol>
                </details>` : ""}
                ${useSeasonLayout && hasMatchRecords ? '<section class="season-records" hidden></section>' : ""}
            </div>
            ${isLive ? "" : `<aside class="league-bonuses-column">
                <div class="bonuses-section">
                    <h3 class="bonuses-title">Bónus e Penalizações</h3>
                    <div class="bonuses-list">
                        <div class="bonus-row header">
                            <div>Jogador</div>
                            <div>Motivo</div>
                            <div>Pontos</div>
                        </div>
                        ${bonusRows}
                    </div>
                </div>
                ${renderLeagueSideAwards(league)}
                ${useSeasonLayout ? "" : renderLeagueSideStats(league)}
            </aside>`}
        </div>
        ${useSeasonLayout ? renderSeasonSections(league) : renderLeagueLowerPanel(league)}
    `;

    setupLeagueSideStats(panel);
    setupStandingsColumnHover(panel);
    setupStandingsFloatingTooltips(panel);
    setupLeagueScorerTooltips(panel);
    let transferScroll = panel.querySelector(".league-transfers-scroll");
    if (transferScroll) transferScroll.scrollTop = transferScrollTop;
    let calendarScroll = panel.querySelector(".league-calendar-scroll");
    if (calendarScroll) calendarScroll.scrollTop = calendarScrollTop;
    if (useSeasonLayout) {
        bindSeasonCalendar(panel, league);
        if (hasMatchRecords) bindSeasonRecords(panel, league);
    }
    scheduleLeagueLiveAutoAdvance(league);
    bindCoachLinks(panel);
}

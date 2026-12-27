function reportChartMarkup(report, kind) {
    const charts = report.charts;
    const momentum = kind === "momentum";
    const title = momentum ? "Ímpeto de jogo" : "Histórico de xG";
    if (!charts?.[kind]) return "";
    const plot = momentum ? charts.momentum.map((value, i) => {
        if (value === null) return "";
        const height = Math.abs(value) * 55;
        return `<rect class="${value < 0 ? "away" : "home"}" x="${i * 15 + 2}" y="${value < 0 ? 60 : 60 - height}" width="11" height="${height}"/>`;
    }).join("") : ["home","away"].map(side => {
        const points = charts.xgPlot[side];
        if (!points?.length) return "";
        const path = points.map(([x,y]) => `H${x * 270}V${120 - y * 120}`).join("");
        return `<path class="${side}" d="M0 120${path}H270"/>`;
    }).join("");
    const totals = report.stats.find(stat => stat.label === "xG");
    const icons = momentum ? "" : (charts.goalIcons || []).map(([x,y]) =>
        `<circle cx="${x * 270}" cy="${120 - y * 120}" r="3" fill="white"/>`).join("");
    return `<details open class="match-report-card report-chart"><summary>${title}</summary>
        <div class="report-legend"><span>${escapeAttribute(report.fixture.home)}</span><span>${escapeAttribute(report.fixture.away)}</span></div>
        <svg viewBox="0 0 270 120" role="img" aria-label="${title} · reconstrução aproximada">
            <path class="axis" d="M135 0V120 M0 ${momentum ? 60 : 119}H270"/>${plot}${icons}
        </svg>
        <div class="plot-labels">${momentum ? "<span>0′</span><span>INT</span><span>90′</span>" :
            totals ? `<span>${totals.home} xG</span><span>${totals.away} xG</span>` : ""}</div>
        <small>Reconstrução aproximada${momentum && charts.momentum.includes(null) ? " · Dados incompletos" : ""}</small>
    </details>`;
}

function reportShotMap(report, side) {
    const shots = report.shotMap?.[side];
    if (!shots) return "";
    const labels = { target:"À baliza", saved:"Defendidos", missed:"Falhados", blocked:"Bloqueados" };
    return `<details open class="match-report-card report-shots"><summary>Mapa de remates · ${escapeAttribute(report.fixture[side])}</summary>
        ${Object.entries(labels).filter(([key]) => Number.isInteger(shots[key])).map(([key,label]) =>
            `<div><b>${shots[key]}</b> Remates ${label.toLowerCase()}</div>`).join("")}</details>`;
}

function reportTimeline(report) {
    const events = ["home","away"].flatMap(side => {
        const formation = getReportFormation(report, side);
        const names = getFormationPlayerNames(formation);
        return (report.events[side] || []).map(event => ({
            side, time: radarMinute(parseMatchReportEvent(event, names).minute),
            markup: renderMatchReportEvents([event], formation)
        }));
    }).sort((a,b) => a.time - b.time);
    return `<details open class="match-report-card report-timeline"><summary>Eventos do jogo</summary>
        <strong class="report-result">${escapeAttribute(report.fixture.home)} · ${getFixtureScoreLabel(report.fixture)} · ${escapeAttribute(report.fixture.away)}</strong>
        ${events.map(event => `<div class="report-event ${event.side}">${event.markup}</div>`).join("") || "Sem eventos registados"}</details>`;
}

function renderFullMatchReport(report) {
    const { fixture } = report;
    const league = leagues.find(entry => entry.fixtures?.includes(fixture));
    const logo = side => {
        const src = league && getLeagueTeamLogo(league, fixture[side]);
        return src ? `<img src="${escapeAttribute(src)}" alt="">` : "";
    };
    const stats = renderMatchReportStats(report);
    const momentum = reportChartMarkup(report, "momentum");
    const xg = reportChartMarkup(report, "xgPlot");
    const lower = [momentum, reportTimeline(report), xg].filter(Boolean);
    return `<div class="match-report-body report-full">
        ${renderMatchReportTacticCard(report, "home")}
        ${renderMatchReportTacticCard(report, "away")}
        <section class="match-report-card match-report-data">
            <div class="report-legend"><span>${logo("home")}${escapeAttribute(fixture.home)}</span><span>${escapeAttribute(fixture.away)}${logo("away")}</span></div>
            <div class="report-metrics">${stats}</div>
            <button type="button" class="report-expand" onclick="this.nextElementSibling.showModal()">Ver estatísticas ↗</button>
            <dialog class="report-stats-dialog" aria-label="Estatísticas do jogo">
                <form method="dialog"><button type="submit">Fechar ×</button></form>
                <div class="report-legend"><span>${escapeAttribute(fixture.home)}</span><span>${escapeAttribute(fixture.away)}</span></div>
                ${stats}
            </dialog>
        </section>
        <div class="report-lower" style="--panels:${lower.length}">${lower.join("")}</div>
        ${["home","away"].map(side => `<div class="report-map-${side}">${reportShotMap(report,side)}</div>`).join("")}
    </div>`;
}

// Escolha entre os sorteios da aba Sorteios. Espelha o js/ui/league-selector.js
// e reaproveita as classes .league-main-* do menu das ligas, para haver um só
// desenho de dropdown no site.
//
// Carrega depois do draw.js e do draw-groups.js: o activeDrawId abaixo é código
// de carregamento e lê as flags DRAW_COMPLETED e WORLDCUP_DRAW_COMPLETED, que
// só existem depois desses dois ficheiros correrem.
const draws = [
    {
        id: "croatia",
        nome: "Liga Croata",
        statusLabel: () => "2025/26",
        slot: "croatiaDrawSlot",
        track: "./assets/audio/ucl.mp3",
        completed: () => DRAW_COMPLETED,
        render: () => { if (DRAW_COMPLETED) showCompletedDraw(); }
    },
    {
        id: "mundial",
        nome: "Mundial 2026",
        statusLabel: () => WORLDCUP_DRAW_COMPLETED ? "sorteado" : "por sortear",
        slot: "wcDrawSlot",
        track: "./assets/audio/mundial.mp3",
        completed: () => WORLDCUP_DRAW_COMPLETED,
        render: () => renderWorldCupDraw()
    }
];

let activeDrawId = null;

function showDrawGallery(restoreFocus = false) {
    const previous = activeDrawId;
    activeDrawId = null;
    closeMainLeagueMenu();
    getMusicElement()?.pause();
    const selector = document.getElementById("drawSelector");
    draws.forEach(draw => document.getElementById(draw.slot).classList.remove("active"));
    selector.innerHTML = `<div class="league-album">
        <small>Liga EMG</small>
        <h2>Sorteios</h2>
        ${draws.map(draw => {
            const league = leagues.find(item => item.id === draw.id);
            const subtitle = league.torneio ? "Seleções" : "Clubes · " + draw.statusLabel();
            return competitionBand(league, subtitle, draw.completed() ? "Ver resultado" : "Abrir sorteio", "selectDraw");
        }).join("")}
    </div>`;
    if (restoreFocus) selector.querySelector(`[data-competition="${previous}"]`)?.focus({preventScroll:true});
}

function getActiveDraw() {
    return draws.find((draw) => draw.id === activeDrawId);
}

function renderDrawSelector() {
    let selector = document.getElementById("drawSelector");
    if (!selector) return;
    let editionDraws = draws;
    if (!editionDraws.length) {
        selector.innerHTML = renderEditionEmpty("O primeiro sorteio do FM27 ainda não foi definido.");
        draws.forEach((draw) => document.getElementById(draw.slot)?.classList.remove("active"));
        return;
    }

    let active = editionDraws.find((draw) => draw.id === activeDrawId) || editionDraws[0];
    activeDrawId = active.id;

    let options = editionDraws.map((draw) => `
        <button
            class="league-main-option ${draw.id === active.id ? "active" : ""}"
            type="button"
            onclick="selectDraw('${draw.id}')"
            aria-pressed="${draw.id === active.id ? "true" : "false"}"
        >
            ${draw.nome} — ${draw.statusLabel()}
        </button>
    `).join("");

    selector.innerHTML = `
        <button type="button" class="league-return" onclick="showDrawGallery(true)">← Todos os sorteios</button>
        <div class="league-main-select-wrap">
            <button class="league-main-select" type="button" onclick="toggleDrawMenu()" aria-expanded="false" aria-label="Escolher sorteio">
                ${active.nome} — ${active.statusLabel()}
            </button>
            <div class="league-main-menu">
                ${options}
            </div>
        </div>
    `;

    draws.forEach((draw) => {
        document.getElementById(draw.slot)?.classList.toggle("active", draw.id === active.id);
        const mute = document.getElementById(draw.slot)?.querySelector(".mute-btn");
        if (mute) mute.hidden = draw.completed();
    });

    active.render();
}

function toggleDrawMenu() {
    let wrap = document.querySelector("#drawSelector .league-main-select-wrap");
    if (!wrap) return;
    let willOpen = !wrap.classList.contains("open");
    closeMainLeagueMenu();
    if (willOpen) {
        wrap.classList.add("open");
        wrap.querySelector(".league-main-select")?.setAttribute("aria-expanded", "true");
    }
}

function selectDraw(drawId) {
    activeDrawId = drawId;
    closeMainLeagueMenu();
    renderDrawSelector();
    syncDrawMusic();
    document.querySelector("#drawSelector .league-main-select")?.focus({preventScroll:true});
}

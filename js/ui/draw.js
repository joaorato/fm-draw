let shuffledTeams = [];
let shuffledPlayers = [];
let remainingTeams = [];
let remainingPlayers = [];
let currentRound = 0;
let resultados = [];

const DRAW_COMPLETED = true;

// Resultado do sorteio já realizado. Vem da seed table da liga em curso — quando
// houver novo sorteio, basta trocar croatiaSeedTable pela seed table da liga nova.
const FINAL_RESULTS = croatiaSeedTable
    .filter((entry) => entry.jogador)
    .map((entry) => ({
        jogador: entry.jogador,
        equipa: entry.equipa,
        img: entry.logo,
        rank: entry.prevista
    }));

const TOTAL_ROUNDS = jogadores.length;
const ITEM_WIDTH_TEAM = 178;
const ITEM_WIDTH_PLAYER = 178;
const SPIN_DURATION = 7000;
const TEAM_SPIN_LOOPS = 5;
const PLAYER_SPIN_LOOPS = 6;

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

let clubSimulation = false;

function drawPortrait(name) {
    const coach = getCoachByShortName(name);
    const photo = coach && resolveCoachMedia(coach).cardPhoto;
    return photo ? `<img class="wc-result-photo" src="${escapeAttribute(photo)}" alt="">` : "<span></span>";
}

function drawPlayerTile(player) {
    const item = document.createElement("div");
    item.className = "roulette-item name-item";
    item.innerHTML = drawPortrait(player) + escapeAttribute(player);
    return item;
}

function scrollToElement(element) {
    setTimeout(() => {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

function normalizeLoopX(x, cycleWidth) {
    let normalized = x;
    while (normalized <= -cycleWidth) {
        normalized += cycleWidth;
    }
    return normalized;
}

function buildLoopedRouletteItems(items, itemWidth, viewportWidth, spinLoops) {
    let cycleWidth = items.length * itemWidth;
    let minCopiesForViewport = Math.ceil((viewportWidth + cycleWidth) / cycleWidth);
    let copies = Math.max(3, spinLoops + 2, minCopiesForViewport);
    let repeatedItems = [];

    for (let i = 0; i < copies; i++) {
        repeatedItems.push(...items);
    }

    return { repeatedItems, cycleWidth };
}

function animateRoulette(strip, cycleWidth, finalX, duration, onComplete, startX = 0) {
    let startTime = null;
    let done = false;
    let settledX = normalizeLoopX(finalX, cycleWidth);

    function finish() {
        if (done) return;
        done = true;
        strip.style.transform = `translateX(${settledX}px)`;
        strip.style.willChange = "auto";
        onComplete();
    }

    function frame(timestamp) {
        if (done) return;

        if (startTime === null) {
            startTime = timestamp;
        }

        let elapsed = timestamp - startTime;
        let progress = Math.min(elapsed / duration, 1);
        let eased = easeOutCubic(progress);
        let currentX = normalizeLoopX(startX + (finalX - startX) * eased, cycleWidth);

        strip.style.transform = `translateX(${currentX}px)`;

        if (progress < 1) {
            requestAnimationFrame(frame);
        } else {
            finish();
        }
    }

    requestAnimationFrame(frame);
    setTimeout(finish, duration + 120);
    return finish;
}

function start() {
    clubSimulation = DRAW_COMPLETED;
    document.getElementById("drawHeader").hidden = true;
    document.getElementById("drawBtn").hidden = true;

    shuffledTeams = [...equipas];
    shuffledPlayers = [...jogadores];
    shuffle(shuffledTeams);
    shuffle(shuffledPlayers);

    remainingTeams = [...shuffledTeams];
    remainingPlayers = [...shuffledPlayers];
    currentRound = 0;
    resultados = [];

    document.getElementById("current").innerHTML = "";
    document.getElementById("table").innerHTML = "";

    showRemainingSidebars(true);
    updateRemainingSidebars();
    startTeamRoulette();
}

function spinRoulette(parent, items, targetIndex, itemWidth, spinLoops, renderItem, onLanded) {
    prepareRoulette(parent, items, targetIndex, itemWidth, spinLoops, renderItem, onLanded)();
}

function prepareRoulette(parent, items, targetIndex, itemWidth, spinLoops, renderItem, onLanded) {
    const vpWidth = Math.max(window.innerWidth, 2560);
    let { repeatedItems, cycleWidth } = buildLoopedRouletteItems(items, itemWidth, vpWidth + 2 * itemWidth * items.length, spinLoops);

    let container = document.createElement("div");
    container.className = "roulette-container";

    let marker = document.createElement("div");
    marker.className = "roulette-marker";
    container.appendChild(marker);

    let viewport = document.createElement("div");
    viewport.className = "roulette-viewport";

    let strip = document.createElement("div");
    strip.className = "roulette-strip";
    strip.style.setProperty("--cell", itemWidth + "px");
    const origin = Math.ceil(vpWidth / 2 / cycleWidth) * cycleWidth;
    strip.style.left = "calc(50% - " + origin + "px)";
    strip.setAttribute("aria-hidden", "true");

    repeatedItems.forEach((entry, index) => {
        let item = renderItem(entry);
        item.dataset.baseIndex = index % items.length;
        strip.appendChild(item);
    });

    viewport.appendChild(strip);
    container.appendChild(viewport);
    parent.appendChild(container);
    strip.style.transform = `translateX(${-itemWidth / 2}px)`;

    let randomOffset = (Math.random() - 0.5) * (itemWidth - 2);
    let fullCycleWidth = TOTAL_ROUNDS * itemWidth;
    let totalDistance = spinLoops * fullCycleWidth;
    let adjustedLoops = Math.ceil(totalDistance / cycleWidth);
    // Anchor the strip to the centre, so fullscreen changes cannot move the winner.
    const finalX = -adjustedLoops * cycleWidth - (targetIndex + 0.5) * itemWidth + randomOffset;
    const skip = document.createElement("button");
    skip.className = "draw-skip";
    skip.textContent = "Revelar já →";

    function land() {
        skip.remove();
        if (!container.isConnected) return;
        const index = Math.floor((origin - normalizeLoopX(finalX, cycleWidth)) / itemWidth);
        strip.children[index].classList.add("winner");
        container.classList.add("locked");
        onLanded();
    }
    return () => {
        container.classList.remove("waiting");
        container.appendChild(skip);
        const finish = animateRoulette(strip, cycleWidth, finalX, SPIN_DURATION, land, -itemWidth / 2);
        skip.onclick = finish;
        if (items.length === 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    };
}

function updateRemainingSidebars() {
    let teamsEl = document.getElementById("remainingTeams");
    let playersEl = document.getElementById("remainingPlayers");

    let remainingTeamNames = remainingTeams.map((t) => t.nome);
    let remainingPlayerNames = [...remainingPlayers];

    teamsEl.innerHTML = `<div class="remaining-title">Equipas</div>` +
        [...equipas].sort((a, b) => a.rank - b.rank).map((team) => {
            let used = !remainingTeamNames.includes(team.nome);
            return `<div class="remaining-chip${used ? " used" : ""}"><img class="remaining-chip-logo" src="${team.img}" alt="${team.nome}"><span>${team.nome}</span></div>`;
        }).join("");

    playersEl.innerHTML = `<div class="remaining-title">Jogadores</div>` +
        jogadores.map((player) => {
            let used = !remainingPlayerNames.includes(player);
            return `<div class="remaining-chip${used ? " used" : ""}">${player}</div>`;
        }).join("");
}

function showRemainingSidebars(visible) {
    document.getElementById("drawPool").hidden = !visible;
}

function startTeamRoulette() {
    let current = document.getElementById("current");
    current.innerHTML = "";

    let targetTeam = shuffledTeams[currentRound];
    const items = [...remainingTeams];
    shuffle(items);
    const players = [...remainingPlayers];
    shuffle(players);
    const player = shuffledPlayers[currentRound];
    const targetIndex = items.indexOf(targetTeam);
    current.innerHTML = `
        <header><div><small>FM26　/　Liga Croata${clubSimulation ? " · Simulação" : ""}</small>
        <h2>Sorteio de clubes</h2></div><aside><small>Ronda</small>${String(currentRound + 1).padStart(2,"0")} / ${String(TOTAL_ROUNDS).padStart(2,"0")}</aside></header>
        <div class="draw-progress">${jogadores.map((_, i) => `<i class="${i < currentRound ? "past" : i === currentRound ? "now" : ""}"></i>`).join("")}</div>
        <div class="draw-phase"><b>01　Clube</b><i></i><b>02　Treinador</b><i></i><b>03　Dupla</b></div>
        <small aria-live="polite">Clubes disponíveis · ${items.length}</small>`;
    current.dataset.phase = "club";
    renderDrawHistory();

    const spinClub = prepareRoulette(current, items, targetIndex, ITEM_WIDTH_TEAM, TEAM_SPIN_LOOPS, (team) => {
        let item = document.createElement("div");
        item.className = "roulette-item";
        let image = document.createElement("img");
        image.src = team.img;
        image.alt = team.nome;
        item.appendChild(image);
        item.append(team.nome);
        return item;
    }, () => {
        remainingTeams = remainingTeams.filter((item) => item.nome !== targetTeam.nome);
        updateRemainingSidebars();
        current.querySelector(":scope > small").textContent = targetTeam.nome + " · Previsão " + targetTeam.rank + ".º";
        current.dataset.phase = "coach";
        hint.textContent = "Quem fica com o " + targetTeam.nome + "?";
        button.textContent = "Sortear treinador";
        button.hidden = false;
        button.onclick = () => {
            button.hidden = true;
            hint.textContent = "O treinador escolhido é…";
            label.textContent = "A sortear treinador…";
            spinCoach();
        };
    });
    const label = document.createElement("small");
    label.id = "coachStage";
    label.textContent = "Treinadores disponíveis · " + players.length;
    current.appendChild(label);
    const spinCoach = prepareRoulette(current, players, players.indexOf(player), ITEM_WIDTH_PLAYER,
        PLAYER_SPIN_LOOPS, drawPlayerTile, () => {
            hint.remove();
            button.remove();
            onPlayerLanded(targetTeam, player);
        });
    current.children[current.children.length - 1].classList.add("waiting");
    const hint = document.createElement("h4");
    hint.setAttribute("aria-live", "polite");
    hint.textContent = "Quem vai treinar quem?";
    current.appendChild(hint);
    const button = document.createElement("button");
    button.className = "action-btn";
    button.textContent = "Sortear clube";
    button.onclick = () => {
        button.hidden = true;
        hint.textContent = "O clube desta ronda é…";
        spinClub();
    };
    current.appendChild(button);
}

function onPlayerLanded(team, player) {
    let current = document.getElementById("current");

    current.dataset.phase = "pair";
    document.getElementById("coachStage").textContent = "Treinador sorteado";
    current.insertAdjacentHTML("beforeend", `<h3 aria-live="polite">${player} · ${team.nome}</h3>`);

    resultados.push({
        equipa: team.nome,
        jogador: player,
        rank: team.rank,
        img: team.img
    });

    remainingPlayers = remainingPlayers.filter((item) => item !== player);
    updateRemainingSidebars();
    currentRound++;
    renderDrawHistory();
    current.querySelectorAll(".draw-progress i").forEach((item, index) => {
        item.className = index < currentRound ? "past" : index === currentRound ? "now" : "";
    });
    const button = document.createElement("button");
    button.className = "action-btn";
    button.textContent = currentRound < TOTAL_ROUNDS ? "Próxima ronda" : "Ver resultado final";
    button.onclick = currentRound < TOTAL_ROUNDS ? startTeamRoulette : showResults;
    current.appendChild(button);
}

function renderDrawHistory() {
    document.getElementById("table").innerHTML = resultados.length ? `
        <div class="draw-history"><small>Duplas confirmadas · ${resultados.length} / ${TOTAL_ROUNDS}</small>
        ${resultados.map((entry,i) => `<span>${i+1} <img src="${entry.img}" alt=""><b>${entry.jogador}</b> ${entry.equipa}</span>`).join("")}</div>` : "";
}

function showCompletedDraw() {
    clubSimulation = false;
    document.getElementById("drawBtn").hidden = true;
    document.getElementById("muteBtn").style.display = "none";
    showRemainingSidebars(false);
    resultados = [...FINAL_RESULTS];
    showResults();
}

function showResults() {
    showRemainingSidebars(false);
    let current = document.getElementById("current");
    let table = document.getElementById("table");

    current.innerHTML = "";
    const header = document.getElementById("drawHeader");
    header.hidden = false;
    header.querySelector("h2").textContent = clubSimulation ? "Resultado da simulação" : DRAW_COMPLETED ? "Resultado oficial" : "Resultados finais";
    table.innerHTML = `<p>Treinadores e clubes por ordem de classificação prevista</p>` +
        [...resultados].sort((a,b) => a.rank - b.rank).map(entry => `
            <div class="draw-line"><b>${entry.rank}.º</b>${drawPortrait(entry.jogador)}
            <strong>${getCoachLinkMarkup(entry.jogador, "results-player-link")}</strong><i></i>
            <img class="draw-badge" src="${entry.img}" alt=""><span>${entry.equipa}</span></div>`).join("");
    bindCoachLinks(table);
    if (DRAW_COMPLETED) {
        table.insertAdjacentHTML("beforeend", '<button class="action-btn" onclick="start()">Nova simulação</button>' +
            (clubSimulation ? '<button class="action-btn" onclick="showCompletedDraw()">Ver resultado oficial</button>' : ""));
    }

    if (!clubSimulation && DISCORD_WEBHOOK) {
        let shareBtn = document.createElement("button");
        shareBtn.className = "action-btn gold";
        shareBtn.textContent = "Partilhar";
        shareBtn.onclick = () => shareToDiscord(shareBtn);
        table.appendChild(shareBtn);
    }

    if (clubSimulation || !DRAW_COMPLETED) scrollToElement(header);
    document.getElementById("drawBtn").innerText = "Sorteio Terminado";
}

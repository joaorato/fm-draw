function renderDenmarkDraw() {
    if (denmark.results.length) {
        const entries = denmark.results.map(({ coachId, club }, index) => ({
            jogador: coachProfiles.find(coach => coach.id === coachId).nome,
            equipa: club,
            img: denmark.clubs.find(team => team.nome === club).img,
            rank: index + 1
        }));
        showDenmarkResults(entries, true);
    } else if (!document.getElementById("denmarkSetup").innerHTML) {
        configureDenmarkDraw();
    }
}

function denmarkSelection(ids, clubs, exact) {
    const players = coachProfiles.filter(coach => ids.includes(coach.id)).map(coach => coach.nome);
    const teams = denmark.clubs.filter(team => team.eligible && (!exact || clubs.includes(team.nome)));
    const valid = [8, 9].includes(players.length) && (!exact || teams.length === players.length);
    return { players, teams, valid };
}

function configureDenmarkDraw() {
    const form = document.getElementById("denmarkSetup");
    document.getElementById("drawHeader").hidden = false;
    document.querySelector("#drawHeader h2").textContent = "Sorteio de clubes";
    document.getElementById("table").innerHTML = "";
    document.getElementById("denmarkActions").hidden = true;
    form.hidden = false;
    if (form.innerHTML) scrollToElement(document.getElementById("drawHeader"));
    if (!form.innerHTML) {
        form.innerHTML = `
            <fieldset class="dk-mode"><legend>Modo de sorteio</legend>
                <label><input type="radio" name="mode" value="open" checked>Todos os 10 clubes elegíveis</label>
                <label><input type="radio" name="mode" value="exact">Escolher um clube por treinador</label>
            </fieldset>
            <div class="dk-columns">
                <fieldset><legend>Treinadores · escolher 8 ou 9</legend>
                    ${coachProfiles.map(coach => `<label><input type="checkbox" name="coach" value="${coach.id}" ${jogadores.includes(coach.nome) ? "checked" : ""}>
                        ${drawPortrait(coach.nome)}${coach.nome}</label>`).join("")}
                </fieldset>
                <fieldset><legend>Clubes elegíveis</legend>
                    ${denmark.clubs.filter(team => team.eligible).map(team => `<label><input type="checkbox" name="club" value="${team.nome}" checked>
                        <img src="${team.img}" alt="">${team.nome}</label>`).join("")}
                </fieldset>
            </div>
            <p>Fora do sorteio · FC Copenhaga e FC Midtjylland</p>
            <output aria-live="polite"></output>
            <button type="submit" class="action-btn">Começar sorteio</button>
            ${denmark.results.length ? '<button type="button" class="action-btn" onclick="renderDenmarkDraw()">Voltar ao resultado oficial</button>' : ""}`;
    }
    function refresh() {
        const exact = form.elements.mode.value === "exact";
        const selected = name => Array.from(form.querySelectorAll("input[name=" + name + "]:checked"), input => input.value);
        form.querySelectorAll("input[name=club]").forEach(input => {
            input.disabled = !exact;
            if (!exact) input.checked = true;
        });
        const selection = denmarkSelection(selected("coach"), selected("club"), exact);
        const { players, teams, valid } = selection;
        form.querySelector("output").textContent = players.length + " treinadores · " + teams.length + " clubes · " +
            (![8, 9].includes(players.length) ? "Escolhe 8 ou 9 treinadores" :
                !valid ? "Escolhe " + players.length + " clubes" : players.length + " rondas");
        form.querySelector("button[type=submit]").disabled = !valid;
        return selection;
    }
    form.onchange = refresh;
    form.onsubmit = event => {
        event.preventDefault();
        const { valid, teams, players } = refresh();
        if (!valid || form.hidden) return;
        form.hidden = true;
        startDenmarkDraw(teams, players);
        scrollToElement(document.getElementById("current"));
    };
    refresh();
}

function showDenmarkResults(entries, official) {
    showRemainingSidebars(false);
    document.getElementById("denmarkSetup").hidden = true;
    document.getElementById("current").innerHTML = "";
    const header = document.getElementById("drawHeader");
    header.hidden = false;
    header.querySelector("h2").textContent = official ? "Resultado oficial" : "Resultados finais";
    renderClubResults(document.getElementById("table"), entries, "Duplas por ordem de sorteio");
    const actions = document.getElementById("denmarkActions");
    actions.hidden = false;
    actions.innerHTML = `
        <button class="action-btn" type="button">Guardar resultado</button>
        <button class="action-btn" type="button" onclick="configureDenmarkDraw()">${official ? "Simular sorteio" : "Simular novamente"}</button>
        ${!official && denmark.results.length ? '<button class="action-btn" onclick="renderDenmarkDraw()">Voltar ao resultado oficial</button>' : ""}
        <p role="status"></p>`;
    actions.querySelector("button").onclick = event => saveDenmarkResult(entries, event.currentTarget);
    if (!official) scrollToElement(header);
}

async function saveDenmarkResult(entries, button) {
    const status = button.parentElement.querySelector("[role=status]");
    button.disabled = true;
    status.textContent = "A preparar imagem…";
    try {
        const images = await Promise.all([denmark.logo, ...entries.map(entry => entry.img)].map(async src => {
            const image = new Image();
            image.src = src;
            await image.decode();
            return image;
        }));
        const canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 220 + 110 * entries.length;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#061125";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#7bddff";
        ctx.font = "bold 26px Segoe UI, sans-serif";
        ctx.fillText("LIGA EMG     /     FM27", 54, 60);
        ctx.fillStyle = "white";
        ctx.font = "italic 900 52px Segoe UI, sans-serif";
        ctx.fillText("LIGA DINAMARQUESA", 50, 126);
        function badge(image, x, y, size) {
            const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
            const w = image.naturalWidth * scale;
            const h = image.naturalHeight * scale;
            ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
        }
        badge(images[0], 1060, 84, 138);
        entries.forEach((entry, i) => {
            const y = 180 + i * 110;
            ctx.fillStyle = "#0c203c";
            ctx.fillRect(36, y, 1128, 106);
            ctx.font = "bold 34px Segoe UI, sans-serif";
            ctx.fillStyle = "#ffda80";
            ctx.fillText(String(i + 1).padStart(2, "0"), 62, y + 65);
            ctx.fillStyle = "white";
            ctx.fillText(entry.jogador, 162, y + 65, 395);
            badge(images[i + 1], 640, y + 53, 78);
            ctx.fillText(entry.equipa, 722, y + 65, 420);
        });
        const link = document.createElement("a");
        link.download = "sorteio-dinamarca.png";
        link.href = canvas.toDataURL("image/png");
        link.click();
        status.textContent = "";
    } catch (error) {
        console.error(error);
        status.textContent = "Não foi possível gerar a imagem. Confirma os emblemas ou abre o site por HTTP.";
    } finally {
        button.disabled = false;
    }
}

function numberHighlights(recap) {
    const league = recap.competitions.find(item => item.id === "croatia");
    if (!league) return null;
    const matches = recap.matches.filter(m => m.league === league && league.golos.isLeagueMatch(m.fixture));
    const stats = league.tabela.filter(t => t.jogador).map(team => {
        const games = matches.filter(m => m.homeCoach === team.jogador || m.awayCoach === team.jogador);
        const wins = games.filter(m => getFixtureOutcome(m.fixture, team.equipa).result === "V");
        const away = wins.filter(m => m.awayCoach === team.jogador);
        const home = wins.length - away.length;
        return { team, games, wins, away, home, difference: away.length - home, share: wins.length ? home / wins.length : 0,
            clean: games.filter(m => !getFixtureOutcome(m.fixture, team.equipa).goalsAgainst),
            narrow: wins.filter(m => Math.abs(m.fixture.homeGoals - m.fixture.awayGoals) === 1),
            five: games.filter(m => m.fixture.homeGoals + m.fixture.awayGoals >= 5),
            zeros: games.filter(m => m.fixture.homeGoals === 0 && m.fixture.awayGoals === 0) };
    }).filter(row => row.games.length);
    if (!stats.length) return null;
    const leaders = key => {
        const value = row => Array.isArray(row[key]) ? row[key].length : row[key];
        const max = Math.max(...stats.map(value));
        return max > 0 ? stats.filter(row => value(row) === max) : [];
    };
    return { league, stats, leaders, zeros: matches.filter(m => !m.fixture.homeGoals && !m.fixture.awayGoals) };
}

function numberPortrait(name) {
    const coach = getCoachByShortName(name);
    return coach ? `<img alt="" src="${escapeAttribute(resolveCoachMedia(coach).cardPhoto)}">` : "";
}

function numberRecords(recap) {
    const data = numberHighlights(recap);
    if (!data) return "";
    const { league, leaders, zeros } = data;
    const names = rows => rows.map(row => row.team.jogador).join(" e ");
    const records = [["away","Vitórias fora"], ["clean","Jogos sem sofrer"], ["narrow","Vitórias pela margem mínima"]];
    const stories = [
        ["five", "Jogos com cinco ou mais golos", row => `${row.five.length} dos ${row.games.length} jogos de ${row.team.equipa} tiveram pelo menos cinco golos.`],
        ["zeros", "Empates a zero", row => `Participou em ${row.zeros.length} dos ${zeros.length} empates a zero do campeonato.`],
        ["difference", "Mais vitórias fora do que em casa", row => `${row.away.length} vitórias fora e ${row.home} em casa. Diferença de ${row.difference}.`],
        ["share", "Maior proporção de vitórias em casa", row => `${row.home} das ${row.wins.length} vitórias foram em casa (${(100 * row.share).toLocaleString("pt-PT",{maximumFractionDigits:1})}%).`]
    ];
    const detail = (row, matches, copy = "") => `<h4>${getCoachLinkMarkup(row.team.jogador)}</h4>
        ${copy ? `<p>${escapeAttribute(copy)}</p>` : ""}${matches.map(historyMatchMarkup).join("")}`;
    return `<h2>Recordes dos treinadores</h2><small>${league.nome} · ${league.tabela[0].j} jornadas</small>
        <div class="num-pair num-records"><div>${records.map(([key,label]) => {
            const rows = leaders(key);
            if (!rows.length) return "";
            return `<details><summary><span class="num-faces">${rows.map(r => numberPortrait(r.team.jogador)).join("")}</span>
                <span>${names(rows)}<small>${label}</small></span><b>${rows[0][key].length}</b></summary>
                ${rows.map(r => detail(r,r[key])).join("")}</details>`;
        }).join("")}</div><aside><span class="num-label">Sabias que…</span>
        ${stories.map(([key,label,copy]) => {
            const rows = leaders(key);
            return rows.length ? `<details><summary>${names(rows)} · ${label}</summary>
                ${rows.map(r => detail(r,Array.isArray(r[key]) ? r[key] : r.wins,copy(r))).join("")}</details>` : "";
        }).join("")}</aside></div>`;
}

function numberOverview(recap) {
    const groups = Array.from({length:8}, () => []);
    for (const match of recap.matches) {
        groups[Math.min(7, match.fixture.homeGoals + match.fixture.awayGoals)].push(match);
    }
    const maximum = Math.max(...groups.map(group => group.length));
    const totals = [[recap.goals,"Golos"], [recap.matches.length,"Jogos"],
        [(recap.goals / recap.matches.length).toFixed(2).replace(".", ","),"Golos / jogo"], [recap.reports,"Relatórios"]];
    const partial = recap.competitions.some(l => l.id === "scotland");
    const markup = `<div class="num-hero num-pair"><div><span class="num-label">Liga EMG　/　${getSelectedEditionName()}</span>
        <h1>Em números</h1><div class="num-totals">${totals.map(([value,label]) =>
            `<div><b>${value.toLocaleString("pt-PT")}</b><small>${label}</small></div>`).join("")}</div></div>
        <div><span class="num-label">Jogos por número de golos</span><div class="num-bars">
        ${groups.map((group,i) => `<button type="button" aria-pressed="false" aria-controls="numList" data-bin="${i}"
            aria-label="${group.length} jogos com ${i === 7 ? "sete ou mais" : i} golos"><b>${group.length}</b>
            <i style="height:${Math.max(2,94 * group.length / maximum)}px"></i>${i === 7 ? "7+" : i}</button>`).join("")}
        </div><small>Escolhe uma coluna para consultar os jogos ↗</small></div></div>
        <div id="numList" hidden></div><details class="num-criteria"><summary>${recap.competitions.length} competições${partial ? " · Escócia com calendário parcial" : ""}　ⓘ</summary>
        Contamos os resultados registados, sem os golos dos desempates por penáltis. Os recordes de jogos exigem participação EMG.
        ${partial ? "A Escócia fica fora das séries e os jogos remetem para o calendário." : ""}</details>`;
    return { groups, markup };
}

function bindNumberChart(root, groups) {
    const list = root.querySelector("#numList");
    const buttons = root.querySelectorAll("[data-bin]");
    buttons.forEach(button => button.onclick = () => {
        const open = button.getAttribute("aria-pressed") !== "true";
        buttons.forEach(b => b.setAttribute("aria-pressed", String(open && b === button)));
        list.hidden = !open;
        if (!open) return;
        const index = Number(button.dataset.bin);
        const matches = groups[index];
        list.innerHTML = `<button type="button">Fechar ×</button><h2>${matches.length} jogos · ${index === 7 ? "7 ou mais" : index} golos</h2>
            <div class="history-match-list">${matches.map(historyMatchMarkup).join("")}</div>`;
        bindHistoryMatches(list);
        list.querySelector("button").onclick = () => {
            button.click();
            button.focus();
        };
    });
}

function numberFeatures(recap) {
    const featured = recap.chaotic[0];
    const others = [...new Set([...recap.chaotic, ...recap.biggestWins])].filter(m => m !== featured);
    const match = featured ? (() => {
        const { fixture: f, league } = featured;
        const side = key => `<span><img src="${escapeAttribute(getLeagueTeamLogo(league,f[key]))}" alt="">
            ${escapeAttribute(f[key])}<small>${escapeAttribute(featured[key + "Coach"] || "PC")}</small></span>`;
        return `<button class="num-match" type="button" data-history-league="${league.id}" data-history-fixture="${escapeAttribute(f.fixtureKey)}">
            <span class="num-label">${escapeAttribute(f.competition)} · ${escapeAttribute(f.date)}</span>
            <span class="num-score">${side("home")}<b>${getFixtureScoreLabel(f)}</b>${side("away")}</span>
            ${f.report ? "Ver relatório" : "Ver no calendário"} ↗</button>`;
    })() : "";
    const shared = recap.biggestWins.includes(featured);
    return `<div class="num-pair"><section><h2>Jogo com mais golos</h2>${match}
        ${others.length ? `<details><summary>${shared ? "Também a maior goleada" : "Maior goleada"} · Ver outros jogos</summary>
            ${others.map(historyMatchMarkup).join("")}</details>` : ""}</section>
        <section><h2>Maior surpresa</h2>${recap.surprises.map(({league,team,gain}) =>
            `<div class="num-upset">${numberPortrait(team.jogador)}<div><span class="num-label">${league.nome} · ${team.equipa}</span>
            <h3>${getCoachLinkMarkup(team.jogador)}</h3><b>+${gain} lugares</b><p>Previsão　${team.prevista}.º　→　${team.pos}.º lugar final</p></div></div>`).join("") || "Sem subidas face à previsão."}</section></div>`;
}

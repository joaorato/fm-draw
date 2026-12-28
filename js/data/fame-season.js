function fameStreak(matches, size, predicate) {
    return matches.some((_, i) => i + size <= matches.length && matches.slice(i, i + size).every(predicate));
}

function seasonFeats({ league, team, matches, closed, history }) {
    const away = matches.filter(m => !m.isHome);
    const rivals = league.tabela.filter(t => t.jogador && t !== team);
    const wins = m => m.diff > 0;
    const count = test => matches.filter(test).length;
    const last = matches.at(-1);
    const before = history.at(-2)?.rows || [];
    const complete = closed && matches.length === team.j && team.j > 0;
    const podium = league.tabela.filter(t => t.pos <= 3);
    const rules = {
        seis: matches.some(m => m.gf >= 6),
        tres: matches.some(m => m.gf >= 3 && m.diff < 0),
        invicto: fameStreak(matches, 10, m => m.diff >= 0),
        maquina: fameStreak(matches, 12, m => m.gf > 0),
        turista: fameStreak(away, 3, wins),
        casa: away.some((_, i) => i + 4 <= away.length && away.slice(i, i + 4).every(m => m.diff < 0)
            && away.slice(i, i + 4).filter(m => !m.gf).length >= 3),
        balneario: matches.some(m => m.earlyAgainst >= 2),
        posse: count(m => m.possession >= 60 && m.target === 0) >= 2,
        autocarro: matches.some(m => wins(m) && m.possession <= 30),
        sorte: count(m => wins(m) && m.xg < 1) >= 3,
        baliza: count(m => !m.gf && m.xg >= 1.5) >= 3,
        relvado: matches.some(m => m.diff < 0 && m.xg >= 1.5 && m.xg >= 2 * m.opponentXg),
        imposto: complete && team.pos > 3 && podium.length === 3 && podium.every(t => {
            const games = matches.filter(m => m.opponent === t);
            return games.length && games.reduce((sum,m) => sum + m.points, 0) >= games.length * 1.5;
        }),
        funeral: count(m => m.at75 < 0 && wins(m)) >= 3,
        empate: matches.some(m => m.at75 <= -2 && !m.diff),
        bancada: matches.some(m => wins(m) && m.earlyRed),
        automatico: fameStreak(matches, 5, wins),
        passar: fameStreak(matches, 5, m => !m.ga),
        filme: fameStreak(matches, 3, m => m.gf === 1 && m.ga === 1),
        futebol: count(m => wins(m) && m.possession < 40) >= 5,
        amigo: count(m => wins(m) && !m.ga && m.againstTarget >= 5) >= 3,
        eficiencia: matches.some(m => wins(m) && m.gf >= 3 && m.gf === m.target),
        vinganca: matches.some((m,i) => m.diff <= -3 && m.opponent?.jogador &&
            matches.slice(i + 1).find(n => n.opponent === m.opponent)?.diff >= -m.diff),
        territorios: complete && away.length >= 12 && away.every(wins),
        invenciveis: complete && !team.d && team.pos > 1,
        simples: complete && matches.every(m => m.gf > 0),
        remontada: matches.some(m => wins(m) && m.downThree),
        milagre: complete && team.pos === 1 && before.find(t => t.equipa === team.equipa)?.pos >= 3,
        exterminador: complete && rivals.length >= 5 && rivals.every(t => [true,false].every(home =>
            matches.some(m => m.opponent === t && m.isHome === home && wins(m)))),
        festas: complete && wins(last) && last.opponent?.jogador && last.opponent.pos !== 1 &&
            before[0]?.equipa === last.opponent.equipa
    };
    return rules;
}

function danishSeasonFeats(league, team, matches, closed) {
    const giants = ["FC Copenhaga", "FC Midtjylland"];
    const big = matches.filter(m => giants.includes(m.opponent?.equipa));
    const regular = matches.filter(m => m.fixture.round <= 22);
    const split = matches.filter(m => m.fixture.round > 22);
    const rank = rows => rows?.find(t => t.equipa === team.equipa)?.pos;
    const start = league.split ? rank(league.regularRows) : null;
    const position = round => rank(league.evolucao?.history?.find(frame => frame.round === round)?.rows);
    const top = start && start <= 6;
    return {
        exilio: start > 6 && validPrediction(team, league.tabela.length) && team.prevista <= 3,
        saque: big.some(m => !m.isHome && m.diff > 0),
        valhala: top && team.prevista > 6,
        barco: closed && start >= 11 && team.pos <= 10,
        thor: big.some(m => m.gf >= 4),
        asgard: top && position(21) > 6,
        midgard: closed && team.pos === 7 && team.pts - league.tabela.find(t => t.pos === 8)?.pts >= 10,
        banquete: top && new Set(split.filter(m => m.diff > 0).map(m => m.opponent)).size === 5,
        ponte: closed && top && start - team.pos >= 3,
        revolta: closed && team.prevista > 6 && giants.every(name => league.tabela.find(t => t.equipa === name)?.pos > team.pos),
        inverno: split.length === 10 && split.every(m => m.diff >= 0),
        preco: closed && start === 1 && position(31) === 1 && team.pos !== 1,
        vinganca: league.tabela.some(t => regular.filter(m => m.opponent === t && m.diff < 0).length === 2 &&
            split.filter(m => m.opponent === t && m.diff > 0).length === 2),
        ragnarok: closed && start === 6 && team.pos === 1,
        queda: closed && big.length >= 4 && giants.every(name => big.some(m => m.opponent.equipa === name)) && big.every(m => m.diff > 0)
    };
}

// Career milestones unlock once, in the season in which the threshold is first reached.
function careerFames(rows) {
    const earned = new Map();
    const rivals = new Map();
    const clubs = new Set(), countries = new Set();
    let cups = 0, seconds = 0, surprises = 0, streak = 0, previous;
    for (const row of rows) {
        const { team, league, matches } = row;
        const grant = (key, condition, evidence = team.equipa) => {
            if (condition && !earned.has(key)) earned.set(key, { key, league, evidence });
        };
        for (const m of matches) {
            const name = m.opponent?.jogador;
            if (!name) continue;
            const rival = rivals.get(name) || { wins: 0, drought: 0 };
            if (m.diff > 0) {
                rival.wins++;
                rival.drought = 0;
            } else rival.drought++;
            rivals.set(name, rival);
            grant("besta", rival.wins >= 10, name);
            grant("trauma", rival.drought >= 10, name);
        }
        if (!row.closed) continue;
        const champion = team.pos === 1;
        const cup = league.tacas?.some(t => t.jogador === team.jogador && t.tipo === "Vencedor da Taça");
        if (cup) cups++;
        if (team.pos === 2) seconds++;
        if (champion) {
            clubs.add(team.equipa);
            countries.add(league.countryId || league.id);
            if (team.prevista > 3) surprises++;
        }
        streak = champion ? streak + 1 : 0;
        const close = row => row.team.pos === 2 && row.league.tabela.find(t => t.pos === 1)?.pts - row.team.pts <= 3;
        grant("dobradinha", champion && cup);
        grant("coroa", previous && close(previous) && close(row));
        grant("machado", previous && previous.league.tabela.every(t => t === previous.team || t.gm < previous.team.gm)
            && league.tabela.every(t => t === team || t.gs < team.gs));
        grant("tacas", cups >= 3);
        grant("segundo", seconds >= 3);
        grant("roda", previous?.team.zone === "relegated" && champion);
        grant("mercenario", clubs.size >= 3);
        grant("passaporte", countries.size >= 3);
        grant("especialista", surprises >= 2);
        grant("tres", streak >= 3);
        previous = row;
    }
    return [...earned.values()];
}

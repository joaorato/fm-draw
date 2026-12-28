// Match facts are shared by the public catalogue and the offline review.
function fameMatches(league, team, fixtures = league.fixtures) {
    return fixtures.flatMap(fixture => {
        const outcome = getFixtureOutcome(fixture, team.equipa);
        if (!outcome) return [];
        const { goalsFor: gf, goalsAgainst: ga, isHome } = outcome;
        const side = isHome ? "home" : "away";
        const other = isHome ? "away" : "home";
        const opponent = league.tabela.find(row => row.equipa === fixture[other]);
        const stat = (label, key = side) => {
            const value = fixture.report?.stats?.find(s => s.label === label)?.[key];
            return value == null ? NaN : parseFloat(String(value).replace(",", "."));
        };
        const times = key => (fixture.report?.events?.[key] || []).map(readGoalEvent)
            .filter(event => !event.sendOff).map(event => radarMinute(event.minute));
        const scored = times(side);
        const conceded = times(other);
        const valid = !!fixture.report && scored.length === gf && conceded.length === ga &&
            [...scored, ...conceded].every(Number.isFinite);
        const at = minute => valid ? scored.filter(t => t <= minute).length - conceded.filter(t => t <= minute).length : NaN;
        const first = valid ? Math.sign(Math.min(...conceded) - Math.min(...scored)) : NaN;
        const diff = gf - ga;
        const points = diff > 0 ? 3 : diff === 0 ? 1 : 0;
        const at75 = at(75000);
        const delta = Number.isFinite(at75) ? points - (at75 > 0 ? 3 : at75 === 0 ? 1 : 0) : NaN;
        return [{ fixture, opponent, gf, ga, diff, points, isHome, first, at75, delta, half: at(45999),
            earlyAgainst: valid ? conceded.filter(t => t <= 10000).length : NaN,
            earlyRed: fixture.report?.events?.[side]?.map(readGoalEvent).some(e => e.sendOff && radarMinute(e.minute) <= 45999),
            downThree: valid && conceded.some(t => at(t) <= -3),
            opponentXg: stat("xG", other),
            late: valid ? scored.filter(t => t >= 90000).length : NaN,
            added: valid ? scored.filter(t => t > 90000 && t < 91000).length : NaN,
            concededLate: valid ? conceded.filter(t => t >= 90000).length : NaN,
            possession: stat("Posse"), fouls: stat("Faltas"), xg: stat("xG"),
            shots: stat("Remates"), target: stat("Remates à Baliza"), againstTarget: stat("Remates à Baliza", other) }];
    });
}

function leagueFameMetrics(team, table, matches, rounds = 36, closed = false) {
    const metrics = {};
    const count = (id, threshold, predicate) => {
        const total = matches.filter(predicate).length;
        if (total >= leagueFameThreshold(threshold, rounds)) metrics[id] = total;
    };
    const sum = (id, rows, read, threshold, lower = false, mean = false, minimum = 1) => {
        const values = rows.map(read);
        if (values.length < minimum || !values.every(Number.isFinite)) return;
        const value = values.reduce((a,b) => a + b, 0) / (mean ? values.length : 1);
        if (lower ? value <= threshold : value >= threshold) metrics[id] = Number(value.toFixed(2));
    };
    const favorites = table.filter(row => row !== team && Number.isFinite(row.prevista))
        .sort((a,b) => a.prevista - b.prevista).slice(0,3);
    const home = matches.filter(m => m.isHome);
    const away = matches.filter(m => !m.isHome);
    const strong = matches.filter(m => favorites.includes(m.opponent));
    const first = matches.filter(m => m.first === 1);
    const completeEvents = matches.every(m => Number.isFinite(m.at75) && (!m.gf && !m.ga || Number.isFinite(m.first) && m.first !== 0));
    const behind = matches.filter(m => m.first === -1);
    const minimum = Math.ceil(rounds / 4);
    count("tres-e-o-minimo", 15, m => m.gf >= 3);
    sum("passaporte-carimbado", away, m => m.points, leagueFameThreshold(32, rounds), false, false, rounds / 2);
    if (closed && strong.length && table.every(t => Number.isFinite(t.prevista))) sum("cacador-de-gigantes", strong, m => m.points, Math.ceil(20 * strong.length / 12));
    sum("ate-ao-ultimo-apito", matches, m => m.delta, 8);
    count("o-discurso-do-intervalo", 5, m => m.half < 0 && m.points > 0);
    count("vitoria-tardia", 4, m => m.at75 <= 0 && m.diff > 0);
    count("portas-abertas", 16, m => m.ga >= 3);
    count("o-apagao-final", 5, m => m.at75 >= 0 && m.diff < 0);
    count("dias-de-tempestade", 8, m => m.diff <= -3);
    count("o-rei-do-0-0", 5, m => !m.gf && !m.ga);
    count("bilhete-bem-pago", 14, m => m.gf + m.ga >= 5);
    if (matches.length >= minimum && completeEvents) {
        sum("fechou-a-loja", first, m => m.diff > 0 ? 100 : 0, 85, false, true, 4);
        sum("vantagem-de-papel", first, m => m.diff > 0 ? 100 : 0, 40, true, true, 4);
        sum("reacao-em-cadeia", behind, m => m.points, 1, false, true, 4);
    }
    sum("luvas-brancas", matches, m => m.fouls, 9, true, true, minimum);
    sum("fortaleza", home, m => Number(m.diff > 0), leagueFameThreshold(14, rounds), false, false, rounds / 2);
    sum("quarto-de-hora-fatal", matches, m => m.delta, -9, true);
    sum("a-bola-queima", matches, m => m.possession, 40, true, true, minimum);
    sum("a-bola-e-minha", matches, m => m.possession, 55, false, true, minimum);
    count("porta-blindada", 9, m => m.ga === 0);
    count("polvora-molhada", 10, m => m.gf === 0);
    count("intervalo-para-esquecer", 4, m => m.half > 0 && m.diff <= 0);
    sum("casa-assombrada", home, m => Number(m.diff < 0), leagueFameThreshold(10, rounds), false, false, rounds / 2);
    count("paz-armada", 3, m => m.gf >= 2 && m.diff === 0);
    count("so-vim-pelo-ponto", 12, m => m.diff === 0);
    count("um-chega", 3, m => m.gf === 1 && m.ga === 0);
    count("marcas-tu-marco-eu", 26, m => m.gf && m.ga);
    count("ja-tinham-saido-do-estadio", 4, m => m.late > 0);
    count("ja-estava-no-autocarro", 5, m => m.concededLate > 0);
    count("a-justa", 6, m => m.diff === 1);
    count("aquecimento-de-45-minutos", 13, m => m.half === 0);
    count("morreu-na-praia", 7, m => m.diff === -1);
    count("primeiro-a-chegar", 21, m => m.first === 1);
    count("fugiu-entre-os-dedos", 3, m => m.at75 > 0 && m.diff <= 0);
    return metrics;
}

function singleGameFames(matches) {
    return {
        resposta: matches.some(m => m.first === -1 && m.diff > 0),
        arrasador: matches.some(m => m.diff >= 5),
        "colapso-nacional": matches.some(m => m.diff <= -5),
        "defesa-em-teletrabalho": matches.some(m => m.ga >= 7),
        "isto-nao-e-futebol-e-tenis": matches.some(m => m.gf + m.ga >= 10)
    };
}

function worldFameMetrics(team, matches, closed = true) {
    const group = matches.filter(m => m.fixture.grupo);
    const knockout = matches.filter(m => !m.fixture.grupo && m.fixture.round !== "3p");
    const won = m => getWorldCupFixtureWinner(m.fixture) === team.equipa;
    const passed = knockout.filter(won);
    const last = matches.at(-1);
    const final = last?.fixture.round === "final";
    const eliminated = knockout.at(-1);
    const groupExit = closed && group.length === 3 && !knockout.length;
    const groupTable = worldCupGroupTables.find(g => g.id === team.grupo);
    const penalties = m => /^p\s/.test(m.fixture.displayScore || "");
    const duels = passed.filter(m => m.opponent?.jogador);
    const direct = m => m.diff > 0 && !penalties(m) && won(m);
    const start = knockout.findIndex((_, i) => i + 3 <= knockout.length && knockout.slice(i, i + 3).every(direct));
    const result = m => `${team.equipa} ${m.gf}–${m.ga} ${m.opponent.equipa}${penalties(m) ? " (pen.)" : ""}`;
    const evidence = {
        duelo: duels.length === 1 ? result(duels[0]) : "",
        "sem-penaltis": start < 0 ? "" : knockout.slice(start, start + 3).map(result).join(" · "),
        elite: last?.fixture.round === "3p" ? team.equipa + (won(last) ? " · Bronze" : " · 4.º lugar") : ""
    };
    const clean = group.length === 3 && group.every(m => m.diff > 0);
    const total = key => matches.reduce((sum,m) => sum + m[key], 0);
    const rules = {
        missao: closed && last?.fixture.round === "r32",
        dezasseis: closed && last?.fixture.round === "r16",
        oito: closed && last?.fixture.round === "qf",
        elite: closed && last?.fixture.round === "3p",
        finalista: final && !won(last),
        sempre: closed && matches.length >= 3 && matches.every(m => m.gf > 0),
        ...singleGameFames(matches),
        marcha: fameStreak(matches, 5, m => m.diff >= 0),
        "o-conquistador": final && won(last),
        "maquina-de-guerra": total("gf") >= 20,
        "passeio-na-fase-de-grupos": clean,
        "especialista-em-eliminatorias": passed.length >= 4,
        "renascido-das-cinzas": matches[0]?.diff < 0 && final,
        duelo: closed && duels.length === 1,
        "carrasco-da-emg": duels.length >= 2,
        "sem-penaltis": start >= 0,
        "promessa-falhada": clean && knockout.length === 1 && !passed.length,
        "quase-imortal": final && !won(last) && matches.slice(0,-1).every(m => m.diff >= 0),
        "cardiologista-oficial": passed.filter(m => m.diff === 1).length >= 3,
        "so-faltou-o-guarda-redes": passed.some(m => m.ga >= 4),
        "o-importante-e-participar": closed && matches.length >= 3 && total("gf") === 0,
        "rei-dos-penaltis": passed.filter(penalties).length >= 2,
        "muralha-internacional": matches.filter(m => !m.ga).length >= 3,
        "sangue-frio": passed.some(penalties),
        "turista-internacional": groupExit && group.every(m => m.diff <= 0),
        "ultimo-voo-para-casa": groupTable?.concluido && groupTable.rows.at(-1).equipa === team.equipa,
        "pesadelo-defensivo": total("ga") >= 12,
        "a-maldicao-dos-penaltis": eliminated && !won(eliminated) && penalties(eliminated),
        "despedida-amarga": closed && matches.length >= 3 && matches.slice(-2).every(m => m.diff < 0),
        "check-in-e-check-out": knockout.length === 1 && !passed.length,
        "o-diplomata": group.filter(m => m.diff === 0).length >= 2,
        "a-medalha-de-chocolate": last?.fixture.round === "3p" && !won(last)
    };
    const earned = Object.fromEntries(Object.keys(rules).filter(key => rules[key]).map(key => [key, evidence[key] || team.equipa]));
    return { ...earned, ...worldExpectationAwards(team, matches, closed) };
}

function danishFameProgress(seasons, coach) {
    const rows = [1, 2, 3].map(year => {
        const league = seasons.find(l => l.seasonNumber === year);
        const team = league?.tabela.find(t => t.jogador === coach.nome);
        if (!team) return null;
        const matches = fameMatches(league, team, league.fixtures.filter(league.golos.isLeagueMatch));
        const closed = league.status === "completed" && team.j > 0;
        const rules = danishSeasonFeats(league, team, matches, closed);
        return { year, league, team, matches, closed, rules,
            losses: matches.filter(m => m.delta < 0).length };
    });
    const first = rows[0];
    const saga = rows.map((row,index) => {
        if (index && first?.closed && row && row.team.equipa !== first.team.equipa) return "Impossível";
        if (!row?.closed) return row?.matches.length ? "Em curso" : "Por disputar";
        const target = [row.team.pos > row.league.tabela.length / 2, row.team.pos <= 3, row.team.pos === 1][index];
        return target && row.team.equipa === first?.team.equipa ? "Confirmado" : "Falhou";
    });
    // Only participants with games in every season played so far can still qualify.
    const played = rows.filter(row => row?.team.j > 0);
    const finished = rows.every(row => row?.closed);
    const rivals = (played[0]?.league.tabela || []).filter(t => t.jogador && t.jogador !== coach.nome &&
        played.every(r => r.league.tabela.some(other => other.jogador === t.jogador && other.j > 0)))
        .map(t => t.jogador);
    const beaten = new Set(played.flatMap(r => r.matches.filter(m => m.diff > 0).map(m => m.opponent?.jogador)));
    const missing = rivals.filter(name => !beaten.has(name));
    const harald = { total: rivals.length, wins: rivals.length - missing.length, missing,
        earned: finished && rivals.length >= 5 && !missing.length };
    const changedClub = played.find(r => r.team.equipa !== played[0].team.equipa);
    const missedTitle = played.find(r => r.closed && r.team.pos !== 1);
    const unbeaten = played.some(r => r.closed && r.team.d === 0);
    const knud = { changedYear: changedClub?.year, missedYear: missedTitle?.year, position: missedTitle?.team.pos,
        lostEverySeason: rows.every(r => r?.team.j > 0 && r.team.d > 0),
        titles: played.filter(r => r.closed && r.team.pos === 1).length, unbeaten,
        earned: finished && !changedClub && !missedTitle && unbeaten };
    const awards = [];
    for (const [index,row] of rows.entries()) {
        if (!row) continue;
        const previous = rows[index - 1];
        row.rules.arvore = previous?.closed && previous.team.pos === 7 && row.closed && row.team.pos === 1 && row.team.equipa === previous.team.equipa;
        if (index === 2 && finished) {
            const trend = danishForecastStreak(rows);
            if (trend) row.rules[trend] = true;
            row.rules.viking = rows[0].team.pos > 3 && rows[1].team.pos > 3 && row.team.pos === 1;
            row.rules["a-saga-de-ragnar"] = saga.every(s => s === "Confirmado");
            row.rules["o-imperio-de-knud"] = knud.earned;
            row.rules["a-maldicao-de-loki"] = rows.every(r => r.losses >= 5);
            row.rules["harald-blatand-todos-emparelhados"] = harald.earned;
        }
        for (const [key, earned] of Object.entries(row.rules)) {
            if (!earned) continue;
            let evidence = row.team.equipa + " · Época " + row.year;
            if (["nornas", "destino", "abandono"].includes(key)) {
                evidence = rows.map(r => r.team.prevista + ".º → " + r.team.pos + ".º").join(" · ");
            }
            awards.push({ key, league: row.league, evidence });
        }
    }
    return { saga, awards, harald, knud, finished, started: played.length > 0,
        positions: rows.map(r => r?.team.j > 0 ? r.team.pos : null) };
}

const fameScopes = { croatia: "croacia", scotland: "escocia", mundial: "mundial" };

function calculateFameAwards() {
    const awards = [];
    const seasons = leagues.filter(l => l.countryId === "dinamarca").sort((a,b) => a.seasonNumber - b.seasonNumber);
    const careers = new Map(coachProfiles.map(c => [c.id, []]));
    const add = (league, scope, coachId, key, evidence, sample) => {
        const ruleId = scope + "-" + key;
        const rule = fameRules.find(item => item.id === ruleId);
        if (!rule) throw new Error("Missing fame rule: " + ruleId);
        const snapshot = fameScopes[league.id] === scope && coachFameCatalog.find(r => r.id === ruleId && Object.hasOwn(r.earned, coachId));
        awards.push({ ruleId, coachId, evidence: snapshot ? snapshot.earned[coachId] : evidence, sample,
            edition: league.editionId, competition: league.id, season: league.epoca,
            provisional: league.status !== "completed", level: snapshot ? snapshot.level : rule.level });
    };
    for (const league of [...leagues.filter(l => fameScopes[l.id]).reverse(), ...seasons]) {
        const scope = fameScopes[league.id] || "dinamarca";
        const world = scope === "mundial";
        const closed = league.status === "completed";
        const tableAwards = world ? [] : evaluateTableFames(league);
        if (scope === "escocia") {
            for (const result of tableAwards) {
                add(league, scope, result.coachId, result.key, result.evidence, league.tabela[0].j);
            }
            continue;
        }
        const history = league.evolucao?.history || (closed && league.evolucao
            ? buildStandingsHistory(league.fixtures, league.evolucao.equipas, league.evolucao) : []);
        for (const team of league.tabela) {
            const coach = coachProfiles.find(item => item.nome === team.jogador);
            if (!coach) continue;
            const matches = fameMatches(league, team, world ? league.fixtures : league.fixtures.filter(league.golos.isLeagueMatch));
            if (!matches.length) continue;
            const metrics = world ? worldFameMetrics(team, matches, closed)
                : leagueFameMetrics(team, league.tabela, matches, scope === "dinamarca" ? 32 : 36, closed);
            for (const [key,value] of Object.entries(metrics)) {
                const proof = typeof value === "number" ? String(value).replace(".", ",") : value;
                add(league, world ? scope : "croacia", coach.id, key, proof, matches.length);
            }
            if (world) continue;
            for (const [key,earned] of Object.entries(singleGameFames(matches))) {
                if (earned) add(league, "mundial", coach.id, key, team.equipa, matches.length);
            }
            const row = { team, league, matches, closed, history };
            const forecast = leagueExpectationAwards(row);
            for (const [key,proof] of Object.entries(forecast)) {
                add(league, "universal", coach.id, key, proof, matches.length);
            }
            for (const result of tableAwards.filter(a => a.coachId === coach.id)) {
                if (result.key === "o-golpe-de-estado" && forecast.invertida) continue;
                if (result.key === "contra-as-previsoes" && (forecast.invertida || forecast.intruso || forecast.jornalista ||
                    (team.pos === 1 && team.prevista > league.tabela.length / 2))) continue;
                if (result.key === "queda-livre" && (forecast.dinheiro || forecast.plantel || forecast.projeto) &&
                    !coachFameCatalog.some(r => r.id === scope + "-queda-livre" && Object.hasOwn(r.earned, coach.id))) continue;
                add(league, "croacia", coach.id, result.key, result.evidence, matches.length);
            }
            careers.get(coach.id).push(row);
            const feats = seasonFeats(row);
            for (const key of Object.keys(feats)) {
                if (feats[key]) add(league, "universal", coach.id, key, team.equipa, matches.length);
            }
            if (scope === "croacia") {
                const beat = name => matches.some(m => m.diff > 0 && m.opponent.equipa === name);
                if (matches.some(m => !m.isHome && !m.ga && m.opponent.equipa === "Hajduk Split")) {
                    add(league, "hnl", coach.id, "palacio", team.equipa, matches.length);
                }
                if (beat("Hajduk Split") && beat("HNK Rijeka")) add(league, "hnl", coach.id, "adriatico", team.equipa, matches.length);
            }
        }
    }
    for (const coach of coachProfiles) {
        for (const result of careerFames(careers.get(coach.id))) {
            add(result.league, "carreira", coach.id, result.key, result.evidence, result.league.tabela[0].j);
        }
        for (const result of danishFameProgress(seasons, coach).awards) {
            add(result.league, "dinamarca", coach.id, result.key, result.evidence, result.league.tabela[0].j);
        }
    }
    // Never lose a reviewed unlock if a later evaluator cannot reproduce it.
    for (const rule of coachFameCatalog) {
        const scope = rule.id.split("-")[0];
        const league = leagues.find(l => fameScopes[l.id] === scope);
        if (!league || league.status !== "completed") continue;
        for (const [coachId, evidence] of Object.entries(rule.earned)) {
            if (awards.some(a => a.competition === league.id && a.ruleId === rule.id && a.coachId === coachId)) continue;
            add(league, scope, coachId, rule.id.slice(scope.length + 1), evidence, 0);
        }
    }
    return awards;
}

const calculatedFames = calculateFameAwards();
// Only reviewed discoveries may be copied from the offline evaluator.
const approvedDiscoveries = [];
const publicFameRules = fameRules.map(rule => {
    if (rule.id.startsWith("secretas-")) return { ...rule, earned: { ...rule.earned } };
    const earned = {};
    for (const award of calculatedFames.filter(a => a.ruleId === rule.id)) {
        const label = award.evidence + (award.provisional ? " · Provisória" : "");
        earned[award.coachId] = [earned[award.coachId], label].filter(Boolean).join(" / ");
    }
    return { ...rule, earned };
});
for (const discovery of approvedDiscoveries) {
    if (!discovery.ruleId.startsWith("secretas-") || !coachProfiles.some(c => c.id === discovery.coachId)) continue;
    let rule = publicFameRules.find(item => item.id === discovery.ruleId);
    if (!rule) {
        rule = { id: discovery.ruleId, name: discovery.name, description: discovery.description,
            level: discovery.level, earned: {} };
        publicFameRules.push(rule);
    }
    rule.earned[discovery.coachId] = discovery.evidence;
}

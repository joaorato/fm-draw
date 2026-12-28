// Fixtures use numeric rounds 1–32. Cup and European play-off matches have distinct competition names.
const denmarkRules = { desempate: ["dg", "gm", "h2hPts", "h2hDg", "h2hGm", "h2hAwayGoals", "equipa"] };
const denmarkZones = { 1: "championship", 11: "relegated", 12: "relegated" };

function isDenmarkLeagueMatch(fixture) {
    return fixture.competition === "Superliga";
}

function buildDenmarkStandings(fixtures, names, regularOrder = [], finalOrder = []) {
    const played = [];
    const pairings = new Set();
    const roundTeams = new Set();
    let regularGames = 0;
    for (const match of fixtures.filter(isDenmarkLeagueMatch)) {
        const { home, away, round } = match;
        const second = round > 22;
        if (!Number.isInteger(round) || round < 1 || round > 32 || home === away ||
            !names.includes(home) || !names.includes(away)) throw new Error("Invalid Superliga fixture: " + match.fixtureKey);
        if (!getFixtureOutcome(match, home)) continue;
        const pair = JSON.stringify([second, home, away]);
        if (pairings.has(pair) || roundTeams.has(round + home) || roundTeams.has(round + away)) {
            throw new Error("Duplicate Superliga fixture: " + match.fixtureKey);
        }
        pairings.add(pair);
        roundTeams.add(round + home);
        roundTeams.add(round + away);
        if (!second) regularGames++;
        else if (regularGames !== 132) throw new Error("Complete the regular season before entering second-phase results");
        played.push(match);
    }

    const history = buildStandingsHistory(played, names, { regras: denmarkRules });
    const regular = history.filter(frame => frame.round <= 22).at(-1);
    const complete = played.length === 192;
    const split = regularGames === 132;
    if (split) {
        // A confirmed FM order can settle a tie that the published results cannot resolve.
        if (regularOrder.length) regular.rows = applyStandingsSnapshot(regular.rows, regularOrder, "Superliga J22");
        const top = new Set(regular.rows.slice(0, 6).map(row => row.equipa));
        for (const match of fixtures.filter(isDenmarkLeagueMatch)) {
            if (match.round > 22 && top.has(match.home) !== top.has(match.away)) {
                throw new Error("Superliga fixture crosses the split: " + match.fixtureKey);
            }
        }
        for (const frame of history.filter(item => item.round > 22)) {
            // Keep all results for totals, but only compare tied teams from the same group.
            const count = frame.rows.reduce((sum, row) => sum + row.j, 0) / 2;
            const prefix = played.slice(0, count);
            frame.rows = [true, false].flatMap(group => sortStandings(
                frame.rows.filter(row => top.has(row.equipa) === group), prefix, denmarkRules
            ));
            frame.rows.forEach((row, i) => { row.pos = i + 1; });
        }
        if (complete && finalOrder.length) {
            const last = history.at(-1);
            last.rows = applyStandingsSnapshot(last.rows, finalOrder, "Superliga J32");
            if (last.rows.some(row => top.has(row.equipa) !== (row.pos <= 6))) throw new Error("Invalid final Superliga groups");
        }
    }
    const rows = history.at(-1)?.rows || buildStandingsFromFixtures([], names).map((row, i) => ({ ...row, pos: i + 1 }));
    return { rows, history, split, complete, regularRows: regular?.rows || rows, played };
}

function buildDenmarkSeason(config) {
    const { seasonNumber, clubs, assignments, predictions, reports } = config;
    const names = clubs.map(club => club.nome);
    const published = config.published && [8, 9].includes(denmark.results.length)
        && (seasonNumber === 1 ? assignments.length === denmark.results.length : assignments.length > 0);
    if (names.length !== 12 || new Set(names).size !== 12) throw new Error("Expected 12 different Superliga clubs");
    const coaches = new Map();
    for (const { club, coachId } of assignments) {
        const coach = coachProfiles.find(item => item.id === coachId);
        if (seasonNumber === 1 && !clubs.some(team => team.nome === club && team.eligible)) {
            throw new Error("Club excluded from the Danish draw: " + club);
        }
        if (!coach || !names.includes(club) || coaches.has(club) || [...coaches.values()].includes(coach.nome)) {
            throw new Error("Invalid Danish assignment: " + club);
        }
        coaches.set(club, coach.nome);
    }
    const fixtures = config.fixtures.map(match => isDenmarkLeagueMatch(match) ? {
        ...match, roundLabel: "Jornada " + match.round + (match.round <= 22 ? " · Fase regular" : " · Segunda fase")
    } : { ...match });
    const keys = new Set(fixtures.map(match => match.fixtureKey));
    if (keys.size !== fixtures.length || keys.has(undefined)) throw new Error("Missing or repeated Danish fixture key");
    if (reports.some(report => !keys.has(report.fixtureKey)) || new Set(reports.map(report => report.fixtureKey)).size !== reports.length) {
        throw new Error("Unmatched or repeated Danish match report");
    }
    linkReportsToFixtures(fixtures, reports);
    const state = buildDenmarkStandings(fixtures, names, config.regularOrder, config.finalOrder);
    const { history, split, complete, played } = state;
    if (split) {
        const top = new Set(state.regularRows.slice(0, 6).map(row => row.equipa));
        for (const match of fixtures.filter(isDenmarkLeagueMatch)) {
            if (match.round > 22) match.groupLabel = top.has(match.home) ? "Grupo do campeão" : "Grupo de manutenção";
        }
    }
    const logos = new Map(clubs.map(club => [club.nome, club.img]));
    const tabela = state.rows.map(row => {
        const club = clubs.find(item => item.nome === row.equipa);
        const details = played.filter(f => f.home === row.equipa || f.away === row.equipa).map(f => ({
            result: getFixtureOutcome(f, row.equipa).result, date: f.date, competition: f.competition,
            home: f.home, away: f.away, homeLogo: logos.get(f.home), awayLogo: logos.get(f.away),
            score: getFixtureScoreLabel(f), reportId: f.report?.id || null
        }));
        const formDetails = details.slice(-5);
        return {
            ...row, logo: club.img, cor: club.cor, jogador: coaches.get(row.equipa) || null,
            prevista: predictions[row.equipa] ?? null, inf: getStandingsMovement(history, row.equipa),
            zone: played.length ? denmarkZones[row.pos] || "" : "",
            formDetails, form: formDetails.map(detail => detail.result),
            resultGroups: Object.fromEntries(["V", "E", "D"].map(key => [key, details.filter(detail => detail.result === key)]))
        };
    });
    const forecasts = tabela.map(row => row.prevista).filter(value => value !== null);
    if (forecasts.some(n => !Number.isInteger(n) || n < 1 || n > 12) || new Set(forecasts).size !== forecasts.length) {
        throw new Error("Invalid Superliga preseason positions");
    }
    const scoringReady = played.length > 0 && tabela.every(row => !row.jogador || row.prevista !== null);
    const scores = scoringReady ? calcTableScores(tabela) : [];
    tabela.forEach(row => { row.emgPontos = scores.find(score => score.equipa === row.equipa)?.pontos ?? null; });
    const matchFilter = { isLeagueMatch: isDenmarkLeagueMatch };
    const year = 2025 + seasonNumber;
    return {
        id: "dinamarca-" + seasonNumber, countryId: denmark.countryId, editionId: denmark.editionId,
        seasonNumber, published, scoringReady, nome: denmark.nome + " · " + seasonNumber + ".ª época",
        epoca: year + "/" + String(year + 1).slice(-2), logo: denmark.logo, logoAlt: "Superliga", cupLogo: denmark.cupLogo,
        status: complete ? "completed" : "live",
        statusLabel: complete ? "Concluída" : split ? "Segunda fase" : played.length ? "Fase regular" : "Por iniciar",
        descricao: "22 jornadas de fase regular. Os seis primeiros disputam o título e os restantes a manutenção. Cada grupo joga mais dez jornadas, mantendo os pontos e os golos.",
        formula: "(prevista - final) × 3", scores, tabela, fixtures, fixtureGroupBy: "round",
        fixtureMonths: [...new Set(fixtures.map(f => f.month))],
        split, regularRows: state.regularRows,
        evolucao: history.length ? { ...matchFilter, equipas: names, zonas: denmarkZones, regras: denmarkRules, history } : null,
        golos: matchFilter, equipaJornada: matchFilter, conquistas: matchFilter,
        tacas: config.tacas, transfers: config.transfers, extraTeamLogos: config.extraTeamLogos,
        ficheiros: { fixtures: "denmark/season-" + seasonNumber + "-fixtures.js", relatorios: "denmark/season-" + seasonNumber + "-reports.js" }
    };
}

// Confirm promoted clubs and assignments before publishing each subsequent season.
const denmarkSeasonConfigs = [
    { seasonNumber: 1, published: true, assignments: denmark.results, fixtures: denmarkSeason1Fixtures, reports: denmarkSeason1Reports },
    { seasonNumber: 2, published: false, assignments: [], fixtures: denmarkSeason2Fixtures, reports: denmarkSeason2Reports },
    { seasonNumber: 3, published: false, assignments: [], fixtures: denmarkSeason3Fixtures, reports: denmarkSeason3Reports }
].map(config => ({
    clubs: denmark.clubs.map(club => ({ ...club })), predictions: {}, regularOrder: [], finalOrder: [],
    tacas: [], transfers: [], extraTeamLogos: {}, ...config
}));

function buildDenmarkSeasons(configs) {
    const seasons = configs.map(buildDenmarkSeason);
    seasons.forEach((season, index) => {
        const previous = seasons[index - 1];
        if (previous && (!previous.published || previous.status !== "completed")) season.published = false;
    });
    return seasons;
}

const denmarkSeasons = buildDenmarkSeasons(denmarkSeasonConfigs);

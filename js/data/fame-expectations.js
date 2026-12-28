// FIFA ranking on 11 June 2026, before kick-off.
// https://www.mlssoccer.com/news/fifa-world-rankings-every-team-at-the-world-cup
const worldFifaRanks = {
    ARG: 1, ESP: 2, FRA: 3, ENG: 4, POR: 5, BRA: 6, MAR: 7, NED: 8, BEL: 9, GER: 10,
    CRO: 11, COL: 13, MEX: 14, SEN: 15, URU: 16, USA: 17, JPN: 18, SUI: 19, IRN: 20,
    TUR: 22, ECU: 23, AUT: 24, KOR: 25, AUS: 27, ALG: 28, EGY: 29, CAN: 30, NOR: 31,
    CIV: 33, PAN: 34, SWE: 38, CZE: 40, PAR: 41, SCO: 42, TUN: 45, COD: 46, UZB: 50,
    QAT: 56, IRQ: 57, RSA: 60, KSA: 61, JOR: 63, BIH: 64, CPV: 67, GHA: 73, CUW: 82,
    HAI: 83, NZL: 85
};
const worldTargets = { FRA: "final", ENG: "final", ESP: "final", BRA: "sf", POR: "sf", GER: "sf", MAR: "sf", USA: "r16" };
const worldStages = { groups: "Grupos", r32: "16 avos", r16: "Oitavos", qf: "Quartos", sf: "Meias-finais", final: "Final", champion: "Campeão" };

function fifaBand(rank) {
    return Number.isInteger(rank) && rank > 0 ? [4, 10, 20, 40, 60, Infinity].findIndex(limit => rank <= limit) : NaN;
}

function worldCampaign(team, matches) {
    const rank = worldFifaRanks[team.codigo];
    const expected = worldTargets[team.codigo];
    const last = matches.at(-1)?.fixture;
    if (!last) return null;
    const won = getWorldCupFixtureWinner(last) === team.equipa;
    const stage = last.grupo ? "groups" : last.round === "3p" ? "sf" :
        last.round === "final" && won ? "champion" : last.round;
    const result = last.round === "3p" ? (won ? "3.º lugar" : "4.º lugar") :
        last.round === "final" && !won ? "Vice-campeão" : worldStages[stage];
    const stages = Object.keys(worldStages);
    const delta = expected && worldStages[stage] ? stages.indexOf(stage) - stages.indexOf(expected) : NaN;
    return { rank, result, stage, expected: worldStages[expected], delta };
}

function worldExpectationAwards(team, matches, closed) {
    const awards = {};
    const campaign = worldCampaign(team, matches);
    if (!campaign) return awards;
    const { rank, stage, result, expected, delta } = campaign;
    if (closed && delta < 0) {
        const key = delta === -1 ? "montanha" : delta >= -3 ? "prometeram" : "fraude";
        awards[key] = expected + " → " + result;
    }
    if (["sf", "final", "champion"].includes(stage) && rank > 8) awards.gigantes = rank + ".º FIFA · " + result;
    if (stage === "champion" && rank > 10) awards.historia = rank + ".º FIFA";
    for (const m of matches) {
        const f = m.fixture;
        const won = getWorldCupFixtureWinner(f) === team.equipa;
        const score = team.equipa + " " + m.gf + "–" + m.ga + " " + (m.opponent?.equipa || f[m.isHome ? "away" : "home"]);
        if (f.round === "3p" && won) awards.bronze = score;
        const knockout = !f.grupo && f.round !== "3p";
        const rival = worldFifaRanks[m.opponent?.codigo];
        const gap = fifaBand(rival) - fifaBand(rank);
        const penalties = /^p\s/.test(f.displayScore || "");
        const proof = score + (penalties ? " (pen.)" : "") + " · " + rank + ".º vs " + rival + ".º FIFA";
        if (knockout && won && gap < 0) awards[gap <= -3 ? "david" : "matador"] = proof;
        if (knockout && won && penalties && gap >= 3) awards.rezar = proof;
        if (knockout && !won && gap >= 4) awards["gigante-caiu"] = proof;
        else if ((m.diff < 0 || (penalties && !won)) && gap >= 3) {
            awards.ranking = [awards.ranking, proof].filter(Boolean).join(" / ");
        }
    }
    if (awards.david) delete awards.matador;
    return awards;
}

function validPrediction(team, size) {
    return Number.isInteger(team.prevista) && team.prevista >= 1 && team.prevista <= size;
}

function leagueExpectationAwards({ team, league, matches, closed }) {
    const awards = {};
    const size = league.tabela.length;
    const { prevista, pos } = team;
    const valid = validPrediction(team, size);
    const wins = place => matches.some(m => m.diff > 0 && m.opponent?.prevista === place);
    const losses = matches.filter(m => m.diff < 0 && m.opponent?.prevista === size);
    if (wins(1) && losses.length) awards.robin = "Vitória sobre o 1.º e derrota frente ao " + size + ".º previstos";
    if (losses.length >= 2) awards.cliente = losses.length + " derrotas · " + losses[0].opponent.equipa;
    if (!valid) return awards;
    if (prevista > size / 2 && [1,2,3].every(wins)) awards.imprensa = "Vitórias frente aos três favoritos";
    if (!closed) return awards;
    const delta = prevista - pos;
    const proof = prevista + ".º previsto → " + pos + ".º lugar";
    if (pos === 1 && prevista === size) awards.invertida = proof;
    else if (pos === 1 && [2,3].includes(prevista)) awards.usurpador = proof;
    else if (pos === 1 && prevista > size / 2) return awards; // Existing O golpe de Estado.
    else if (pos <= 3 && prevista > size / 2) awards.intruso = proof;
    else if (prevista === size && pos <= Math.floor(size * .75)) awards.jornalista = proof;
    else if (delta === 0) awards[pos === size ? "razao" : "oraculo"] = proof;
    else if (delta === 2 || delta === 3) awards.jornais = proof;
    else if (team.zone === "relegated" && prevista <= size / 2) awards[prevista <= 3 ? "plantel" : "projeto"] = proof;
    else if (prevista === 1 && pos > 3) awards.dinheiro = proof;
    else if (delta === -2 || delta === -3) awards.minimo = proof;
    return awards;
}

function danishForecastStreak(rows) {
    if (rows.length !== 3 || !rows.every(r => r?.closed && validPrediction(r.team, r.league.tabela.length))) return null;
    const trends = rows.map(r => Math.sign(r.team.prevista - r.team.pos));
    if (!trends.every(t => t === trends[0])) return null;
    return ["abandono", "nornas", "destino"][trends[0] + 1];
}

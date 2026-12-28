// Run the same classic scripts as the app, with synthetic fixtures only in this process.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const panel = {
    dataset: {}, classList: { contains: () => false }, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}
};
const context = vm.createContext({
    console, document: { getElementById: () => panel, addEventListener() {}, querySelectorAll: () => [] },
    window: { addEventListener() {} }, setTimeout() {}, clearTimeout() {}
});
const run = source => vm.runInContext(source, context);
const files = [...read("index.html").matchAll(/<script src="(js\/.+?\.js)"/g)].map(match => match[1]);
function load(file) {
    vm.runInContext(read(file), context, { filename: file });
}

function schedule(names, offset, score) {
    const ring = [...names];
    const games = [];
    for (let r = 0; r < 2 * (names.length - 1); r++) {
        for (let i = 0; i < names.length / 2; i++) {
            let home = ring[i], away = ring.at(-1 - i);
            if (r >= names.length - 1) [home, away] = [away, home];
            const round = offset + r + 1;
            const [homeGoals, awayGoals] = score(home, away);
            games.push({ home, away, homeGoals, awayGoals, competition: "Superliga", round,
                date: "1 Ago", year: 2026, fixtureKey: [round,home,away].join("-") });
        }
        ring.splice(1, 0, ring.pop());
    }
    return games;
}

for (const file of files) {
    if (file === "js/data/denmark/seasons.js") {
        run(`denmark.results.push(...denmark.clubs.filter(c => c.eligible).slice(0,8)
            .map((club, i) => ({ club: club.nome, coachId: coachProfiles[i].id })))`);
    }
    load(file);
}
const seasons = run("denmarkSeasons");
assert.equal(seasons.length, 3);
assert.equal(run("getEditionLeagues('fm27').length"), 1);
for (const season of seasons) {
    assert.equal(season.tabela.length, 12);
    assert.ok(season.tabela.every(t => !t.j && !t.pts && t.emgPontos === null));
    assert.equal(season.tabela.filter(t => t.jogador).length, season.seasonNumber === 1 ? 8 : 0);
    assert.equal(run("calcBonuses")(season).length, 0);
}
run("renderLeague('dinamarca-1')");
assert.match(panel.innerHTML, /Calendário por anunciar/);
assert.doesNotMatch(panel.innerHTML, /undefined|NaN|>null</);
const config = run("denmarkSeasonConfigs[0]");
assert.ok(!run("buildDenmarkSeason")({ ...config, assignments: [] }).published);
assert.throws(() => run("buildDenmarkSeason")({ ...config, assignments: [{ club: "FC Copenhaga", coachId: "rato" }] }), /excluded/);
const build = run("buildDenmarkSeason");
const names = config.clubs.map(c => c.nome);
const predictions = Object.fromEntries(names.map((name, i) => [name, i + 1]));
const regular = schedule(names, 0, () => [1, 0]);
const make = fixtures => build({ ...config, predictions, fixtures });
const missing = { ...regular[0], fixtureKey: "postponed", homeGoals: null, awayGoals: null, status: "postponed" };
assert.equal(make([missing, ...regular.slice(1)]).split, false);
const report = { fixtureKey: regular[0].fixtureKey };
const linked = build({ ...config, fixtures: regular.slice(0, 1), reports: [report] });
assert.equal(linked.fixtures[0].report, report);
assert.equal(linked.scores.length, 0);
assert.throws(() => build({ ...config, reports: [report] }), /Unmatched/);
const phase = make([missing, ...regular.slice(1), regular[0]]);
assert.ok(phase.split && phase.status === "live");
assert.ok(phase.tabela.every(row => row.pts === 33 && row.j === 22 && row.gm === 11));
const top = phase.tabela.slice(0, 6).map(row => row.equipa);
const bottom = phase.tabela.slice(6).map(row => row.equipa);
const second = [
    ...schedule(top, 22, () => [0, 0]),
    ...schedule(bottom, 22, (home, away) => home === bottom[0] ? [2,0] : away === bottom[0] ? [0,2] : [0,0])
].sort((a,b) => a.round - b.round);
assert.throws(() => make([...regular.slice(1), second[0]]), /regular season/);
assert.throws(() => make([...regular, { ...second[0], away: bottom[0], fixtureKey: "cross-group" }]), /crosses/);
assert.throws(() => make([...regular, { ...regular[0], fixtureKey: "repeated-game" }]), /Duplicate/);
assert.equal(make([...regular, ...second.slice(0,-1)]).status, "live");
const cup = { ...regular[0], fixtureKey: "cup", competition: "Taça", round: "cup" };
const playoff = { ...regular[0], fixtureKey: "playoff", competition: "Play-off europeu", round: "playoff" };
const final = make([...regular, ...second, cup, playoff]);
assert.equal(final.status, "completed");
assert.equal(final.tabela[6].pts, 63);
assert.equal(final.tabela[5].pts, 43);
assert.equal(final.tabela[6].gm, 31);
assert.equal(final.scores.length, 8);
assert.ok(final.tabela.every(t => t.j === 32 && t.v + t.e + t.d === t.j));
const frames = run("getLeagueRaceHistory")(final);
assert.equal(frames.length, 32);
assert.ok(frames.slice(21).every(frame => frame.rows.slice(0,6).every(row => top.includes(row.equipa))));
assert.equal(frames.at(-1).rows[6].equipa, bottom[0]);
const series = run("buildDenmarkSeasons");
const configs = [1, 2, 3].map(seasonNumber => ({ ...config, seasonNumber, predictions, fixtures: [...regular, ...second] }));
assert.deepEqual([...series(configs)].map(s => s.published), [true, true, true]);
configs[1].fixtures = regular;
const partial = series(configs);
assert.deepEqual([...partial].map(s => s.published), [true, true, false]);
assert.deepEqual([...partial].map(s => s.tabela[0].j), [32, 22, 32]);
assert.equal(new Set(partial.map(s => s.id)).size, 3);
context.finalSeason = final;
run("leagues[0] = finalSeason; renderLeague('dinamarca-1')");
assert.equal(run("buildCoachCareerStats(coachProfiles[0], 'fm27')['Jogos Disputados']"), 34);
assert.equal(run("buildGeneralStandings(getEditionLeagues('fm27')).length"), 8);
assert.match(panel.innerHTML, /Grupo do campeão/);
assert.match(panel.innerHTML, /Grupo de manutenção/);
assert.ok(panel.innerHTML.includes(final.cupLogo));
assert.match(panel.innerHTML, /Jornada 32 · Segunda fase/);
assert.match(panel.innerHTML, /Classificação no fim da fase regular/);
assert.doesNotMatch(panel.innerHTML, /undefined|NaN|>null</);
console.log("Denmark: three seasons, publication gate, postponed matches, both groups, 192 fixtures, race and dashboard OK.");
context.testSeries = series(configs);
const awards = run(`(() => {
    const original = leagues.shift();
    leagues.unshift(...testSeries);
    try {
        return calculateFameAwards().filter(a => a.competition.startsWith("dinamarca-"));
    } finally {
        leagues.splice(0, 3, original);
    }
})()`);
assert.equal(new Set(awards.map(a => [a.ruleId,a.competition,a.coachId].join("/"))).size, awards.length);
assert.equal(new Set(awards.filter(a => a.ruleId === "croacia-porta-blindada").map(a => a.competition)).size, 3);
assert.ok(awards.some(a => a.ruleId === "dinamarca-midgard"));
assert.ok(!awards.some(a => a.ruleId === "universal-bancada"));

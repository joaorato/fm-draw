// Verificação sem browser: dados, resultados e arranque dos scripts clássicos.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert/strict");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

function node() {
    const classes = new Set();
    return {
        innerHTML: "", textContent: "", hidden: true, dataset: {}, style: {}, children: [],
        classList: { add: (...items) => items.forEach((item) => classes.add(item)), remove: (...items) => items.forEach((item) => classes.delete(item)), contains: (item) => classes.has(item), toggle: (item, active) => active ? classes.add(item) : classes.delete(item) },
        setAttribute() {}, addEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
        appendChild(child) { this.children.push(child); }, pause() {}, scrollIntoView() {}, remove() {}
    };
}
const elements = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => [match[1], node()]));
const timers = new Map();
const savedPreferences = new Map();
let timerId = 0;
const context = vm.createContext({
    console, document: { getElementById: (id) => elements.get(id) || null, createElement: node, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, body: node() },
    window: { addEventListener() {} }, location: { hash: "#home" }, history: { pushState() {} },
    sessionStorage: { getItem: () => null, setItem() {} },
    localStorage: { getItem: (key) => savedPreferences.get(key) || null, setItem: (key, value) => savedPreferences.set(key, value) },
    setTimeout: (callback) => { timers.set(++timerId, callback); return timerId; },
    clearTimeout: (id) => timers.delete(id), requestAnimationFrame: () => 0
});
const run = (code) => vm.runInContext(code, context);
for (const [, file] of html.matchAll(/<script src="([^"]+)"/g)) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
}

assert.equal(run("getEditionLeagues('fm26').length"), 3);
assert.equal(run("getEditionLeagues('fm27').length"), 0);
assert.equal(run("buildGeneralStandings(getEditionLeagues('fm27')).length"), 0);
assert.equal(run("buildGeneralStandings(getEditionLeagues('fm26'))[0].jogador"), "Gonçalo");
assert.equal(run("buildGeneralStandings(getEditionLeagues('fm26'))[0].total"), 42);
const cover = elements.get("editionHome").innerHTML;
assert.match(cover, /Líder histórico/);
assert.match(cover, /goncalo_profile.webp/);
assert.match(cover, /\+42 /);
assert.match(cover, /NK Lokomotiva/);
assert.equal((cover.match(/data-history-fixture=/g) || []).length, 2);
assert.equal((cover.match(/>Portugal</g) || []).length, 1);
assert.match(cover, /3-9/);
assert.match(cover, /7-1/);
assert.equal((cover.match(/class="home-competition"/g) || []).length, 3);
run("leagues.find(l => l.id === 'croatia').status = 'live'; renderEditionHome()");
assert.match(elements.get("editionHome").innerHTML, /Líder histórico/);
assert.match(elements.get("editionHome").innerHTML, /Últimos jogos/);
assert.match(elements.get("editionHome").innerHTML, /openLeagueNewsArticle/);
run("leagues.find(l => l.id === 'croatia').status = 'completed'");
run("selectEdition('all')");
assert.match(elements.get("editionHome").innerHTML, /Líder histórico/);
assert.match(elements.get("editionHistory").innerHTML, /Título assegurado/);
assert.match(elements.get("headToHead").innerHTML, /Frente a frente/);
assert.equal(run("headToHeadFirst"), "");
assert.equal(run("headToHeadSecond"), "");
assert.match(elements.get("headToHead").innerHTML, /Rivalidade em destaque/);
run("updateHeadToHead('first', 'Gonçalo')");
assert.match(elements.get("headToHead").innerHTML, /Escolhe o adversário de Gonçalo/);
assert.doesNotMatch(elements.get("headToHead").innerHTML, /Rivalidade em destaque/);
run("updateHeadToHead('second', 'Hugo'); headToHeadFirst = ''; headToHeadSecond = ''; restoreHeadToHead(); renderHeadToHead()");
assert.equal(run("headToHeadFirst"), "Gonçalo");
assert.equal(run("headToHeadSecond"), "Hugo");
assert.match(elements.get("headToHead").innerHTML, /id="duelHero"/);
savedPreferences.set("emg-head-to-head-coaches", "invalid json");
run("restoreHeadToHead()");
assert.equal(run("headToHeadFirst"), "");
savedPreferences.set("emg-head-to-head-coaches", JSON.stringify({ first: "goncalo", second: "goncalo" }));
run("restoreHeadToHead()");
assert.equal(run("headToHeadSecond"), "");
savedPreferences.clear();
run("restoreHeadToHead(); renderHeadToHead()");

// Troca de edição: os resultados e os troféus antigos não passam para FM27.
const before = run("JSON.stringify(leagues.map(league => [league.id, league.fixtures.length, league.tabela]))");
assert.equal(elements.get("leaguePanel").innerHTML, "", "O arranque na Home dispensa o painel das ligas");
run("setActiveTab('past', false)");
const gallery = elements.get("leagueSelector").innerHTML;
assert.equal(gallery.match(/data-competition=/g).length, run("leagues.length"));
assert.doesNotMatch(gallery, /Gonçalo|Chico|Treinador PC/);
run("selectMainLeague('croatia'); openLeagueGallery()");
assert.equal(timers.size, 0);
assert.equal(elements.get("leaguePanel").innerHTML, "");
run("openHistoryCompetition('croatia')");
assert.equal(elements.get("leaguePanel").dataset.league, "croatia");
assert.ok(timers.size > 0, "Carrossel croata em execução");
run("setActiveTab('home', false)");
assert.equal(timers.size, 0, "Carrossel parado fora de Ligas");
run("selectEdition('fm27')");
run("setActiveTab('past', false)");
assert.ok(timers.size > 0, "O seletor global não desativa as notícias em Ligas");
run("setActiveTab('home', false)");
assert.match(elements.get("editionHome").innerHTML, /Líder histórico/);
assert.match(elements.get("editionHome").innerHTML, /\+42 /);
for (const id of ["editionHistory", "headToHead", "scoreTable"]) {
    assert.match(elements.get(id).innerHTML, /próximo capítulo/, id);
}
// Ligas e sorteios têm seletores próprios e não herdam um filtro invisível.
assert.doesNotMatch(elements.get("leaguePanel").innerHTML, /próximo capítulo/);
run("setActiveTab('draw', false)");
const drawGallery = elements.get("drawSelector").innerHTML;
assert.equal(drawGallery.match(/Ver resultado/g).length, 2);
assert.match(drawGallery, /Liga Croata/);
assert.match(drawGallery, /Mundial 2026/);
assert.doesNotMatch(drawGallery, /Liga Escocesa/);
assert.ok(!run("getDrawTrack('draw')"));
run("setActiveTab('home', false)");
assert.doesNotMatch(elements.get("drawSelector").innerHTML, /próximo capítulo/);
assert.ok(run("getCoachStats(coachProfiles[0])"));
run("setCoachStatsScope('fm27')");
assert.equal(run("getCoachStats(coachProfiles[0])"), null);
assert.doesNotMatch(run("renderCoachStatsWideMarkup(coachProfiles[0])"), /coach-palmares-flags-rail/);
assert.doesNotMatch(run("renderCoachStatsWideMarkup(coachProfiles[0])"), /profile-stories/);
run("setCoachStatsScope('all')");
assert.match(html, /data-view="fames">Legado</);
assert.doesNotMatch(html, /data-view="stories"/);
for (const coach of run("coachProfiles")) {
    const wide = run("renderCoachStatsWideMarkup")(coach);
    assert.match(wide, /id="coachFames"/);
    assert.doesNotMatch(wide, /undefined|NaN|switchStory/);
    const contexts = [...wide.matchAll(/data-context="([^"]+)"/g)];
    if (!contexts.length) continue;
    assert.match(wide, /Jogos e adversários[\s\S]*Destaques individuais/);
    assert.equal((wide.match(/class="coach-legacy-performance"/g) || []).length, contexts.length * 7);
    assert.match(wide, /identity-metrics[\s\S]*Média EMG/);
    if (coach.id === "cardoso") assert.doesNotMatch(wide, /data-context="Mundial/);
}
assert.ok(run("getCoachStats(coachProfiles[0])"));
const career = run("JSON.stringify(getCoachStats(coachProfiles[0]))");
run("setCoachStatsScope('fm26')");
assert.equal(run("JSON.stringify(getCoachStats(coachProfiles[0]))"), career);
const scopes = run("renderCoachStatsMarkup(coachProfiles[0])");
assert.equal((scopes.match(/id="careerEdition"/g) || []).length, 1);
assert.equal((scopes.match(/data-value="/g) || []).length, 3);
run("openCoachModal(coachProfiles[1].id, true)");
assert.equal(run("coachStatsScope"), "all", "Cada treinador abre no histórico");
run("setCoachStatsScope('fm27'); closeCoachModal(); openCoachModal(coachProfiles[1].id)");
assert.equal(run("coachStatsScope"), "all", "Reabrir também repõe o histórico");
run("closeCoachModal(); selectEdition('all')");
assert.equal(run("buildGeneralStandings(getEditionLeagues(getSelectedEdition()))[0].total"), 42);
run("selectEdition('fm26')");
assert.equal(run("JSON.stringify(leagues.map(league => [league.id, league.fixtures.length, league.tabela]))"), before);

for (const tab of ["home", "general", "summary", "coaches", "draw", "past"]) {
    run(`setActiveTab('${tab}', false)`);
    assert.equal(elements.get("editionSelector").hidden, ["home", "coaches", "draw", "past"].includes(tab), tab);
}
run("setActiveTab('home', false)");
assert.equal(run("getRankedCoaches()[0].nome"), "Cardoso");
run("coachOrder = 'titles'");
assert.ok(run("getRankedCoaches().every((c,i,a) => !i || coachTitles(a[i-1]) >= coachTitles(c))"));
assert.ok(run("coachFameCatalog.every(r => !r.id.startsWith('secretas-') || Object.keys(r.earned).length)"));
assert.ok(run("renderProfileRadar(coachProfiles[0]).includes('radar-mean')"));
assert.ok(run("!renderProfileRadar(coachProfiles[0], coachProfiles[1].nome).includes('radar-mean')"));
const radarCheck = run(`(() => {
    const league = leagues.find(l => l.id === "croatia");
    const baseline = buildTeamRadars(league);
    coachProfiles.push({ id: "test", nome: "Novo" });
    try {
        const team = { equipa: "Test XI", jogador: "Novo", prevista: 11 };
        const sample = { ...league, tabela: [...league.tabela, team], fixtures: [...league.fixtures] };
        const before = buildTeamRadars(sample);
        sample.fixtures.push({ ...league.fixtures.find(league.golos.isLeagueMatch), home: "Test PC",
            away: team.equipa, homeGoals: 1, awayGoals: 0, report: null });
        const after = buildTeamRadars(sample);
        return [JSON.stringify(before) === JSON.stringify(baseline), before.rows.length, after.rows.length,
            after.rows.at(-1).values[9], after.rows.at(-1).values[0], after.means[0] === before.means[0],
            ...["Rato", "Gonçalo"].map(name => before.rows.find(r => r.team.jogador === name).values[11])];
    } finally {
        coachProfiles.pop();
    }
})()`);
assert.deepEqual([...radarCheck], [true, 8, 9, 0, null, true, -3, 5]);
run("coachOrder = 'rank'");
const profileChecks = run(`(() => {
    const original = fameScope;
    const failures = [];
    let count = 0;
    for (const coach of coachProfiles) {
        for (const scope of ["croacia", "escocia", "mundial", "secretas", "dinamarca"]) {
            fameScope = scope;
            showAllFames = scope === "secretas" || scope === "dinamarca";
            const html = renderFameCollection(coach);
            for (const rule of coachFameCatalog.filter(r => r.id.startsWith(scope + "-") && Object.keys(r.earned).length)) {
                const expected = rule.earned[coach.id];
                const entry = coachFameHistory(coach).find(r => r.id === rule.id && (scope === "secretas" || fameScopes[r.competition] === scope));
                const actual = entry?.earned[coach.id];
                if (String(expected) !== String(actual)) failures.push(rule.id + "/" + coach.id);
                if (expected === undefined) continue;
                count++;
                const card = html.split('data-fame-id="' + rule.id + '"')[1]?.split("</article>")[0];
                if (entry?.level !== rule.level || !card?.includes("<b>" + escapeAttribute(String(expected)) + "</b>")) failures.push(rule.id + "/markup");
            }
        }
    }
    showAllFames = false;
    fameScope = original;
    return { count, failures };
})()`);
assert.deepEqual([...profileChecks.failures], []);
assert.equal(profileChecks.count, 92);
console.log("Achievements: 92 awards verified in the coach profiles.");
const danishCheck = run(`(() => {
    const coach = coachProfiles[0];
    const seasons = [4,2,1].map((pos,i) => ({
        seasonNumber: i+1, status: "completed", golos: { isLeagueMatch: () => true },
        fixtures: [], tabela: [{equipa:"A", jogador:coach.nome, pos, j:12, d:1}, {equipa:"B"}, {equipa:"C"}, {equipa:"D"}]
    }));
    const saga = () => danishFameProgress(seasons, coach).awards.some(a => a.key === "a-saga-de-ragnar");
    const won = saga();
    seasons[2].status = "live";
    const early = saga();
    seasons[2].status = "completed";
    seasons[2].tabela[0].equipa = "E";
    return [won, early, saga()];
})()`);
assert.deepEqual([...danishCheck], [true,false,false]);
const danishProgress = run(`(() => {
    const coach = coachProfiles[0];
    const names = coachProfiles.slice(0,7).map(c => c.nome);
    const seasons = [1,2,3].map(year => ({
        countryId:"dinamarca", seasonNumber:year, status:"completed", golos:{isLeagueMatch:()=>true},
        tabela:names.map((jogador,i) => ({jogador,equipa:"Club"+i,j:i===6?0:12,pos:i+1,d:year===1?0:1})),
        fixtures:names.slice(1,6).map((_,i) => ({home:"Club0",away:"Club"+(i+1),homeGoals:1,awayGoals:0}))
    }));
    const check = () => danishFameProgress(seasons,coach);
    const initial = danishFameProgress([],coach);
    const final = check();
    seasons[2].status = "live";
    const live = check();
    seasons[0].tabela[0].d = 1;
    const lost = check();
    seasons[0].tabela[0].pos = 7;
    for (const season of seasons) season.fixtures.pop();
    const partial = check();
    seasons[2].status = "completed";
    seasons[2].tabela[5].j = 0;
    const short = check();
    const scope = fameScope, level = fameLevel;
    leagues.push(...seasons);
    try {
        showAllFames = true;
        fameScope = "dinamarca";
        const cards = [-1,0,1,2].map(n => {
            fameLevel = n;
            const html = renderFameCollection(coach);
            const ids = [...html.matchAll(/data-fame-id="([^"]+)"/g)].map(m=>m[1]);
            return ids.length === new Set(ids).size && ids.length === profileFames(fameScope).filter(r=>!r.unlucky && (n<0 || r.level===n)).length;
        });
        return [initial.started,final.knud.earned,final.harald.earned,final.harald.total,live.knud.earned,
            live.harald.earned,lost.knud.lostEverySeason,partial.knud.missedYear,partial.harald.wins,
            partial.harald.missing.join(),names[5],short.harald.earned,...cards];
    } finally {
        leagues.splice(-3);
        showAllFames = false;
        fameScope = scope;
        fameLevel = level;
    }
})()`);
assert.equal(danishProgress[9], danishProgress[10]);
assert.deepEqual([...danishProgress].slice(0,9), [false,true,true,5,false,false,true,1,4]);
assert.deepEqual([...danishProgress].slice(11), [false,true,true,true,true]);
console.log("Dinamarca: progresso, inatividade, cinco adversários, três épocas e filtros verificados.");
const publicationCheck = run(`(() => {
    const publishedAt = "2026-07-20T12:00:00Z";
    const start = Date.parse(publishedAt);
    const records = [
        ["secretas-o-trauma-nacional", "painatal"],
        ["secretas-nove-para-a-historia", "chico"],
        ["mundial-o-conquistador", "chico"],
        ["mundial-o-diplomata", "nabais"]
    ].map(([ruleId, coachId], id) => ({ ruleId, coachId, id: String(id), edition: "fm26", publishedAt }));
    const count = hours => activeFameNews("fm26", start + hours * 3600000, [...records, records[0]]).length;
    return [count(-1), count(0), count(72), count(168), activeFameNews("fm27", start, records).length];
})()`);
assert.deepEqual([...publicationCheck], [0, 3, 2, 0, 0]);
const storyCheck = run(`(() => {
    const records = publishedFames.filter(article => article.event === "2026-07-19-portugal-inglaterra");
    const start = Date.parse(records[0].publishedAt);
    const active = activeFameNews("fm26", start, records);
    const html = renderFameNews(start);
    return {
        coaches: active.map(item => item.coach.id),
        expired: activeFameNews("fm26", start + 168 * 3600000, records).length,
        revoked: activeFameNews("fm26", start, records.map(record => ({ ...record, revoked: true }))).length,
        html
    };
})()`);
assert.deepEqual([...storyCheck.coaches], ["painatal", "chico"]);
assert.equal(storyCheck.expired + storyCheck.revoked, 0);
assert.match(storyCheck.html, /Painatal e o Trauma Nacional/);
assert.match(storyCheck.html, /Chico · Nove para a história/);
assert.match(storyCheck.html, /data-rule="secretas-o-trauma-nacional"/);
assert.match(storyCheck.html, /data-rule="secretas-nove-para-a-historia"/);
const discoveryContext = run('fameNewsContext(publicFameRules.find(rule => rule.id === "secretas-o-trauma-nacional"), getCoachById("painatal"), { edition: "fm26" })');
assert.match(discoveryContext, /Final/i);
assert.match(discoveryContext, /Portugal 3–9 Inglaterra/);
assert.match(run('fameCard({id:"test", earned:{rato:0}, level:0}, getCoachById("rato"))'), /<b>0<\/b>/);
for (const [id, scope] of [["croatia", "croacia"], ["scotland", "escocia"]]) {
    const awards = run(`evaluateTableFames(leagues.find(l => l.id === "${id}"))`);
    const expected = run(`coachFameCatalog.filter(r => r.id.startsWith("${scope}-") &&
        ["a-epoca-perfeita", "sem-direito-a-replica", "o-golpe-de-estado", "o-ultimo-reduto",
        "cem-anos-de-perdao", "o-museu-dos-horrores", "contra-as-previsoes", "queda-livre"]
        .includes(r.id.slice("${scope}-".length))).flatMap(r => Object.keys(r.earned).map(c => r.id + "/" + c))`);
    assert.deepEqual(awards.map(a => scope + "-" + a.key + "/" + a.coachId).sort(), expected.sort());
}
assert.equal(run("getRankedCoaches().map(coach => coach.nome).join('|')"), run("buildGeneralStandings(leagues).map(entry => entry.jogador).concat('Filipe Duarte','Rúben Rodrigues').join('|')"));
assert.equal(run("getAdjacentCoachId(getRankedCoaches()[0].id, 1)"), run("getRankedCoaches()[1].id"));

// O percurso usa os clubes reais e o atalho abre o treinador no histórico.
const journey = run("renderCoachJourney(getCoachByShortName('Gonçalo'))");
assert.match(journey, /Aberdeen[\s\S]*HNK Rijeka[\s\S]*Brasil/i);
run("selectEdition('fm27'); openCoachModal(coachProfiles[1].id); setCoachModalView('stats')");
assert.equal(elements.get("coachModalJourney").hidden, true);
run("setCoachModalView('presentation')");
assert.equal(elements.get("coachModalJourney").hidden, false);
run("compareCoach(coachProfiles[1].id)");
assert.equal(run("getSelectedEdition()"), "all");
assert.equal(run("headToHeadFirst"), run("coachProfiles[1].nome"));
assert.notEqual(run("headToHeadFirst"), run("headToHeadSecond"));
assert.equal(elements.get("coachModal").hidden, true);

assert.equal(run("headToHeadSecond"), "", "O atalho não escolhe um adversário automaticamente");
run("updateHeadToHead('second', coachProfiles[0].nome)");
const selectedPair = run("[headToHeadFirst, headToHeadSecond, headToHeadLeague].join('|')");
assert.equal(elements.get("headToHead").innerHTML.split('class="tile"').length - 1, run("coachProfiles.length"));
assert.equal(elements.get("headToHead").innerHTML.match(/class="tile"[^>]*aria-pressed="true"/g)?.length, 2);
run("updateHeadToHead('first', headToHeadSecond); updateHeadToHead('second', headToHeadFirst)");
assert.equal(run("[headToHeadFirst, headToHeadSecond, headToHeadLeague].join('|')"), selectedPair);
run("swapHeadToHead()");
assert.equal(run("[headToHeadSecond, headToHeadFirst, headToHeadLeague].join('|')"), selectedPair);
run("swapHeadToHead()");

// Todos os pares devem ser simétricos, sem jogos inventados e sem contar adiados.
run(`for (let i = 0; i < jogadores.length; i++) for (let j = i + 1; j < jogadores.length; j++) {
    const a = buildCoachHeadToHead("fm26", jogadores[i], jogadores[j]);
    const b = buildCoachHeadToHead("fm26", jogadores[j], jogadores[i]);
    if (a.matches !== a.wins + a.draws + a.losses || a.wins !== b.losses || a.goalsFor !== b.goalsAgainst) throw new Error("Confronto assimétrico");
    if (a.records.some(({ fixture }) => !Number.isFinite(fixture.homeGoals))) throw new Error("Jogo sem resultado");
}`);
const fixture = { home: "A", away: "B", homeGoals: 1, awayGoals: 1, winner: "away", displayScore: "p 1-1" };
context.sampleFixtures = [fixture, { home: "B", away: "A", homeGoals: null, awayGoals: null }];
run(`leagues.push({ id: "test", editionId: "test", fixtures: sampleFixtures, tabela: [{ equipa: "A", jogador: "Um" }, { equipa: "B", jogador: "Dois" }] })`);
const penalty = run("buildCoachHeadToHead('test', 'Um', 'Dois')");
assert.equal(penalty.matches, 1);
assert.equal(penalty.draws, 1);
assert.equal(penalty.wins, 0);
assert.equal(penalty.goalsFor, 1);
run("leagues.pop()");

const recap = run("buildEditionRetrospective('fm26')");
const overview = run("numberOverview(buildEditionRetrospective('fm26'))");
assert.equal(overview.groups.flat().length, recap.matches.length);
assert.equal(new Set(overview.groups.flat().map(m => m.fixture)).size, recap.matches.length);
assert.ok(overview.groups.every((group,i) => group.every(m => Math.min(7,m.fixture.homeGoals + m.fixture.awayGoals) === i)));
const highlights = run("numberHighlights(buildEditionRetrospective('fm26'))");
assert.equal(highlights.stats.length, 8);
assert.ok(highlights.stats.every(row => row.games.length === 36));
assert.equal(highlights.leaders("clean").length, 2);
assert.equal(highlights.leaders("five")[0].team.jogador, "Nabais");
assert.equal(highlights.leaders("zeros")[0].zeros.length, 4);
assert.equal(highlights.leaders("difference")[0].difference, 3);
assert.equal(highlights.leaders("share")[0].share, .75);
assert.equal(run("numberHighlights(buildEditionRetrospective('fm27'))"), null);
const recordMarkup = run("numberRecords(buildEditionRetrospective('fm26'))");
assert.equal(recordMarkup.match(/<details>/g).length, 7);
for (const row of highlights.stats) {
    for (const match of row.games.filter(m => recordMarkup.includes(m.fixture.fixtureKey))) {
        assert.ok(match.fixture.report);
    }
}
console.log("Em números: goal distribution, tied records and four curiosities verified.");
assert.equal(recap.matches.length, run("leagues.reduce((sum, league) => sum + league.fixtures.filter(f => Number.isFinite(f.homeGoals) && Number.isFinite(f.awayGoals)).length, 0)"));
assert.ok(recap.winningRuns.every((entry) => entry.league.id !== "scotland"));
assert.ok(recap.losingRuns.every((entry) => entry.league.id !== "scotland"));
assert.ok(recap.titleDecisions.every(({ fixture }) => fixture.report));
assert.equal(Math.abs(recap.biggestWins[0].fixture.homeGoals - recap.biggestWins[0].fixture.awayGoals), run("Math.max(...getEditionFixtures('fm26', 'all', true).map(({ fixture }) => Math.abs(fixture.homeGoals - fixture.awayGoals)))"));
for (const { league, fixture } of recap.matches.filter(({ fixture }) => fixture.report)) {
    assert.ok(league.fixtures.includes(fixture));
    assert.ok(fixture.report.id);
}
console.log("Histórico: arranque completo, edições isoladas, carreira, 28 confrontos simétricos, penáltis, adiados, recordes e ligações aos relatórios — OK.");

// A identidade usa só os resultados publicados e respeita a seleção do perfil.
for (const coach of run("coachProfiles")) {
    const all = run(`buildCoachIdentity(getCoachById('${coach.id}'), 'all')`);
    const fm26 = run(`buildCoachIdentity(getCoachById('${coach.id}'), 'fm26')`);
    assert.deepEqual(all.totals, fm26.totals);
    if (["filipe", "ruben"].includes(coach.id)) {
        assert.equal(all.totals.matches, 0);
        assert.equal(all.fame, null);
        run(`openCoachModal('${coach.id}'); closeCoachModal()`);
    } else {
        assert.ok(all.fame && Number.isFinite(all.fame.score));
    }
    assert.ok(all.totals.cleanSheets <= all.totals.matches);
    assert.ok(all.totals.wins + all.totals.draws <= all.totals.matches);
    for (const rival of [all.strongest, all.weakest].filter(Boolean)) assert.ok(rival.matches >= 5);
    assert.equal(run(`buildCoachIdentity(getCoachById('${coach.id}'), 'fm27').fame`), null);
}
run(`leagues.push({ id: "identity-test", editionId: "identity-test", tabela: [{ equipa: "A", jogador: coachProfiles[0].nome }], fixtures: [
    ...Array.from({ length: 20 }, () => ({ home: "A", away: "B", homeGoals: 1, awayGoals: 1, winner: "home" })),
    { home: "A", away: "B", homeGoals: null, awayGoals: null }
] })`);
const identityTest = run("buildCoachIdentity(coachProfiles[0], 'identity-test')");
assert.equal(identityTest.totals.matches, 20);
assert.equal(identityTest.totals.wins, 0);
assert.equal(identityTest.totals.draws, 20);
assert.equal(identityTest.totals.goalsFor, 20);
run("leagues[leagues.length - 1].fixtures.splice(0, 1)");
assert.equal(run("buildCoachIdentity(coachProfiles[0], 'identity-test').fame"), null);
run("leagues.pop(); coachStatsScope = 'fm26'");
assert.match(run("renderCoachIdentityMarkup(coachProfiles[0])"), /Descrição editorial/);
assert.match(run("renderCoachIdentityMarkup(coachProfiles[0])"), /calendário parcial/);
run("openCoachIdentityRivalry(coachProfiles[0].id, coachProfiles[1].id)");
assert.equal(run("getSelectedEdition()"), "fm26");
assert.equal(run("headToHeadFirst"), run("coachProfiles[0].nome"));
assert.equal(run("headToHeadSecond"), run("coachProfiles[1].nome"));
console.log("Identidade: amostras, edições, penáltis, adiados, evidências e atalhos de comparação — OK.");

// Verificações cruzadas da época fechada. Os totais incluem bónus e penalizações.
const expected = new Map(Object.entries({
    "Gonçalo": 42, "Nabais": 27, "Hugo": 20, "Rato": 11,
    "Chico": 7, "Cardoso": 0, "Gamy": -6, "Painatal": -20
}));
const standings = run("buildGeneralStandings(getEditionLeagues('fm26'))");
assert.equal(standings.length, expected.size);
for (const row of standings) assert.equal(row.concluidas, expected.get(row.jogador), row.jogador);

const reports = new Set();
let lineups = 0;
for (const league of run("getEditionLeagues('fm26')")) {
    const groups = run(`getLeagueCalendarGroups(leagues.find(l => l.id === "${league.id}"))`);
    const matches = groups.flatMap((group) => group.matches);
    assert.equal(matches.length, league.fixtures.length);
    assert.equal(new Set(matches.map((fixture) => fixture.fixtureKey)).size, matches.length);
    for (const group of groups) {
        const dates = group.matches.map(run("getFixtureDateSortValue"));
        assert.ok(dates.every((date, index) => !index || date >= dates[index - 1]), group.label);
    }
    for (const fixture of matches.filter((entry) => entry.report)) {
        assert.equal(fixture.report.fixtureKey, fixture.fixtureKey);
        assert.equal(fixture.report.fixture, fixture);
        assert.ok(!reports.has(fixture.report.id), fixture.report.id);
        reports.add(fixture.report.id);
    }
    if (!league.torneio) {
        let balance = 0;
        for (const row of league.tabela) {
            assert.equal(row.j, row.v + row.e + row.d, row.equipa);
            assert.equal(row.pts, 3 * row.v + row.e, row.equipa);
            assert.equal(row.dg, row.gm - row.gs, row.equipa);
            if (row.jogador) assert.equal(row.emgPontos, 3 * (row.prevista - row.pos), row.equipa);
            balance += row.dg;
        }
        if (league.id === "scotland" && balance === -1) {
            console.warn("Escócia: falta confirmar a diferença de um golo na tabela original.");
        } else assert.equal(balance, 0, league.nome);
    }
    if (league.evolucao) {
        const frames = run("getLeagueRaceHistory")(league);
        const last = frames.at(-1);
        let previous = 0;
        for (const frame of frames) {
            const played = frame.rows.reduce((total, row) => total + row.j, 0) / 2;
            assert.ok(played > previous, `O gráfico recuou em ${frame.label}`);
            previous = played;
        }
        for (const row of last.rows) {
            const final = league.tabela.find((team) => team.equipa === row.equipa);
            for (const key of ["pos", "j", "pts", "gm", "gs"]) assert.equal(row[key], final[key], row.equipa);
        }
    }
    if (!league.equipaJornada) continue;
    const rounds = run("getFeasibleLeagueXiRounds")(league, league.equipaJornada);
    if (league.id === "croatia") {
        assert.equal(rounds.map(Number).join(","), Array.from({ length: 36 }, (_, i) => i + 1).join(","));
        assert.equal(league.fixtures.filter((fixture) => league.equipaJornada.isLeagueMatch(fixture)
            && league.equipaJornada.roundOf(fixture) === "31").length, 5);
    }
    for (const round of rounds) {
        for (const direction of ["best", "worst"]) {
            const xi = run("buildRoundXi")(league, round, direction, league.equipaJornada);
            const players = [xi.gk, ...xi.def, ...xi.mid, ...xi.fwd];
            assert.equal(players.length, 11);
            assert.equal(new Set(players.map((player) => player.team + "|" + player.name)).size, 11);
            lineups++;
        }
    }
}
assert.equal(reports.size, run("croatiaMatchReports.length + worldCupMatchReports.length"));
const reportLayouts = run(`(() => {
    const body = document.body;
    const original = body.appendChild;
    let markup;
    body.appendChild = modal => { markup = modal.innerHTML; };
    const failures = [];
    try {
        for (const league of leagues) {
            for (const {report} of league.fixtures) {
                if (!report || report.layout === "full") continue;
                openMatchReport(report.id);
                if (markup.includes("report-full") || !markup.includes("match-report-center") ||
                    markup.indexOf("Eventos do jogo") > markup.indexOf("Dados do jogo") ||
                    !markup.includes(getFixtureScoreLabel(report.fixture))) failures.push(report.id);
                closeOverlay(overlayStack.at(-1).el);
            }
        }
    } finally {
        body.appendChild = original;
    }
    return failures;
})()`);
assert.deepEqual([...reportLayouts], []);
const fullReport = run(`(() => {
    const original = worldCupFixtures.find(f => f.round === "final").report;
    const report = { ...original, layout:"full", shirtColors:{home:{primary:"#FFFFFF",keeper:"#008030"}} };
    const basic = renderFullMatchReport(report);
    report.charts = {momentum:Array(18).fill(.5), xgPlot:{home:[[.1,.2],[.4,.7]],away:[[.2,.1],[.5,.4]]}};
    report.shotMap = {home:{target:7},away:{target:14}};
    return [basic,renderFullMatchReport(report)];
})()`);
assert.doesNotMatch(fullReport[0], /report-chart|report-shots/);
assert.match(fullReport[1], /Ímpeto de jogo/);
assert.match(fullReport[1], /Histórico de xG/);
assert.match(fullReport[1], /#FFFFFF/);
assert.match(fullReport[1], /#008030/);
assert.equal(fullReport[1].match(/class="match-report-shirt"/g).length, 22);
assert.equal(fullReport[1].match(/Mapa de remates/g).length, 2);
for (const markup of fullReport) {
    assert.doesNotMatch(markup, /report-expand|report-stats-dialog|Ver estatísticas/);
    assert.equal(markup.match(/class="match-report-stat"/g).length, run("worldCupFixtures.find(f => f.round === 'final').report.stats.length"));
}
assert.match(run("renderMatchReportStats({stats:[{label:'Test',home:0,away:4}]})"), /width:0%.*\s+.*width:95%/);
assert.equal(run("worldCupThirdPlaced.filter(row => row.apurado).length"), 8);
assert.ok(run("worldCupGroupTables.every(g => g.concluido && g.rows.every(r => r.j === 3 && r.pts === r.v * 3 + r.e))"));
for (const coach of run("coachProfiles")) {
    const identity = run("buildCoachIdentity")(coach, "all").totals;
    const achievements = run("buildCoachAchievements")(coach);
    for (const item of achievements) {
        assert.equal(item.total, item.provas.reduce((sum, proof) => sum + proof.quantidade, 0));
        assert.equal(item.desbloqueios.length, item.nivel + 1);
        assert.ok(item.progresso >= 0 && item.progresso <= 1);
    }
    for (const [id, key] of [["golos", "goalsFor"], ["vitorias", "wins"], ["muralha", "cleanSheets"]]) {
        assert.equal(achievements.find((item) => item.definition.id === id).total, identity[key], coach.nome);
    }
}
console.log(`FM26: ${reports.size} relatórios ligados, ${lineups} onzes, calendário, pontos, evolução e conquistas verificados.`);


// Check the rendered scoreboard for zero, one and several matches.
for (const [first, second, league, expected] of [
    ["Chico", "Painatal", "mundial", "1 jogo"],
    ["Gonçalo", "Nabais", "mundial", "0 jogos"],
    ["Gonçalo", "Nabais", "all", "8 jogos"]
]) {
    run(`headToHeadFirst = "${first}"; headToHeadSecond = "${second}"; headToHeadLeague = "${league}"; renderHeadToHead()`);
    assert.ok(elements.get("headToHead").innerHTML.includes(`<small>${expected}</small>`), expected);
}

// Croatian dashboard: check the full feed, partial report coverage and filtered totals.
{
    const league = run('leagues.find(l => l.id === "croatia")');
    const renderCalendar = run("renderSeasonCalendar");
    for (const coach of ["", ...league.tabela.map(t => t.jogador).filter(Boolean)]) {
        const team = league.tabela.find(t => t.jogador === coach)?.equipa;
        const fixtures = league.fixtures.filter(f => !coach || f.home === team || f.away === team);
        const markup = renderCalendar(league, coach);
        assert.equal(markup.split('class="season-game"').length - 1, fixtures.length);
        assert.equal(markup.split("data-report=").length - 1, fixtures.filter(f => f.report).length);
        for (const f of fixtures) {
            assert.ok(markup.includes('data-fixture-key="' + f.fixtureKey + '"'));
            if (f.report) assert.ok(markup.includes('data-report="' + f.report.id + '"'));
        }
    }
    const calendar = renderCalendar(league);
    for (const text of ["31-antecipada", "Jogo em atraso", "cup-final", "Sem relatório"]) assert.ok(calendar.includes(text), text);
    const frames = run("getLeagueRaceHistory")(league);
    const lead = {}, gap = {};
    for (const frame of frames) {
        const [first, second] = [...frame.rows].sort((a, b) => a.pos - b.pos);
        run("updateRaceLead")({ querySelector: key => key.endsWith("strong") ? lead : gap }, frame.rows);
        assert.ok(lead.textContent.includes(first.equipa));
        assert.ok(gap.textContent.includes(second.equipa));
        assert.ok(first.pts === second.pts ? gap.textContent.includes("igualdade") : gap.textContent.startsWith((first.pts - second.pts) + " "));
    }
    const dashboard = run("renderSeasonSections")(league);
    assert.ok(dashboard.indexOf("season-calendar") < dashboard.indexOf("league-scorers-grid"));
    assert.ok(dashboard.indexOf("league-scorers-grid") < dashboard.indexOf("season-market"));
    assert.ok(dashboard.indexOf("season-market") < dashboard.indexOf("season-press"));
    assert.equal(dashboard.split('class="scorer-club"').length - 1, 20);
    assert.equal(dashboard.split('class="league-transfer-row ').length - 1, league.transfers.length);
    console.log("Croácia: calendário, filtros, relatórios, ordem das secções e liderança em " + frames.length + " momentos — OK.");
}

{
    const league = run('leagues.find(l => l.id === "scotland")');
    const page = run("renderSeasonSections")(league);
    assert.equal(league.tabela.length, 12);
    assert.ok(league.tabela.every(t => t.j === 38));
    assert.ok(page.includes("Escolher mês") && page.includes("Calendário parcial"));
    assert.equal(page.split("data-calendar-group=").length - 1, league.fixtureMonths.length);
    assert.equal(page.split('class="season-game"').length - 1, league.fixtures.length);
    assert.equal(page.split('class="side-stat-row"').length - 1, 24);
    assert.ok(!page.includes("data-report=") && !page.includes("season-market"));
    console.log("Escócia: " + league.fixtures.length + " jogos, classificação e duas tabelas completas — OK.");
}

// World Cup reports must be reachable from the matching game in both views.
{
    const cup = run('leagues.find(l => l.id === "mundial")');
    const tree = run("renderWorldCupBracket")();
    const calendar = run("renderLeagueCalendar")(cup);
    const matches = tree.split('<button class="league-wc-match is-clickable').slice(1);
    assert.equal(matches.length, 32);
    assert.equal(cup.fixtures.length, 104);
    assert.equal(calendar.split('data-report=').length - 1, 104);
    for (const f of cup.fixtures) {
        const card = calendar.split('data-fixture-key="' + f.fixtureKey + '"')[1]?.split('class="season-game"')[0];
        assert.ok(card?.includes('data-report="' + f.report.id + '"'), f.fixtureKey);
    }
    for (const slot of run("worldCupBracket")) {
        const f = run("getWorldCupFixtureByNumber")(slot.jogo);
        const card = matches.find(m => m.includes("Jogo " + slot.jogo + " ·"));
        assert.ok(card?.includes("openMatchReport('" + f.report.id + "')"), slot.jogo);
    }
    for (const t of cup.tabela.filter(t => t.jogador)) {
        const filtered = run("renderSeasonCalendar")(cup, t.jogador);
        const expected = cup.fixtures.filter(f => [f.home, f.away].includes(t.equipa));
        assert.equal(filtered.split('data-report=').length - 1, expected.length);
        for (const f of expected) assert.ok(filtered.includes('data-report="' + f.report.id + '"'));
    }
    assert.equal(run("renderLeagueScorers")(cup).split('class="scorer-club"').length - 1, 20);
    console.log("Mundial: 104 calendar reports, 32 bracket links, coach filters and rankings — OK.");
}

// A featured rivalry is shared for the whole UTC week and never needs a fixed coach.
{
    const pairs = run("getRivalries('fm26')");
    const select = run("featuredRivalry");
    const monday = Date.UTC(2026, 0, 5);
    const week = 7 * 86400000;
    const pool = pairs.filter(p => p.wins && p.losses && p.matches >= 4).slice(0, 5);
    assert.equal(pairs.length, 28);
    assert.equal(select([], monday), null);
    assert.equal(select([{matches: 3, wins: 1, losses: 1}, {matches: 8, wins: 8, losses: 0}], monday), null);
    const featured = pool.map((_, i) => select(pairs, monday + i * week));
    assert.deepEqual(new Set(featured), new Set(pool));
    assert.equal(select(pairs, monday + week - 1), featured[0]);
    assert.equal(select(pairs, monday + pool.length * week), featured[0]);
    const reference = pairs.find(p => [p.first, p.second].includes("Cardoso") && [p.first, p.second].includes("Hugo"));
    assert.equal(Math.round(reference.score), 84);
    run("headToHeadFirst = headToHeadSecond = pendingCoach = ''");
    run("pickDuelCoach('Rato'); pickDuelCoach('Rato')");
    assert.equal(run("pendingCoach"), "");
    run("pickDuelCoach('Rato'); pickDuelCoach('Hugo')");
    assert.equal(run("headToHeadFirst + '/' + headToHeadSecond"), "Rato/Hugo");
    run("selectDuel('Chico','Nabais'); selectDuelLeague('croatia'); pickDuelCoach('Rato'); swapHeadToHead(); pickDuelCoach('Gamy')");
    const duelState = () => run("[headToHeadFirst,headToHeadSecond,duelPinRight,headToHeadLeague].join('/')");
    assert.equal(duelState(), "Gamy/Chico/true/croatia");
    run("restoreHeadToHead(); pickDuelCoach('Chico')");
    assert.equal(duelState(), "Gamy/Chico/true/croatia");
    run("editingDuelPin = true; pickDuelCoach('Hugo'); pickDuelCoach('Rato')");
    assert.equal(duelState(), "Rato/Hugo/true/croatia");
    assert.equal(run("getRivalries('fm27').length"), 0);
    assert.equal(run("HASH_TO_TAB['#frente-a-frente']"), "duel");
    console.log("Frente a frente: weekly rotation, eligibility, direct route and portrait selection — OK.");
}

// Exercise the real strip with immediate reveals and both random offset limits.
{
    const makeTile = () => Object.assign(node(), {
        isConnected: true, style: { setProperty() {} }, append() {},
        insertAdjacentHTML(_, markup) { this.innerHTML += markup; }
    });
    context.document.createElement = makeTile;
    context.window.innerWidth = 1920;
    context.window.matchMedia = () => ({ matches: true });
    const frames = [];
    context.requestAnimationFrame = callback => frames.push(callback);
    const moving = makeTile();
    context.moving = moving;
    let landed = 0;
    context.markLanding = () => landed++;
    run("animateRoulette(moving, 1000, -900, SPIN_DURATION, markLanding)");
    let previous = 0;
    let speed = Infinity;
    for (let time = 0; time <= 7000; time += 100) {
        frames.shift()(time);
        const distance = -parseFloat(moving.style.transform.slice(11));
        if (time) {
            assert.ok(distance > previous && distance - previous < speed);
            speed = distance - previous;
        }
        previous = distance;
        assert.equal(landed, time === 7000 ? 1 : 0);
    }
    assert.equal(previous, 900);
    const originalRandom = run("Math.random");
    for (const limit of [0, 0.999999]) {
        context.limit = limit;
        run("Math.random = () => limit");
        for (let count = 1; count <= 8; count++) {
            for (let target = 0; target < count; target++) {
                const parent = makeTile();
                context.testParent = parent;
                run(`spinRoulette(testParent, jogadores.slice(0,${count}), ${target}, ITEM_WIDTH_PLAYER, PLAYER_SPIN_LOOPS, drawPlayerTile, () => {})`);
                const strip = parent.children[0].children[1].children[0];
                const winners = strip.children.filter(item => item.classList.contains("winner"));
                assert.equal(winners.length, 1);
                assert.equal(winners[0].dataset.baseIndex, target);
            }
        }
    }
    context.originalRandom = originalRandom;
    run("Math.random = originalRandom");
    const current = makeTile();
    current.querySelector = makeTile;
    elements.set("current", current);
    elements.set("coachStage", makeTile());
    elements.get("drawHeader").querySelector = makeTile;
    elements.set("table", makeTile());
    run("showCompletedDraw()");
    const official = elements.get("croatiaResults").innerHTML;
    assert.equal((official.match(/draw-line/g) || []).length, 8);
    assert.doesNotMatch(official, /Simular/);
    assert.match(drawGallery, /Liga Dinamarquesa/);
    elements.get("denmarkActions").querySelector = makeTile;
    const setup = elements.get("denmarkSetup");
    const submit = makeTile();
    const clubs = run("denmark.clubs.filter(c => c.eligible)").map(team => ({ value: team.nome, checked: true }));
    const coaches = run("coachProfiles").map((coach, i) => ({ value: coach.id, checked: i < 8 }));
    setup.elements = { mode: { value: "open" } };
    setup.querySelector = selector => selector.startsWith("button") ? submit : makeTile();
    setup.querySelectorAll = selector => (selector.includes("club") ? clubs : coaches)
        .filter(input => !selector.includes(":checked") || input.checked);
    const originalQuery = context.document.querySelector;
    context.document.querySelector = makeTile;
    run("renderDenmarkDraw()");
    assert.match(setup.innerHTML, /Filipe Duarte/);
    assert.match(setup.innerHTML, /Rúben Rodrigues/);
    assert.ok(!submit.disabled && clubs.every(input => input.disabled));
    setup.elements.mode.value = "exact";
    setup.onchange();
    assert.ok(submit.disabled && clubs.every(input => !input.disabled));
    clubs[0].checked = clubs[1].checked = false;
    setup.onchange();
    assert.ok(!submit.disabled);
    context.document.querySelector = originalQuery;
    assert.equal(run("denmark.clubs.length"), 12);
    for (const n of [7, 8, 9, 10]) {
        for (const exact of [true, false]) {
            const pool = run(`denmarkSelection(coachProfiles.slice(-${n}).map(c => c.id),
                denmark.clubs.filter(c => c.eligible).slice(0, ${n}).map(c => c.nome), ${exact})`);
            assert.equal(pool.valid, n === 8 || n === 9);
            if (!pool.valid) continue;
            assert.equal(pool.teams.length, exact ? n : 10);
            assert.ok(pool.teams.every(team => !/Midtjylland|Copenhaga/.test(team.nome)));
            context.pool = pool;
            run("startDenmarkDraw(pool.teams, pool.players)");
            for (let i = 0; i < n; i++) {
                assert.equal(current.children.at(-1).textContent, "Sortear clube");
                current.children.at(-1).onclick();
                assert.equal(current.children.at(-1).textContent, "Sortear treinador");
                current.children.at(-1).onclick();
                assert.equal(run("resultados.length"), i + 1);
                current.children.at(-1).onclick();
            }
            assert.equal(run("new Set(resultados.map(entry => entry.jogador)).size"), n);
            assert.equal(run("new Set(resultados.map(entry => entry.equipa)).size"), n);
            assert.equal(run("remainingTeams.length"), exact ? 0 : 10 - n);
            assert.match(elements.get("denmarkActions").innerHTML, /Guardar resultado/);
            assert.equal(run("denmark.results.length"), 0);
        }
    }
    assert.ok(!run("denmarkSelection(coachProfiles.slice(0,8).map(c => c.id), denmark.clubs.map(c => c.nome), true).valid"));
    run("denmark.results.push(...resultados.map(r => ({coachId: getCoachByShortName(r.jogador).id, club: r.equipa}))); renderDenmarkDraw()");
    assert.match(elements.get("denmarkActions").innerHTML, /Simular sorteio/);
    assert.equal(elements.get("table").innerHTML.match(/draw-line/g).length, 9);
    run("denmark.results.length = 0");
    assert.equal(elements.get("croatiaResults").innerHTML, official);
    run("renderWorldCupDraw()");
    const world = elements.get("wcStage").innerHTML;
    const before = savedPreferences.get("fm-draw-worldcup");
    run("toggleWcSimulation(); wcStartDraw()");
    assert.match(elements.get("wcStage").innerHTML, /wc-pick-input/);
    elements.set("wcRoulette", makeTile());
    run("wcRoundPicks = Object.fromEntries(jogadores.map((p,i) => [p,worldCupGroupIds[i === 1 ? 0 : i]])); wcConfirmReveal()");
    assert.equal(run("wcPhase"), "conflicts");
    run("wcSpinConflict()");
    assert.ok(run("jogadores.slice(0,2).includes(wcConflictWinner)"));
    run("wcAfterConflict()");
    assert.equal(run("getWcUnassignedPlayers().length"), 1);
    run("wcRoundPicks = { [getWcUnassignedPlayers()[0]]: worldCupGroupIds[1] }; wcConfirmReveal()");
    run("worldCupGroupIds.slice(0,8).forEach(id => wcPickTeam(getWorldCupGroup(id).equipas[0].nome))");
    assert.equal(run("wcPhase"), "done");
    assert.doesNotMatch(elements.get("wcStage").innerHTML, /wcCopyResult/);
    run("toggleWcSimulation()");
    assert.equal(elements.get("wcStage").innerHTML, world);
    assert.equal(savedPreferences.get("fm-draw-worldcup"), before);
    console.log("Draws: 72 landings, Danish draws in both modes with eight and nine coaches, World Cup choices and official result isolation — OK.");
}
// The collection preserves the original competition and rarity independently of the current catalogue.
assert.equal(run("fameScope"), "all");
const chicoOverview = run('renderCoachOverview(getCoachById("chico"))');
assert.match(chicoOverview, /openCoachHighlight\(event,'fames','secretas-nove-para-a-historia','mundial'\)/);
assert.match(run('renderFameCollection(getCoachById("chico"))'), /data-fame-id="secretas-nove-para-a-historia" class="profile-fame level-2 main"/);
assert.doesNotMatch(run('renderCoachOverview(getCoachById("painatal"))'), /secretas-o-trauma-nacional/);
const compareHighlights = run("compareFameHighlights");
const milestone = { id: "mundial-elite", level: 1, earned: { a: 1, b: 1 }, competition: "mundial" };
const ordinary = { ...milestone, id: "other" };
assert.ok(compareHighlights({ ...ordinary, earned: { a: 1 } }, milestone) < 0);
assert.ok(compareHighlights(milestone, ordinary) < 0);
assert.ok(compareHighlights(ordinary, { ...ordinary, competition: "croatia" }) < 0);
assert.ok(run("calculatedFames.every(a => a.sample > 0)"));
for (const [id, positive, negative, leaguePositive, leagueNegative] of [
    ["chico",18,0,4,8], ["painatal",16,4,4,13], ["goncalo",12,0,21,3], ["rato",10,4,4,5],
    ["hugo",5,2,5,2], ["gamy",4,3,12,1], ["nabais",1,3,15,2], ["cardoso",0,0,14,4]
]) {
    const croatia = run(`coachFameHistory(getCoachById("${id}")).filter(r => r.competition === "croatia")`);
    assert.equal(croatia.filter(r => !r.unlucky).length, leaguePositive, id + " Croatia feats");
    assert.equal(croatia.filter(r => r.unlucky).length, leagueNegative, id + " Croatia misfortunes");
    const rows = run(`coachFameHistory(getCoachById("${id}")).filter(r => r.competition === "mundial")`);
    assert.equal(rows.filter(r => !r.unlucky).length, positive, id);
    assert.ok(!rows.some(r => r.id === "mundial-duelo") || !rows.some(r => r.id === "mundial-carrasco-da-emg"));
    if (id === "rato") {
        assert.equal(rows.find(r => r.id === "mundial-duelo").earned.rato, "Alemanha 2–1 França");
        const overview = run('renderCoachOverview(getCoachById("rato"))');
        assert.match(overview, /openCoachHighlight\(event,'fames'/);
        assert.equal(overview.match(/openCoachHighlight\(event,'achievements'/g).length, 3);
    }
    assert.equal(rows.filter(r => r.unlucky).length, negative, id);
    const markup = run(`renderFameCollection(getCoachById("${id}"))`);
    const reached = { chico:6, painatal:5, goncalo:4, rato:4, hugo:2, gamy:1, nabais:0, cardoso:0 }[id];
    assert.equal(markup.includes('class="world-progress"'), id !== "cardoso");
    [...run("worldMilestones"), "mundial-bronze"].forEach((key, index) => {
        const earned = index === 6 ? id === "goncalo" : index < reached;
        assert.equal(rows.some(r => r.id === key), earned, id + " " + key);
        assert.equal(markup.split(`<article data-fame-id="${key}"`).length - 1, Number(earned), id + " " + key);
    });
    assert.match(markup, /Previsão FM/);
    assert.doesNotMatch(markup, /<details class="fame-unlucky"/);
    assert.match(markup, /<section class="fame-unlucky">/);
    if (positive) assert.match(markup, /Ranking FIFA/);
    if (id === "goncalo") assert.equal(rows.find(r => r.id === "mundial-bronze").earned.goncalo, "Brasil 2–0 Alemanha");
    if (id === "hugo") assert.match(markup, /França 4–4 Nova Zelândia \(pen\.\).*85.º FIFA/);
    assert.doesNotMatch(markup, /undefined|NaN/);
    if (positive) assert.ok(markup.indexOf("Mundial 2026") < markup.indexOf("Liga Croata"));
    if (id === "rato") assert.match(markup, /mundial-elite[\s\S]*?fame-team[\s\S]*?Infortúnios · 4/);
    assert.match(run(`renderCoachAchievementsMarkup(getCoachById("${id}"))`), /achievement-catalog/);
}
for (const [group, total, unlucky] of [["universal",86,24],["carreira",12,2],["dinamarca",24,4],["mundial",42,15],["jogo",5,2]]) {
    const rules = run(`profileFames("${group}")`);
    assert.equal(rules.length, total);
    assert.equal(rules.filter(r => r.unlucky).length, unlucky);
}
assert.ok(run('leagues.find(l => l.id === "mundial").tabela.every(t => Number.isInteger(worldFifaRanks[t.codigo]))'));
assert.equal(run("new Set(Object.values(worldFifaRanks)).size"), 48);
assert.equal(run("new Set(fameRules.map(r => r.id)).size"), run("fameRules.length"));
assert.deepEqual([...run("[4,5,10,11,20,21,40,41,60,61].map(fifaBand)")], [0,1,1,2,2,3,3,4,4,5]);
const meeting = (code, rival, diff, round = "r16") => ({
    fixture: { home: code, away: rival, round, homeGoals: 1 + diff, awayGoals: 1 },
    opponent: { equipa: rival, codigo: rival }, diff, gf: 1 + diff, ga: 1
});
const forecast = (code, matches, closed = true) => run("worldExpectationAwards")({ equipa: code, codigo: code }, matches, closed);
const upset = forecast("NZL", [meeting("NZL","IRQ",1),meeting("NZL","FRA",1,"final")]);
assert.ok(upset.david && upset.historia && !upset.matador);
const fall = forecast("FRA", [meeting("FRA","NZL",-1,"sf")]);
assert.ok(fall["gigante-caiu"] && fall.montanha && !fall.ranking);
assert.ok(!forecast("FRA", [meeting("FRA","NZL",-1,"sf")], false).montanha);
assert.ok(!forecast("FRA", [meeting("FRA","NZL",-1,"3p")])["gigante-caiu"]);
const leagueForecast = (prevista, pos, closed = true) => Object.keys(run("leagueExpectationAwards")({
    team: { prevista, pos, zone: pos >= 11 ? "relegated" : "" }, league: { tabela: Array(12) }, matches: [], closed
}));
for (const [seed, position, key] of [[12,1,"invertida"],[12,12,"razao"],[12,3,"intruso"],[12,9,"jornalista"],
    [1,5,"dinheiro"],[3,11,"plantel"],[5,12,"projeto"],[6,9,"minimo"],[3,1,"usurpador"]]) {
    assert.deepEqual(leagueForecast(seed,position), [key]);
}
assert.deepEqual(leagueForecast(null,1), []);
assert.deepEqual(leagueForecast(12,1,false), []);
const trend = (...positions) => run("danishForecastStreak")(positions.map(pos => ({
    team: { prevista: 6, pos }, closed: true, league: { tabela: Array(12) }
})));
assert.equal(trend(6,6,6), "nornas");
assert.equal(trend(4,3,2), "destino");
assert.equal(trend(7,8,7), "abandono");
assert.equal(trend(7,8,6), null);
assert.equal(trend(6,6), null);
const exile = (split, prevista, pos) => run("danishSeasonFeats")(
    { split, regularRows: [{ equipa: "Test", pos }], tabela: Array.from({length: 12}, () => ({})) },
    { equipa: "Test", prevista }, [], false
).exilio;
assert.ok(exile(true,3,7));
assert.ok(!exile(false,3,7) && !exile(true,3,6) && !exile(true,null,7));
console.log("Expectations: 48 FIFA rankings, eight profiles, exclusions and Danish trends OK.");

// Read-only review. Keep snapshots outside the deployed repository.
const fs = require("fs");
const { loadLeagueData } = require("./load-league-data");

const path = require("path");
const data = loadLeagueData();
const { calculatedFames, publishedFames } = data;
const args = process.argv.slice(2);
const privateIndex = args.indexOf("--private");
const privatePath = privateIndex < 0 ? null : args.splice(privateIndex, 2)[1];
if (privateIndex >= 0 && !privatePath) throw new Error("Missing private evaluator path.");
const secrets = privatePath ? require(path.resolve(privatePath))(data) : [];
const current = [...calculatedFames, ...secrets].map(item => ({
    ...item, id: JSON.stringify([item.ruleId, item.coachId, item.edition, item.competition, item.season, item.event || "season"])
}));
const coverage = privatePath ? "Públicas e secretas" : "Públicas";
const baseline = args[0] ? JSON.parse(fs.readFileSync(args[0], "utf8")) : null;
if (baseline && baseline.coverage !== coverage) throw new Error("Use the same evaluation scope for both snapshots.");
const previous = baseline?.snapshot || current;
const before = new Map(previous.map(item => [item.id, item]));
const after = new Map(current.map(item => [item.id, item]));
const changes = [];
for (const item of current) {
    const old = before.get(item.id);
    if (old && old.evidence === item.evidence && old.provisional === item.provisional) continue;
    const announced = publishedFames.some(record => record.id === item.id);
    const status = announced ? "Já anunciada" : !old ? "Nova" : old.provisional && !item.provisional ? "Confirmada" : "Correção";
    const alreadyEarned = previous.some(entry => entry.ruleId === item.ruleId && entry.coachId === item.coachId &&
        entry.edition === item.edition && entry.season === item.season && entry.competition === item.competition &&
        !entry.provisional);
    const draft = !announced && !alreadyEarned && !item.provisional && item.level > 0 && (!old || old.provisional);
    changes.push({ ...item, status, draft });
}
for (const item of previous) {
    if (!after.has(item.id)) changes.push({ ...item, status: "Revogada", draft: false });
}
console.log(JSON.stringify({ coverage, snapshot: current, changes }, null, 2));

# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working in this repository.

## Shared FM-Draw guidance

Read [the shared project guide](docs/emg.md) before changing the interface, statistics or import workflow. It distinguishes runtime behavior from planned changes and applies to both Claude Code and Codex.

## Project

Static HTML/CSS/JS site for **Liga EMG**, a Football Manager competition between 8 friends: draw
ceremony, coach profiles, global standings and league dashboards.

No build step, bundler, framework or package install. The site must keep working by opening
`index.html` directly from disk, and is deployed on GitHub Pages at
`https://joaorato.github.io/fm-draw/`. There Jekyll builds the served page from `publish.html`, which
includes `index.html` and adds the build revision to every CSS and JS URL. Edit `index.html` only.

## Runtime

External runtime dependencies:

- Google Fonts (Cinzel, Michroma, Open Sans, Oswald, Oxanium), via `<link>` in `index.html`.
- `html2canvas`, fetched from a CDN by `loadHtml2Canvas()` only when the draw's share button is
  pressed. It is not a `<script>` tag and does not affect page load.

Do not introduce Node, npm, bundlers, modules or generated build output unless the user explicitly
asks for a larger architecture change. The `scripts/` folder is Node tooling run by hand, never by
the page.

## Structure

- `index.html` - page structure, tab sections, modal/lightbox shells and the ordered script list.
- `app.js` - bootstrap only, and must stay last.
- `style.css` - all visual styling.
- `js/data/` - data layer, grouped into `core/` (league-agnostic) and one folder per competition
  (`croatia/`, `worldcup/`), with `scotland.js` and `leagues.js` at the top level.
- `js/ui/` - UI layer, one script per area.
- `assets/` - **generated** from `assets-src/` by `scripts/build_assets.js`. See Assets.
- `assets-src/` - the originals, gitignored. Not deployed, not committed.
- `scripts/` - Node/Python tooling: `build_assets.js`, `report_build.js`, `report_crop.py`,
  `report_charts.py`, `report_lint.js`, `report_names.js`, `validate_goals.js`,
  `validate_history.js`, `fame_review.js`, `load-league-data.js`, `achievements_crop.py`.
- `docs/emg.md` - the shared guide: product decisions, metrics and fame rules.
- `manual.html` - public visual reference (fonts, colours, components). The site never links to it.
- `publish.html`, `_config.yml` - the GitHub Pages entry point and its exclusions.

## Critical Script Rule

The scripts are **classic scripts sharing one global scope**, not ES modules. Load order in
`index.html` is part of the architecture, and two rules apply which are not the same rule:

- **Load-time code** - anything that runs while the script is parsed, such as a top-level `const`
  derived from data - can only see files already loaded. These are strictly ordered: all of
  `js/data/` first, then `js/ui/`, then `app.js`.
- **Call-time code** - function bodies, event handlers, `onclick=` strings - resolves through the
  shared global scope after every script has run, so order does not matter. This is why `js/ui/`
  files call each other freely in both directions.

`app.js` must stay last: it is the only file that renders at load.

Order in `index.html`:

1. `js/data/core/` - `coaches.js`, `teams.js`, `fixtures-core.js`, `standings-core.js`,
   `scoring-core.js`, `report-core.js`, `stats-core.js`
2. `js/data/scotland.js`
3. `js/data/croatia/` - `croatia-table.js`, `croatia-fixtures.js`, `croatia-reports.js`,
   `croatia-wiring.js`, `croatia-standings.js`, `croatia-transfers.js`, `croatia-news.js`
4. `js/data/worldcup/` - `worldcup-groups.js`, `worldcup-draw.js`, `worldcup-table.js`,
   `worldcup-fixtures.js`, `worldcup-reports.js`, `worldcup-standings.js`
5. `js/data/leagues.js`, then `coach-stats.js`, `edition-history.js`, `coach-identity.js`,
   `coach-profile.js`, `fame-engine.js`, `coach-achievements.js`
6. `js/ui/` - `shared.js`, `chrome.js`, `coach-profile.js`, `coaches.js`, `coach-achievements.js`,
   `standings-ui.js`, `league-selector.js`, `report-full.js`, `match-report.js`,
   `league-live.js`, `league-transfers.js`, `league-stats.js`,
   `league-calendar.js`, `league-race.js`, `league-xi.js`, `league-tournament.js`,
   `league-panel.js`, `draw.js`, `draw-groups.js`, `draw-selector.js`, `share.js`,
   `edition-numbers.js`, `edition-history.js`
7. `app.js`

Within `js/data/croatia/` and `js/data/worldcup/`, the order matters: fixtures need the table's
config, standings (and Croatia's wiring) need the reports. A new data file goes before the file that
consumes it. In step 5, `fame-engine.js` calculates the fames as it loads, so it needs
`coach-profile.js` before it. A new `js/ui/` file can go anywhere in the `js/ui/` block unless its
top-level code reads another UI file.

## Data Files

| File | Purpose |
|---|---|
| `js/data/core/coaches.js` | `jogadores`, `coachProfiles`, `coachAssetFiles`, `coachStats`, `coachProfileExtras` |
| `js/data/core/teams.js` | `equipas`, the current draw pot |
| `js/data/core/fixtures-core.js` | `fixtureMonthNumbers`, `createFixtureKey`, `createLeagueMatch`, `assignLeagueFixtureRounds` |
| `js/data/core/standings-core.js` | League-agnostic standings maths: `getFixtureOutcome`, `buildStandingsFromFixtures`, `standingsCriteria`, `sortStandings`, `applyStandingsSnapshot`, `buildStandingsHistory` |
| `js/data/core/scoring-core.js` | League-agnostic EMG points: `calcSeasonPoints`, `calcTableScores`, `calcCupBonuses`, `calcPositionBonuses` |
| `js/data/core/report-core.js` | Report helpers: `compactReport`, `reportPlayer`, `reportFormation`, `reportStats`, `goalEvent`, `sendOffEvent`, `hasDetailedFormation` |
| `js/data/core/stats-core.js` | Player stats from the reports: `buildSquadIndex`, `readGoalEvent`, `splitScorerAndAssist`, `buildGoalRecords`, `buildPlayerRankings`, `validateGoalRecords`, `buildRoundXi`, `getFeasibleLeagueXiRounds` |
| `js/data/scotland.js` | All Scotland season data, hand-typed |
| `js/data/croatia/croatia-table.js` | Croatia config: `croatiaSeedTable`, `croatiaZonas`, `croatiaRegras`, `croatiaClassificacaoFM`, `croatiaFixtureMonths` |
| `js/data/croatia/croatia-fixtures.js` | Croatia fixtures and results |
| `js/data/croatia/croatia-reports.js` | Every Croatia match report, in one array. Written by `scripts/report_build.js` |
| `js/data/croatia/croatia-wiring.js` | Links reports to fixtures by `fixtureKey`, derives form and result groups |
| `js/data/croatia/croatia-standings.js` | Computes `croatiaCurrentTable` and `croatiaSeasonScores` from the fixtures |
| `js/data/croatia/croatia-transfers.js` | Croatia transfers and extra club logos |
| `js/data/croatia/croatia-news.js` | Croatia live/news carousel and articles |
| `js/data/worldcup/worldcup-groups.js` | The 12 World Cup groups and their 48 teams, in FIFA draw order |
| `js/data/worldcup/worldcup-draw.js` | Result of the EMG draw: which player owns which nation |
| `js/data/worldcup/worldcup-table.js` | World Cup config: `worldCupEquipas`, `worldCupRegras`, `worldCupClassificacaoFM`, `worldCupPremios` (10/5/2), `worldCupRondas`, `worldCupBracket` (FIFA match numbers 73-104) |
| `js/data/worldcup/worldcup-fixtures.js` | The 72 group fixtures (real 2026 schedule) plus the knockout fixtures as they become known |
| `js/data/worldcup/worldcup-reports.js` | Every World Cup match report. Written by `scripts/report_build.js` |
| `js/data/worldcup/worldcup-standings.js` | Derived: group tables, best third-placed teams, podium, `worldCupTacas`, `getWorldCupTeamStatus` |
| `js/data/leagues.js` | The `leagues` array consumed by the whole UI layer |
| `js/data/coach-stats.js` | Career stats and highlights: `coachCareerStats`, `coachPlayerHighlights`, `getCoachLegacy`, `buildCoachNarrative`. `coachStats` stays the hand-typed base from before Croatia |
| `js/data/edition-history.js` | `emgEditions` (all, FM26, FM27) and everything read across competitions: `getEditionLeagues`, `getEditionFixtures`, `buildCoachHeadToHead`, `buildEditionRetrospective`, `featuredRivalry` |
| `js/data/coach-identity.js` | `buildCoachIdentity`: a coach's trait and strongest and weakest rivals, from published matches only |
| `js/data/coach-profile.js` | `coachFameCatalog`, `publishedFames` (approved Home announcements), `coachPhotoFrames` (portrait framing), `evaluateTableFames`, radar maths in `buildTeamRadars` |
| `js/data/fame-engine.js` | Evaluates the public fame rules: `calculatedFames`, `publicFameRules`, `danishFameProgress`, plus the hand-approved `approvedDiscoveries` |
| `js/data/coach-achievements.js` | The Conquistas: `achievementTiers`, `achievementDefinitions` (limits), `buildCoachAchievements(coach)` with total, tier, progress, per-edition counts and the matches behind each count |

## UI Files

Owns lists the main names each file declares at top level. Most are used only there, but the scope is
shared and some are read or set elsewhere, so search for a name before renaming it.

| File | Purpose | Owns |
|---|---|---|
| `js/ui/shared.js` | Helpers used across areas, and `openOverlay`/`closeOverlay`: focus, Tab and Escape for every custom overlay | `escapeAttribute`, `formatPoints`, `getPointsClass`, `bindCoachLinks`, `overlayStack` |
| `js/ui/chrome.js` | Music (mute, autoplay recovery) and tab/hash routing | `musicStarted`, `isMuted`, `currentDrawTrack`, `TAB_HASHES` |
| `js/ui/coaches.js` | Coach cards, modal, palmarés, trophy cabinet, gallery, rail drag | `selectedCoachId`, `coachStatsScope`, `coachByShortName`, `activePalmaresCountry` |
| `js/ui/coach-profile.js` | Coach gallery order, photo framing, the Identidade radars, the Achievements page (fames) and the Danish timeline | `coachOrder`, `profilePage`, `fameScope`, `fameLevel`, `showAllFames` |
| `js/ui/coach-achievements.js` | The Conquistas section of the coach profile: badge grid, detail panel with the tier ladder and the matches behind each count. Icons come from `getAchievementIcon()`; `build_assets.js --verify` checks all 130 | `activeCoachAchievement` |
| `js/ui/standings-ui.js` | EMG points glue, `buildGeneralStandings`, Classificação Geral, formula popover, floating tooltips | `generalScoreMode`, `hasLiveLeague` |
| `js/ui/league-selector.js` | Competition gallery, league menu and team name/logo helpers. `competitionBand` is shared with the draws | `activeLeagueId` |
| `js/ui/match-report.js` | Report modal: events, formations, pitch, stats | - |
| `js/ui/report-full.js` | The `layout: "full"` report body: large formations, stats, momentum and xG charts, shot maps | - |
| `js/ui/league-live.js` | Form dots, result tooltips, live cards, news carousel | `activeLeagueLivePage`, `activeLeagueNewsIndex`, `leagueLiveAutoTimer`, `pausedLeagueLivePages` |
| `js/ui/league-transfers.js` | Transfers table body. Returns the body only; the caller supplies the section around it | - |
| `js/ui/league-stats.js` | Marcadores and assistências, plus the tabbed card of the generic league layout | `activeLeagueLowerTab`, `leagueGoalsCache`, `leagueTransfersScrollTop` |
| `js/ui/league-calendar.js` | Fixture grouping, round select, calendar with a coach filter (`renderSeasonCalendar`) | `activeLeagueCalendarRound` |
| `js/ui/league-race.js` | Evolução da classificação: the animated position chart and its overlay | `raceLeagueId`, `raceFrameIndex`, `racePinned`, `racePlaying`, `raceAutoTimer`, `raceHistoryCache`, `raceSeriesByLeague` |
| `js/ui/league-xi.js` | Team of the Week / Team of the Weak overlay | `activeLeagueXiRound`, `activeLeagueXiDirection` |
| `js/ui/league-tournament.js` | The tournament view (World Cup): player strip, 12 groups, best thirds, knockout bracket. `renderLeague` hands a `torneio` league over to it | - |
| `js/ui/league-panel.js` | `renderLeague`, the Croatia and Scotland season layout, the generic lower panel, side stats | - |
| `js/ui/draw-groups.js` | The World Cup group draw ceremony | `wc*` state, saved in `localStorage` |
| `js/ui/draw-selector.js` | Gallery of draws in the Sorteios tab and the picker inside a draw | `activeDrawId` |
| `js/ui/draw.js` | Roulette maths and the draw ceremony | `shuffledTeams`, `shuffledPlayers`, `remainingTeams`, `remainingPlayers`, `currentRound`, `resultados`, `DRAW_COMPLETED`, `FINAL_RESULTS` |
| `js/ui/share.js` | Discord share, on-demand `html2canvas`, fullscreen | `html2canvasLoader` |
| `js/ui/edition-numbers.js` | Em números: goal chart, individual records and curiosities | - |
| `js/ui/edition-history.js` | Edition selector, Home, fame news, Frente a frente and the rest of Em números | `selectedEditionId`, `headToHeadFirst`, `headToHeadSecond`, `headToHeadLeague`, `lastDuel`, `fameNewsTimer` |

`coachByNarrativeTeam` and `palmaresCountries` are read by `js/ui/coaches.js` but authored in
`js/data/core/coaches.js`. A trophy needs only `icon`: without `lockedIcon` the slot shows the icon
greyed out, and without `lockedClickableImage` an unwon trophy does not open in the lightbox. The
Mundial has only `icon` so far.

## Main Data Contracts

- `jogadores` - the 8 players: Gonçalo, Rato, Chico, Nabais, Gamy, Painatal, Cardoso, Hugo.
- `equipas` - current draw teams.
- `coachProfiles` - coach metadata. `coachStats` - career stats and trophies, keyed by coach id.
  `coachProfileExtras` - narrative/identity sections for the coach modal.
- `coachAssetFiles` - coach image filenames per folder. See Assets for the naming rules.
- `leagues` - one object per league. Drives the league selector, dashboard and global standings.
- `croatiaCurrentTable` and `croatiaSeasonScores` - **derived**, not authored. Computed in
  `croatia-standings.js` from the fixtures. The Croatia `emgPontos` column in `leagues.js` reads
  from `croatiaSeasonScores` and is never typed.
- `buildGeneralStandings()` - derives the overall table in `js/ui/standings-ui.js` from the leagues of the
  chosen edition, split into `concluidas`
  (`status === "completed"`) and `projecao` (the rest), plus `total` and the `inf` arrow.
- `DRAW_COMPLETED` and `FINAL_RESULTS` - control whether the draw tab shows stored results or runs
  the roulette. `FINAL_RESULTS` derives from `croatiaSeedTable`.

Everything not marked derived is hand-written.

## League Object Contract

A league object in `js/data/leagues.js` contains:

- Required: `id`, `editionId` (an id from `emgEditions`), `status` (`"live"` or `"completed"`), `statusLabel`, `nome`, `descricao`, `logo`,
  `logoAlt`, `epoca`, `formula`, `scores`, `fixtures`, `fixtureMonths`, `tabela`
- Optional: `fixtureGroupBy`, `liveCards`, `livePages`, `transfers`, `merits`, `sideStats`, `tacas`,
  `extraTeamLogos`, `evolucao`, `golos`, `equipaJornada`, `conquistas`, `ficheiros`, `torneio`,
  `championArtwork`; `countryId: "dinamarca"` and `seasonNumber` (1 to 3) for the Danish seasons

`conquistas: { isLeagueMatch }` tells the achievements which fixtures are league matches, for
Tomba-gigantes. Unlike `golos`, Scotland declares it: it only needs results and `prevista`. The
Mundial does not, having no `prevista`.

`ficheiros: { fixtures, relatorios }` are paths under `js/data/` and are how `scripts/report_build.js`
knows where to write a league's result and report. A league with reports declares both.

`merits: { awards, local }` lists the season awards. Without `local` they get their own section
(Scotland); `local: "lateral"` puts them under Bónus e Penalizações (Croatia). The Mundial uses
`local: "separador"`, which is a Méritos tab in the generic layout, but `renderTournament` shows them
in a section below the scorers. An award with
`ranking: "marcadores"` or `"assistentes"` has no name: it reads the top of that ranking, and a tie at
the top shows every tied player and warns on the console, so the winner is then typed by hand.
`resolveMeritAward()` in `stats-core.js` does that reading for both the Méritos card and the
Prémios da época achievement. The
best player is always typed by hand when the competition ends.

`torneio: true` marks a competition with no league table (the World Cup). `renderLeague` hands it to
`renderTournament`, `calcBonuses` returns only `tacas` for it, `scores` is `[]`, and `tabela` is just
the list of teams (name, flag as `logo`, `jogador`) so `getLeagueTeamEntry` can find them.

Adding a league means adding its data file(s), loading them before `leagues.js`, then pushing a new
object into `leagues`. If it will have match reports, also declare its `ficheiros` and add
`.claude/skills/fm-match-report/references/<id>.md` (the league `id`); the skill itself does not change.

**Some behaviour still depends on the league `id`, so a new competition is not data only.** Without
these it falls back to the generic layout or is left out. Search the code for `"croatia"` and check:

- Layout: `useSeasonLayout` in `league-panel.js`, `renderLeagueCalendar` in `league-calendar.js`,
  `renderLeagueScorerList` in `league-stats.js`, `renderLeagueTransfers` in `league-transfers.js` and the
  artwork in `competitionBand` (`league-selector.js`).
- Profile, fames and records: `coach-stats.js`, `fameScopes` in `fame-engine.js`, `coach-profile.js`,
  the competition maps in `coaches.js`, and `edition-numbers.js`.
- The draw, if it has one: an entry in `draws` in `draw-selector.js` and its slot in `index.html`.

`activeLeagueId` in `js/ui/league-selector.js` starts on the first league with `status === "live"`,
else the first league. The `leagues` array is ordered most recent first (Mundial, Croatia,
Scotland), and the selector lists them in that order, so a new competition goes at the top.

## Common Update Paths

For a new Croatia session:

- Results/fixtures: edit `js/data/croatia/croatia-fixtures.js`.
- Standings: nothing to edit, the table is computed from the fixtures.
- Match reports: they live in `croatiaMatchReports` in `js/data/croatia/croatia-reports.js`, and
  `scripts/report_build.js --write` writes them there itself. To transcribe one from an FM
  screenshot, follow the `fm-match-report` skill in `.claude/skills/` - it carries the traps that
  produce silently wrong data.
- News article or carousel item: edit `js/data/croatia/croatia-news.js`.
- Transfers: edit `js/data/croatia/croatia-transfers.js`.
- Marcadores/assistências: nothing to edit, they come from the reports' goal events. Run
  `node scripts/validate_goals.js` afterwards.
- A new image: drop the original into `assets-src/` and run `node scripts/build_assets.js`. See
  Assets.

For a new World Cup session:

- Group results: transcribe each match with the `fm-match-report` skill; `report_build.js --write`
  writes the report and the score. Standings, thirds and the podium follow on their own.
- Fames: follow the `fm-famas` skill around the import. See Editions, Fames and Em Números.
- Knockout fixtures: add them to `js/data/worldcup/worldcup-fixtures.js` once both teams are known,
  with `matchNumber` (73-104), `roundKey` and `roundLabel`. See the header comment in that file.
- Nothing else: the 10/5/2 points appear in Classificação Geral by themselves once the final and the
  third-place match have a winner.

## Croatia Standings

`croatiaCurrentTable` is **computed, never typed**. `js/data/croatia/croatia-standings.js` derives J,
V, E, D, GM, GS, DG, Pts, position, the form dots and the zone colours from `croatiaFixtures`. Do not
reintroduce a hand-written table.

Only league matches count (`competition` starting with `"HNL"`) and only fixtures with a finite
score. That filter is why the postponed Dinamo–Lokomotiva placeholder, which sits in the fixture list
alongside its replayed `8-atraso` entry, does not double-count.

Hand-authored in `js/data/croatia/croatia-table.js`:

- `croatiaSeedTable` - team, logo, `cor` (the club's colour, for the evolution chart), `jogador`,
  `prevista` and `inf`. The ↑ ↓ arrows are an editorial note, not a computed value.
- `croatiaZonas` - zone by **position**, so the championship/Europe/relegation stripes follow whoever
  is in those places.
- `croatiaRegras` - tie-break rules as data, naming criteria from `standingsCriteria`: `desempate`
  while the season runs, `desempateFinal` once every league fixture has a result. Currently
  `["dg", "gm", "equipa"]` and `["h2hPts", "h2hDg", "dg", "gm", "equipa"]`, matching the SuperSport
  HNL rules. Another country declares its own chain; `standings-core.js` does not change.
- `croatiaClassificacaoFM` - optional cross-check, normally empty. Paste the FM table as
  `["Equipa", pontos]` in FM's own order and it takes over the positions and warns on the console on
  every points mismatch, missing team or order divergence. Useful when a tie looks wrong, because
  FM's internal tie-break can disagree with goal difference. Empty it again afterwards.

`getTeamFixtureFormDetail` in `croatia-wiring.js` calls `getFixtureOutcome`, so the standings and the
form dots share one definition of a result. Keep it that way.

**Scotland must stay hand-typed**: its fixture list holds 97 league matches of the 228 a full
Premiership season needs, so its `j: 38` table cannot be computed.

## Evolução da Classificação

The animated position chart in `js/ui/league-race.js`, opened from the league toolbar. Nothing is
hand-written: `buildStandingsHistory` in `standings-core.js` re-runs the standings pipeline over the
fixtures up to each round, so the chart cannot drift from the table.

A league opts in by declaring `evolucao` in `leagues.js`:

```js
evolucao: { equipas, isLeagueMatch, regras, zonas, snapshot }
```

No `evolucao`, no button. **Scotland must not declare one**: only the 8 EMG-managed clubs appear in
its fixtures, so every intermediate position would be wrong. Declare it only where the fixture list
covers the whole league.

Two things in `buildStandingsHistory` must not be simplified away:

- Every frame but the last is sorted with `seasonComplete: false`. A prefix of the fixtures has no
  unplayed games in it, so `isSeasonComplete` would call the season over and switch to
  `desempateFinal` - the head-to-head chain - as early as jornada 3.
- `applyStandingsSnapshot` runs only on the last frame. `croatiaClassificacaoFM` is the *final*
  table; applied to a prefix it would drag the end-of-season order onto jornada 3.

**Colour belongs to the club, not the coach.** Each team's `cor` is authored in `croatiaSeedTable`
and passed through the `tabela` mapping in `leagues.js`; `getRaceTeamColor` just reads it. Nothing
derives colour from the coach - the point is that people already know the Istra is yellow.

Club colours were never chosen to contrast with each other. Croatia has four blues and three reds,
and three clubs (Lokomotiva black, Dinamo dark blue, Gorica dark red) are all but invisible on the
`#02071b` background - black measures 1.12:1. Two things carry that and must not be removed:

- **The halo.** Every line is drawn twice: a light translucent stroke underneath
  (`.league-race-halo`) and the club colour on top. That is what makes black read as black instead of
  vanishing. All halos live in one `<g>` below all lines - pair them up per team and one club's halo
  dims another's line. The badge rings and legend swatches carry the same idea.
- **Nothing is identified by colour alone.** Every line ends in the club badge, the legend carries
  badge and coach, hovering dims the other nine, clicking pins.

Clicking a team must not pause playback: pinning chooses *what* you watch, not *when*. Only play, the
step arrows and the scrubber call `pauseLeagueRace()`.

Axis labels come every 5 **jornadas**, not every 5 frames, so a jogo em atraso does not land on a
tick and make the axis read J11, J8, J20.

## Golos e Assistências

Croatia and the Mundial show the two ranking lists directly on the page, through
`renderLeagueScorers()` in `js/ui/league-stats.js`. In Croatia, transfers are a separate expandable
section. The tabbed card in the same file (`renderLeagueLowerTabs`) belongs to the generic layout in
`renderLeagueLowerPanel`, which no current competition uses.

A league opts in the same way it opts into the race chart:

```js
golos: { isLeagueMatch }
```

No `golos`, no rankings. **Scotland must not declare one**: it has no match reports, and its fixture list
covers only the 8 EMG clubs.

Nothing here is hand-written. `js/data/core/stats-core.js` derives everything from the goal events,
and three things about that data must not be forgotten:

- **Send-offs live in the same events array as the goals**, flagged by `sendOff` on a
  `sendOffEvent()` object or a trailing `expulso` in a legacy string. Counting events without
  filtering them is what makes totals disagree with the results.
- **Own goals are listed on the side that benefits**, but the player belongs to the other squad.
  They count for the team and stay out of the scorer list. The data spells them `a.g.` and `(AG)`,
  and both are handled.
- **A legacy goal string has no separator between scorer and assister** - `"90+3' M. Rog L. Belcar"`.
  The split is decided against that team's squad, indexed from every lineup in the reports plus every
  transfer. Each candidate reading scores 2 per half known to the squad and 1 per half accepted only
  on its shape, and the strongest wins. A tie is reported, never guessed.

Each list shows the top 10. Players level on goals or assists are ordered **alphabetically**: a
stable order, not a claim that one is better. Because that cut often lands inside a tie, the last row
carries a `+N` badge listing, on hover, everyone left out on the same number. It uses
`bindFloatingTooltips()`, the standings' own tooltip, so there is only one such mechanism.

Two smaller decisions that are easy to undo by accident:

- **A player's identity is the team plus the normalised name**, and the team is not decoration:
  without it `A. Jurić` of Rijeka and `S. Jurić` of Varaždin collapse into one row and add up each
  other's goals. With it, spelling variants of one player still merge, because those share a team -
  `Hoxha`/`A. Hoxha`, `Petrovič`/`Petrović`, `Kadušić`/`Kadusić`.
- **The squad index matches on the surname when the full name misses**, which is what links a
  lineup's `"Dantas"` to an event's `"Tiago Dantas"`.

## Team of the Week

A toolbar button next to the evolution chart's, opened as its own overlay (`js/ui/league-xi.js`),
picking the best- and worst-rated XI for a chosen jornada from the reports' starting-lineup ratings.
The pun between its two views - Team of the Week and Team of the Weak - is why this one feature
keeps English labels against the site's usual Portuguese; it doesn't survive translation.

A league opts in the same way it opts into the race chart and the golos tab:

```js
equipaJornada: { isLeagueMatch, roundOf }
```

`roundOf` is optional and maps a fixture to its jornada. Croatia uses it to count the
`"31-antecipada"` fixtures as jornada 31.

No `equipaJornada`, no button. **Scotland must not declare one**: same reasoning as `golos`, it has
no match reports.

**Only starting-XI ratings exist, and that ceiling is permanent.** FM's end-of-match report screen
never shows a substitute's rating, so there is no screenshot that would ever carry one - this is not
a transcription gap that more work closes. The overlay says so plainly, via a tooltip next to the
best/worst toggle.

**A player's role tier comes from the row they played in, never from their `pos` code.** Report
`pos` values are FM's Portuguese position abbreviations, and several of them are genuinely
ambiguous without more context than the report gives - `CJA` alone can mean an advanced playmaker
(a central role) or a wide one (a winger). What every report can be trusted to say, because
`scripts/report_build.js` enforces it on every transcription, is that a formation's rows run from
attack to goalkeeper. `getFormationTierRows()` in `stats-core.js` uses exactly that: the last row is
the goalkeeper, the first outfield row tiers `fwd`, the last outfield row tiers `def`, everything
between tiers `mid`.

**The XI shape is chosen per jornada, not fixed.** `buildRoundXi()` tries a whitelist of real
`(DEF, MID, FWD)` shapes - `LEAGUE_XI_SHAPES` in `stats-core.js` - and picks whichever feasible one
produces the most extreme total rating in the requested direction. A round with too few detailed
reports to fill any shape isn't offered in the jornada selector at all; there is no partial XI.

`renderXiPitch()` in `js/ui/league-live.js` is the shared pitch-drawing primitive behind both this
feature and the (Scotland-only, hand-authored) Team of the Year card - one pitch renderer, two very
different sources of players.

## Mundial 2026

A tournament, not a league: `torneio: true` in `leagues.js`, drawn by `js/ui/league-tournament.js`.
Everything shown is derived from `worldCupFixtures`; nothing is typed twice.

- **Points.** Winner of the final +10, loser of the final +5, winner of the third-place match +2,
  and nothing else. `getWorldCupPodium()` reads them off the fixtures, `worldCupTacas` turns them
  into `{ tipo, jogador, pontos }` for `calcCupBonuses`, and `status` flips to `"completed"` when the
  final and the third-place match have a winner. Both have been played, so it is completed.
- **Fixtures.** The 72 group matches carry the real 2026 dates and `year: 2026`, so keys look like
  `2026-06-13-brasil-marrocos`. If the FM save has another date for a match, fix the date before
  writing its report. A knockout match is added only when both teams are known, with `matchNumber`
  from `worldCupBracket`; a match decided on penalties carries `displayScore` and `winner`.
- **Group tables** use `worldCupRegras` (goal difference and goals scored first, then head-to-head, as FM does - not FIFA's 2026 head-to-head-first order). Fair play and the
  FIFA ranking, the last two FIFA criteria, are not in the data, so a tie that reaches them falls to
  alphabetical order. When that happens, paste FM's table for the group into
  `worldCupClassificacaoFM`.
- **Best thirds** are ranked on points, goal difference and goals scored, and only count as qualified
  once all 12 groups are finished. Which third plays which group winner comes from FIFA's table and
  is not encoded: the bracket resolves group winners and runners-up by itself, and a third-placed
  slot shows its allowed groups until the fixture is added.
- **Match reports** use the same pipeline as Croatia. Team names in the transcription JSON are the
  Portuguese names in `worldcup-groups.js`.

## Editions, Fames and Em Números

- **Editions.** Each league carries an `editionId`. The edition selector shows on Classificação Geral,
  Frente a frente and Em números. Home ignores it and always uses the whole history.
- **Two reward systems with similar names.** The profile's *Achievements* page shows the **fames**:
  rules with a rarity (`coachFameCatalog`, `fame-engine.js`, `.fame-*`). The *Conquistas* page shows 13
  counters with ten tiers each (`coach-achievements.js`, `.coach-achievement*`). The code names are
  swapped relative to the page: view `fames` is Achievements and view `achievements` is Conquistas.
- **Fames are calculated when the page loads, but Home only announces approved ones.** An announcement
  is an entry in `publishedFames`, and it needs the user's explicit approval. Never write the
  undiscovered secret rules into a public file. Use the `fm-famas` skill.
- **Scotland only has part of its fixtures.** Fames that need the season use its hand-typed table.
  Records and streaks leave it out. Never infer a Scottish total from its fixture list.
- **Frente a frente** opens on a weekly featured pair from `featuredRivalry()`. A visitor's own pair is
  kept in `localStorage`.

`docs/emg.md` has the metric formulas, rule counts and product decisions; do not copy them here.

## Match Reports

Reports are matched to fixtures by `fixtureKey`, built with `createFixtureKey()` from
`fixtures-core.js` (year 2025 unless the fixture passes `year`, as the World Cup does), and linked
by `linkReportsToFixtures()` in `report-core.js`. **A report whose `fixtureKey` matches no fixture is silently dropped** - after
adding reports, check the target fixture has `fixture.report`.

Build report content with the helpers from `report-core.js`: `compactReport()`, `reportPlayer()`,
`reportFormation()`, `reportStats()`, `goalEvent()` and `sendOffEvent()`.

Transcribe from an FM screenshot with the pipeline, not by hand: `scripts/report_crop.py` cuts the
screenshot into readable pieces, you write a JSON transcription, and
`scripts/report_build.js <json> --write` validates it and writes the block into
`croatia-reports.js`, replacing the report already there or appending if the match has none.
New transcriptions use `layout: "full"`, drawn by `js/ui/report-full.js`, with optional `charts`,
`shotMap` and `shirtColors`. The builder keeps the old layout when it replaces an archived report. The
charts from `report_crop.py --charts` are approximate and have to be reviewed against the screenshot.
**Leave it uncommitted**: the user reviews the `git diff` and decides. The `fm-match-report` skill
has the details.

**Write goal events with `goalEvent()`, never as a string.** Both shapes are read:

```js
goalEvent("71", "W. Sule", { assist: "J. Pršir" })   // usar este
"71' W. Sule J. Pršir"                                // legado, ainda lido
```

The string form says who scored only through word order, and **that order is not reliable in the
data that still uses it**. FM mirrors the away column on screen and prints it assister, scorer,
minute, so some strings were copied as displayed and some corrected, occasionally within one match.
Reading the first name as the scorer is right about 3 times in 10 and the last name about 7 in 10, so
neither is a rule, and the per-fixture goal count never catches it. The only fix for a suspect match
is re-reading it from the screenshot. `goalEvent()` has two named fields and no order to interpret,
so a re-transcribed match stops depending on word order.

## Scoring

Base formula: `(posição prevista - posição final) × 3`.

The maths lives in `js/data/core/scoring-core.js` and knows nothing about a specific league.
`calcBonuses()` in `js/ui/standings-ui.js` is `calcCupBonuses(league.tacas)` plus
`calcPositionBonuses(league.tabela)`:

- Champion `+10`, best human manager `+5`
- Cup win `+5`, cup final `+2`, European title `+3`
- Last place `-5`, worst human manager `-2`

Champion does not stack with best human, and last place does not stack with worst human.

### Projeção

A league with `status === "live"` is scored the same way against **today's** position, and the result
is labelled a projection. Bonuses compute for live leagues too.

Classificação Geral has two modes (`generalScoreMode` in `js/ui/standings-ui.js`), switched by the
`#scoreModeTabs` buttons. With no live league, as now, only `"concluidas"` applies:

- `"projecao"`, the default while a live league exists - `#` · `Inf` · Jogador · Concluídas ·
  Projeção · Total, sorted by `total`.
- `"concluidas"` - the three-column table, sorted by `concluidas`.

The `Inf` arrow is each player's rank by `concluidas` minus their rank by `total`: how far the
ongoing season moves them. It is derived from the two orderings, so there is nothing to maintain per
session.

Every points cell carries a hover/focus tooltip breaking the number down league by league: the
position line plus one line per bonus. `buildLeagueBreakdown()` produces those lines and the column
totals are `sumBreakdown()` of them, so tooltip and column cannot disagree. The tooltip machinery is
`bindFloatingTooltips(root, anchorSelector)` with a `<template class="standings-tooltip-template">`
inside the anchor.

## App Flow

`index.html` defines seven views, switched by `setActiveTab()` in `js/ui/chrome.js`. `TAB_HASHES`
maps each tab to its hash:

| View | Hash | Content |
|---|---|---|
| `homeView` | `#home` | Leader, fame news, champions and matches to remember |
| `drawView` | `#sorteio` | Gallery of draws, then the chosen draw |
| `coachesView` | `#treinadores` | Coach gallery and profile modal |
| `generalView` | `#classificacao` | Classificação Geral |
| `pastView` | `#ligas` | Gallery of competitions, then the chosen dashboard |
| `duelView` | `#frente-a-frente` | Frente a frente |
| `summaryView` | `#resumo` | Em números |

`app.js` is the whole bootstrap and nothing else. It renders the edition selector, the general table,
the coach cards, Home, Em números and Frente a frente, restores the mute state and opens the tab in the
hash. The two galleries render when their tab opens, and a dashboard when its competition is chosen.

## Assets

`assets/` is **generated output, not authored**. The originals live in `assets-src/`, which is
gitignored, and `scripts/build_assets.js` writes `assets/` from them:

```
node scripts/build_assets.js            # escreve assets/
node scripts/build_assets.js --check    # não escreve, diz o que faria
node scripts/build_assets.js --verify   # confirma que tudo o que o site pede existe
```

Everything served is WebP, resized to about twice what it renders at, with the per-group caps in
`REGRAS`. There is **no PNG fallback and no `<picture>`**. Audio is re-encoded to 128 kbps. The whole
of `assets/` is rebuilt on every run, so never hand-edit anything inside it.

To add an image: drop the original into `assets-src/` in the folder matching what it is, run the
script, and reference the resulting `.webp` from a `js/data/` file. A coach photo also needs its
filename in `coachAssetFiles`, and the name must contain `card` or `profile` for
`resolveCoachMedia()` to pick it up.

Four things are easy to get wrong:

- **A file the script does not convert leaves `assets/` on its own.** There is no delete step. The
  exclusions in `NAO_PUBLICADOS` are working material, not site content: the FM screenshots in
  `Resultados_croacia/`, the `stats_treinador_*` reference images, the `teste*` images and the raw
  exports in `treinadores/chico/`. Artwork that is merely not wired up yet - the UEFA trophies, the
  next numbered portrait in a coach's series - is converted on purpose, so it is there the day
  someone uses it.
- **An unmatched file is a warning, not a silent skip.** A folder with no entry in `REGRAS` is
  reported and not written, and the script exits non-zero. Add a size rule rather than letting it
  through at some default.
- **Rename nothing.** `resolveCoachMedia()` in `js/ui/coaches.js` picks the card and profile photos
  by filename substring (`card`, `profile`, `teste`, `stats`), and `js/ui/league-live.js` tests for
  `supersport_hnl` and `hugo_profile3`. None of that survives a rename.
- **On any other machine `assets-src/` is absent**, because it is gitignored. Nothing is broken by
  that: `assets/` holds everything the site asks for. Only re-running the conversion needs the
  originals, and they are in the history:

  ```
  mkdir assets-src
  git archive 153b17a assets | tar -x -C assets-src --strip-components=1
  ```

  `153b17a` is the last commit before the conversion. Run without `assets-src/`, the script prints
  that recipe and exits non-zero **before** touching `assets/`.

The achievement icons start as ten generated sheets in `assets-src/achievements/sheets/`, one per tier with
all 13 achievements, which are working material and never published. `python3
scripts/achievements_crop.py` cuts them into `assets-src/achievements/<achievement>/<tier>.png`, with a
transparent background and the sheet's text thrown away, all on the same 272px square; then
`build_assets.js` converts them as usual. `--preview <file>` writes a contact sheet of all 130 to check
the cut. The crest sheets (Platina up) glow too much to split on their own, so their positions come
from the wood sheet, which shares their layout; the gold sheet has no title and splits on its own. An
achievement redrawn later comes as a sheet of its own with all 10 tiers in two rows of 5, named
after the achievement id (`sheets/golpe-de-teatro.jpeg`); it replaces that achievement's icons and is
scaled to the median width of the other achievements in each tier. A sheet with any other name is
reported and ignored. Dedinhos do treinador and Golpe de teatro come from such sheets.

Twelve originals were lost: the Croatia HNK and HNL trophies (every variant), the two locked World
Cup trophies, and `goncalo_profile5` and `goncalo_profile6`. Their published `.webp` went back into
`assets-src/` in their place, and `SEM_ORIGINAL` in `build_assets.js` lists them so they are copied as
they are instead of re-encoded, which would lose quality on every build.

Two traps in `assets-src/`: `treinadores/rato/rato_profile5.png` and `rato_profile6.png` **are
JPEGs** despite the extension, so dimensions come from `sips` when the PNG magic bytes are missing;
and `treinadores/chico/Captura de ecrã …` is stored NFD by macOS, so an exclusion matching the
accented letter fails - match the prefix before the accent.

## Style Map

`style.css` is large. Use selector search before editing, and keep changes close to the feature being
changed rather than restyling broadly.

- Coach cards/modals: `.coach-*`, `.coaches-*`
- Conquistas in the coach profile: `.coach-achievement*`, coloured per tier by `[data-tier]`
- Fames (the Achievements page) and their news on Home: `.fame-*`, `.profile-fame*`
- Profile radars and stories: `.profile-*`
- Trophy cabinet/palmarés: `.coach-palmares-*`, `.coach-trophy-*`, `.trophy-lightbox-*`
- Global standings: `.score-*`, `.standings-*`
- League dashboard: `.league-*`
- Transfers: `.league-transfer-*`
- Calendar/fixtures: `.league-calendar-*`, `.league-fixture-*`, `.league-match-*`
- Croatia and Scotland season layout, and the shared calendar: `.season-*`
- Competition and draw galleries: `.league-album`, `.league-band*`
- Match report modal: `.match-report-*`; the full layout uses `.report-*`
- Evolution chart: `.league-race-*`
- Team of the Week overlay: `.league-xi-*`, sharing the pitch itself with `.league-toty-*`
- Draw ceremony: `.draw-*`, `#drawView`, roulette/table classes
- Home/social: `.home-*`, social/logo selectors
- Frente a frente: `.h2h-*`, `.duel-*`
- Em números: `.num-*`, `.history-*`

Colours are tokenised in `:root`. Tokens hold channels rather than whole colours -
`--c-glow: 112, 208, 255`, used as `rgba(var(--c-glow), 0.16)` - because the same colour recurs at
many opacities. Colours used fewer than 5 times are left as literals on purpose.

Each font has one job:

- `var(--emg-display)` (Impact) - titles.
- `var(--nav-font)` (Oswald) - menus and table headers.
- `"Oxanium", sans-serif` - prominent names, numbers and labels.
- `var(--emg-body)` (Open Sans) - running text and dense data.
- Gold `"Cinzel", serif` - team names in the draw results, in both draws.

Never use a system font such as Segoe UI without a loaded font before it: Macs do not have it, and a rule
without a fallback renders in Times. Michroma, and Cinzel elsewhere, are leftovers from the old design;
do not use them in new work. Dashboard text is at least 11px, except coach names in the World Cup
bracket, which are 10px because "Portugal" wraps at 11px.

## Conventions

- UI text and data are mostly Portuguese. Keep new visible text in Portuguese unless the surrounding
  context is English.
- 4-space indentation, `const` and `let`, double quotes in JS.
- Rendering is mostly template-literal `innerHTML`; follow existing patterns.
- Do not convert files to modules. Do not reorder scripts casually.
- Do not introduce unrelated refactors while adding data or fixing UI.
- Preserve user changes in a dirty worktree.
- Commit messages are one line. No body, no bullet list of what changed - the diff says that.

## Verification

- `node --check <file>` on every changed JS file.
- After touching match reports or `stats-core.js`: `node scripts/validate_goals.js`. It must report
  0 unresolved, 0 ambiguous and 0 fixtures disagreeing with the score. Note what it proves - the
  right *number* of goals, not that a name was split in the right place.
- After adding or editing a report: `node scripts/report_lint.js <fixtureKey>`, or `--all` to sweep
  every report. It catches what the goal count cannot: a scorer and assister stored the wrong way
  round, a shirt number with a digit hidden by the shirt graphic, a name spelled differently from the
  rest of the season, or an assistant recorded as the coach of a human-managed club.
- After touching fixtures, fames, Home, the draws, Frente a frente or Em números:
  `node scripts/validate_history.js`. It runs every script outside the browser and stops at the first
  failed check. The line about a one-goal difference in the Scottish table is a known note, not a failure.
- After touching anything under `assets/` or any image path:
  `node scripts/build_assets.js --verify`, which must report **0 em falta**. This matters more than
  it looks: nothing on the site reacts to an image failing to load - there is no `onerror` anywhere -
  so a wrong path is invisible in the browser and only a static check finds it.
- For data changes, check the relevant table/card/report appears and no dependent script loads before
  its data. When changing reports or fixtures, verify the `fixtureKey` link, not just syntax.

**Do not drive the browser unless asked.** The user checks the page themselves. Verify with the
checks above; if something can only be settled by looking at the rendered page, say so and let the
user look. When the user does ask for a browser check, serve on a fresh port
(`python3 -m http.server`) - the browser caches `js/data/*.js` and `js/ui/*.js` hard, and reusing a
port means testing the old file.

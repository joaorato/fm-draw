// Transforma uma transcrição em JSON de um relatório do FM num relatório do site.
//
// Corre com:
//     node scripts/report_build.js <transcricao.json>            # valida e imprime
//     node scripts/report_build.js <transcricao.json> --diff     # compara com o que está nos dados
//
// Porque é que existe: a transcrição à mão escrevia os golos como texto corrido,
// "71' W. Sule J. Pršir", sem separador entre marcador e assistente e sem dizer
// qual dos dois marcou. Isso obrigava a adivinhar onde parte o nome e deixava a
// ordem à mercê de como o FM desenha o ecrã — que espelha a coluna da direita.
// Aqui a transcrição diz `scorer` e `assist` por extenso, e o que sai já não
// depende de nenhuma heurística.
//
// O JSON de entrada:
//
// {
//   "date":    "Sábado 1 de Novembro de 2025",
//   "teams":   { "home": "Hajduk Split", "away": "HNK Gorica" },
//   "score":   { "home": 1, "away": 1 },
//   "stadium": "Poljud",
//   "weather": "Calmo",
//   "playerOfMatch": { "name": "Šimun Hrgović", "rating": "7,91" },
//   "coaches": { "home": "Gonzalo García", "away": "Miguel Cardoso" },
//   "lineups": {
//     "home": { "formation": "4-3-3 DM",
//               "rows": [[{ "number": "10", "name": "Livaja", "rating": "7,8",
//                           "pos": "AR", "goal": true }], ...] },
//     "away": { ... }
//   },
//   "events": {
//     "home": [{ "minute": "90+1", "scorer": "M. Livaja" }],
//     "away": [{ "minute": "71", "scorer": "W. Sule", "assist": "J. Pršir" }]
//   },
//   "stats": [["Posse", "59%", "41%"], ...]
// }
//
// `goal: true` nas linhas é a leitura das bolas desenhadas no campo, e tem de
// ser lida do campo e não do evento: é a segunda opinião que apanha uma troca
// entre marcador e assistente. Um evento pode ainda levar "penalty": true,
// "ownGoal": true, "sendOff": true ou "substitute": true - este último para um
// marcador que entrou do banco e cujo apelido também está no onze.

const fs = require("fs");
const path = require("path");
const { loadLeagueData } = require("./load-league-data");
const { parecemMesmoJogador } = require("./report_names");

const MESES = { Janeiro: "Jan", Fevereiro: "Fev", Março: "Mar", Abril: "Abr", Maio: "Mai",
    Junho: "Jun", Julho: "Jul", Agosto: "Ago", Setembro: "Set", Outubro: "Out",
    Novembro: "Nov", Dezembro: "Dez" };

const ROTULOS_STATS = ["Posse", "Remates", "Remates à Baliza", "xG", "PADPAD",
    "Oportunidades Flagrantes", "Cantos", "Passes Completados", "Cruzamentos Completados",
    "Faltas", "Cartões amarelos", "Cartões vermelhos", "Distância Percorrida", "Classificação Média"];

function stripDiacritics(text) {
    return String(text).normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function nameKey(name) {
    let tokens = stripDiacritics(String(name || "").trim()).split(/\s+/);
    if (tokens.length > 1 && /^\p{Lu}\.$/u.test(tokens[0])) tokens = tokens.slice(1);
    return tokens.join(" ").toLowerCase();
}

function surnameKey(name) {
    return nameKey(name).split(" ").pop() || "";
}

// "Sábado 1 de Novembro de 2025" -> { dia: "1", mes: "Nov", ano: "2025" }
function readDate(texto) {
    let m = String(texto || "").match(/(\d{1,2})\s+de\s+(\p{L}+)\s+de\s+(\d{4})/u);
    if (!m) return null;
    let mes = MESES[m[2]] || MESES[m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()];
    return mes ? { dia: m[1], mes, ano: m[3] } : null;
}

function jsString(value) {
    return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function eventoJs(evento) {
    if (evento.sendOff) return `sendOffEvent(${jsString(evento.minute)}, ${jsString(evento.player || evento.scorer)})`;
    let extras = [];
    if (evento.assist) extras.push(`assist: ${jsString(evento.assist)}`);
    if (evento.penalty) extras.push("penalty: true");
    if (evento.ownGoal) extras.push("ownGoal: true");
    let cauda = extras.length ? `, { ${extras.join(", ")} }` : "";
    return `goalEvent(${jsString(evento.minute)}, ${jsString(evento.scorer)}${cauda})`;
}

function jogadorJs(jogador) {
    let args = [jsString(jogador.number ?? ""), jsString(jogador.name),
        jsString(jogador.rating ?? ""), jsString(jogador.pos ?? "")];
    if (jogador.goal) args.push("true");
    return `reportPlayer(${args.join(", ")})`;
}

function validateShirtColors(colors) {
    if (colors === undefined) return;
    const validKeys = (obj, allowed) => obj && typeof obj === "object"
        && !Array.isArray(obj) && Object.keys(obj).length > 0
        && Object.keys(obj).every(key => allowed.includes(key));
    if (!validKeys(colors, ["home", "away"]) || Object.values(colors).some(side =>
        !validKeys(side, ["primary", "secondary", "keeper"])
        || Object.values(side).some(color => typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)))) {
        throw new Error("Invalid shirtColors: expected home/away with #RRGGBB values.");
    }
}

function validateReportExtras(t) {
    const charts = t.charts;
    const unit = n => Number.isFinite(n) && n >= 0 && n <= 1;
    const points = list => Array.isArray(list) && list.every(pair =>
        Array.isArray(pair) && pair.length === 2 && pair.every(unit));
    if (charts !== undefined) {
        if (!charts || charts.reviewed !== true || Object.keys(charts).some(key =>
            !["reviewed", "momentum", "xgPlot", "goalIcons"].includes(key))) {
            throw new Error("Use only reviewed chart geometry.");
        }
        if (charts.momentum !== undefined && (!Array.isArray(charts.momentum) || charts.momentum.length !== 18 ||
            !charts.momentum.every(n => n === null || Number.isFinite(n) && Math.abs(n) <= 1))) {
            throw new Error("Invalid momentum columns.");
        }
        if (charts.xgPlot !== undefined && (!charts.xgPlot || !["home","away"].every(side => {
            const list = charts.xgPlot[side];
            return points(list) && list.length >= 2 && list.every(([x,y],i) =>
                !i || x > list[i-1][0] && y >= list[i-1][1]);
        }))) throw new Error("Invalid normalized xG traces.");
        if (charts.goalIcons !== undefined && (!charts.xgPlot || !points(charts.goalIcons) ||
            charts.goalIcons.length !== Number(t.score.home) + Number(t.score.away))) {
            throw new Error("Check goal markers against the score.");
        }
    }
    if (t.shotMap !== undefined) {
        const map = t.shotMap;
        if (!map || !Object.keys(map).length || Object.keys(map).some(side =>
            !["home","away"].includes(side) || !map[side] || !Object.keys(map[side]).length ||
            Object.entries(map[side]).some(([key,value]) => !["target","saved","missed","blocked"].includes(key)
                || !Number.isInteger(value) || value < 0))) throw new Error("Invalid shot map.");
        for (const [side, shots] of Object.entries(map)) {
            const index = side === "home" ? 1 : 2;
            const value = label => Number(t.stats.find(row => row[0] === label)?.[index]);
            if (shots.target !== undefined && shots.target !== value("Remates à Baliza")) {
                throw new Error("Shots on target disagree with match stats.");
            }
            if ([shots.target,shots.missed,shots.blocked].every(Number.isInteger) &&
                shots.target + shots.missed + shots.blocked !== value("Remates")) {
                throw new Error("Shot map disagrees with total shots.");
            }
        }
    }
}

function relatorioJs(t, fixtureKey) {
    validateShirtColors(t.shirtColors);
    validateReportExtras(t);
    const extras = ["layout","shirtColors","charts","shotMap"].filter(key => t[key] !== undefined)
        .map(key => key + ": " + JSON.stringify(t[key]) + ",\n        ").join("");
    let lado = (side) => {
        let l = t.lineups[side];
        let linhas = l.rows.map((linha) => `                [${linha.map(jogadorJs).join(", ")}]`).join(",\n");
        return `reportFormation(${jsString(l.formation)}, [\n${linhas}\n            ])`;
    };
    let eventos = (side) => (t.events[side] || []).map(eventoJs).join(", ");
    let stats = t.stats.map(([r, c, f]) => `            [${jsString(r)}, ${jsString(c)}, ${jsString(f)}]`).join(",\n");

    return `    {
        fixtureKey: ${jsString(fixtureKey)},
        date: ${jsString(t.date)},
        stadium: ${jsString(t.stadium)},
        weather: ${jsString(t.weather)},
        playerOfMatch: ${jsString(t.playerOfMatch.name)},
        rating: ${jsString(t.playerOfMatch.rating)},
        coaches: { home: ${jsString(t.coaches.home)}, away: ${jsString(t.coaches.away)} },
        ${extras}formations: {
            home: ${lado("home")},
            away: ${lado("away")}
        },
        events: {
            home: [${eventos("home")}],
            away: [${eventos("away")}]
        },
        stats: reportStats([
${stats}
        ])
    }`;
}

function validar(t, dados, fixture) {
    let erros = [];
    let avisos = [];

    ["date", "teams", "score", "stadium", "weather", "playerOfMatch", "coaches", "lineups", "events", "stats"]
        .forEach((campo) => { if (t[campo] === undefined) erros.push(`falta o campo "${campo}"`); });
    if (erros.length) return { erros, avisos };

    if (!fixture) {
        erros.push(`não há nenhum jogo com esta data e estas equipas`
            + ` — um relatório cujo fixtureKey não bate certo é descartado em silêncio`);
        return { erros, avisos };
    }

    if (fixture.home !== t.teams.home || fixture.away !== t.teams.away) {
        erros.push(`equipas trocadas: o jogo é ${fixture.home} x ${fixture.away}`);
    }
    if (Number.isFinite(fixture.homeGoals)
        && (fixture.homeGoals !== t.score.home || fixture.awayGoals !== t.score.away)) {
        erros.push(`resultado ${t.score.home}-${t.score.away} contra `
            + `${fixture.homeGoals}-${fixture.awayGoals} na lista de jogos`);
    }

    let rotulos = t.stats.map((linha) => linha[0]);
    ROTULOS_STATS.forEach((rotulo) => {
        if (!rotulos.includes(rotulo)) avisos.push(`falta a estatística "${rotulo}"`);
    });

    let league = dados.leagues.find((l) => (l.fixtures || []).includes(fixture));
    let squads = league ? dados.buildSquadIndex(league) : null;

    ["home", "away"].forEach((side) => {
        let equipa = t.teams[side];
        let linha = t.lineups[side];
        if (!linha?.rows?.length) { erros.push(`falta o onze de ${equipa}`); return; }

        let jogadores = linha.rows.flat();
        if (jogadores.length !== 11) avisos.push(`${equipa} tem ${jogadores.length} jogadores, não 11`);

        let porNumero = new Map();
        jogadores.forEach((j) => {
            if (!j.number) return;
            if (!porNumero.has(j.number)) porNumero.set(j.number, []);
            porNumero.get(j.number).push(j.name);
        });
        porNumero.forEach((quem, numero) => {
            if (quem.length > 1) {
                erros.push(`${equipa} tem o número ${numero} em ${quem.join(" e ")}`
                    + ` — o desenho da camisola costuma tapar o primeiro dígito`);
            }
        });

        let defesas = linha.rows.slice(-2)[0]?.length;
        let primeiro = Number(String(linha.formation || "").match(/\d/)?.[0]);
        if (Number.isFinite(primeiro) && Number.isFinite(defesas) && primeiro !== defesas) {
            avisos.push(`${equipa}: a formação diz "${linha.formation}" mas a linha defensiva tem ${defesas}`);
        }

        let eventos = t.events[side] || [];
        let golos = eventos.filter((e) => !e.sendOff);
        let esperados = side === "home" ? t.score.home : t.score.away;
        if (golos.length !== esperados) {
            erros.push(`${equipa}: ${golos.length} golo(s) na lista de eventos para ${esperados} no resultado`);
        }

        // A bola no campo é a segunda leitura de quem marcou. Se ela e os eventos
        // discordarem, um dos dois foi lido mal - e é exatamente aqui que a troca
        // entre marcador e assistente se denuncia, antes de entrar nos dados.
        //
        // Os eventos escrevem "I. Tavares" onde o campo escreve "Iuri Tavares",
        // por isso compara-se pelo nome inteiro ou pelo apelido, como faz o
        // índice de planteis do stats-core.js.
        let mesmoJogador = (a, b) => nameKey(a) === nameKey(b) || surnameKey(a) === surnameKey(b);
        let comBola = jogadores.filter((j) => j.goal).map((j) => j.name);
        let golosMarcados = golos.filter((e) => !e.ownGoal);
        let marcadores = golosMarcados.map((e) => e.scorer);

        // Um suplente não tem camisola no campo e por isso nunca tem bola. Quando
        // partilha o apelido com um titular - o Slaven pôs dois Božić no mesmo jogo -
        // a comparação pelo apelido dá-o como titular e passa a exigir uma bola que
        // não pode existir. O "substitute": true na transcrição diz que aquele
        // marcador entrou do banco e desliga a exigência só para ele.
        let doBanco = new Set(golosMarcados.filter((e) => e.substitute).map((e) => e.scorer));

        comBola.forEach((quem) => {
            if (!marcadores.some((m) => mesmoJogador(m, quem))) {
                erros.push(`${equipa}: ${quem} tem bola no campo mas não marca em nenhum evento`);
            }
        });
        marcadores.forEach((quem) => {
            if (doBanco.has(quem)) return;
            let titular = jogadores.some((j) => mesmoJogador(j.name, quem));
            if (titular && !comBola.some((b) => mesmoJogador(b, quem))) {
                erros.push(`${equipa}: ${quem} marca num evento mas não tem bola no campo`);
            }
        });

        // Um jogador que marque num golo e assista noutro tem bola no campo com
        // toda a razão, por isso só conta quem apareça como assistente e não
        // marque nada.
        let assistentes = golos.map((e) => e.assist).filter(Boolean);
        assistentes.forEach((quem) => {
            if (comBola.some((b) => mesmoJogador(b, quem)) && !marcadores.some((m) => mesmoJogador(m, quem))) {
                erros.push(`${equipa}: ${quem} aparece só como assistente mas tem bola no campo`
                    + ` — é o sinal de que marcador e assistente estão trocados`);
            }
        });

        if (squads) {
            let squad = squads.get(equipa);
            [...marcadores, ...assistentes].forEach((quem) => {
                if (jogadores.some((j) => mesmoJogador(j.name, quem))) return;
                // O mesmo jogador do onze escrito de outra maneira no evento: o campo diz
                // "Edmilson Jr.", o evento "Edmilson Junior". Conta como dois nos rankings.
                let parecido = jogadores.find((j) => parecemMesmoJogador(j.name, quem));
                if (parecido) {
                    avisos.push(`${equipa}: "${quem}" parece ser "${parecido.name}" do onze`
                        + ` (n.º ${parecido.number ?? "?"}, ${parecido.pos ?? "?"})`
                        + ` - se for o mesmo jogador, escreve o mesmo nome no campo e no evento`);
                    return;
                }
                let conhecido = squad
                    && (squad.byName.has(nameKey(quem)) || squad.bySurname.has(surnameKey(quem)));
                if (!conhecido) avisos.push(`${equipa}: "${quem}" não é titular nem aparece noutro relatório`);
            });
        }

        // O mesmo jogador com outra grafia num relatório anterior: "Feras" num jogo e
        // "F. Al-Brikan" no seguinte. Passa pela auditoria de números como dois jogadores.
        let plantel = squads?.get(equipa);
        if (plantel) {
            jogadores.forEach((j) => {
                plantel.byName.forEach((nome) => {
                    if (nameKey(nome) === nameKey(j.name) || surnameKey(nome) === surnameKey(j.name)) return;
                    if (parecemMesmoJogador(j.name, nome)) {
                        avisos.push(`${equipa}: "${j.name}" parece ser o mesmo jogador que "${nome}"`
                            + ` de outro relatório - uniformiza a grafia`);
                    }
                });
            });
        }

        let entrada = (league?.tabela || []).find((l) => l.equipa === equipa);
        if (entrada?.jogador) {
            let habitual = new Map();
            (league.fixtures || []).forEach((f) => {
                ["home", "away"].forEach((s) => {
                    if (f[s] !== equipa || !f.report?.coaches?.[s]) return;
                    let c = f.report.coaches[s];
                    habitual.set(c, (habitual.get(c) || 0) + 1);
                });
            });
            let mais = [...habitual.entries()].sort((a, b) => b[1] - a[1])[0];
            if (mais && mais[0] !== t.coaches[side]) {
                avisos.push(`${equipa} é de um humano (${entrada.jogador}) e está com "${t.coaches[side]}",`
                    + ` quando o normal é "${mais[0]}" — o FM mostra o adjunto quando o treinador sai`);
            }
        }
    });

    return { erros, avisos };
}

function eventoTexto(evento) {
    if (evento.sendOff) return `${evento.minute}' ${evento.player || evento.scorer} (expulso)`;
    let cauda = [evento.assist ? `assist. ${evento.assist}` : "", evento.penalty ? "pen" : "",
        evento.ownGoal ? "a.g." : ""].filter(Boolean).join(", ");
    return `${evento.minute}' ${evento.scorer}${cauda ? ` (${cauda})` : ""}`;
}

function diff(t, fixture, dados) {
    let atual = fixture?.report;
    if (!atual) { console.log("Não há relatório nos dados para este jogo: tudo o que vem no JSON é novo."); return; }

    console.log(`\n=== diferenças para ${fixture.fixtureKey} ===`);
    let linhas = [];
    let comparar = (rotulo, antes, depois) => {
        if (String(antes ?? "") !== String(depois ?? "")) linhas.push(`  ${rotulo}\n    dados: ${antes}\n    JSON : ${depois}`);
    };
    comparar("estádio", atual.stadium, t.stadium);
    comparar("tempo", atual.weather, t.weather);
    comparar("homem do jogo", `${atual.playerOfMatch} ${atual.rating}`, `${t.playerOfMatch.name} ${t.playerOfMatch.rating}`);
    comparar("treinador casa", atual.coaches?.home, t.coaches.home);
    comparar("treinador fora", atual.coaches?.away, t.coaches.away);

    ["home", "away"].forEach((side) => {
        let formacaoAntes = atual.formations?.[side];
        let nomeAntes = typeof formacaoAntes === "object" ? formacaoAntes?.name : formacaoAntes;
        comparar(`formação ${side}`, nomeAntes, t.lineups[side].formation);

        let antesJogadores = new Map();
        (typeof formacaoAntes === "object" ? formacaoAntes.players || [] : []).flat()
            .forEach((j) => antesJogadores.set(nameKey(j.name), j));

        t.lineups[side].rows.flat().forEach((j) => {
            let velho = antesJogadores.get(nameKey(j.name));
            antesJogadores.delete(nameKey(j.name));
            if (!velho) { linhas.push(`  ${fixture[side]}: ${j.name} é novo na ficha`); return; }
            let mudou = [];
            if (String(velho.number ?? "") !== String(j.number ?? "")) mudou.push(`nº ${velho.number} -> ${j.number}`);
            if (String(velho.rating ?? "") !== String(j.rating ?? "")) mudou.push(`nota ${velho.rating} -> ${j.rating}`);
            if (String(velho.pos ?? "") !== String(j.pos ?? "")) mudou.push(`pos ${velho.pos} -> ${j.pos}`);
            if (!!velho.goal !== !!j.goal) mudou.push(`bola ${velho.goal ? "sim" : "não"} -> ${j.goal ? "sim" : "não"}`);
            if (mudou.length) linhas.push(`  ${fixture[side]}: ${j.name} — ${mudou.join(", ")}`);
        });
        antesJogadores.forEach((j) => linhas.push(`  ${fixture[side]}: ${j.name} deixou de aparecer na ficha`));

        let antes = (atual.events?.[side] || []).map((e) => {
            let p = dados.readGoalEvent(e);
            if (p.structured) return eventoTexto(e);
            let squad = dados.buildSquadIndex(dados.leagues.find((l) => (l.fixtures || []).includes(fixture))).get(fixture[side]);
            if (p.sendOff) return `${p.minute}' ${p.name} (expulso)`;
            if (p.ownGoal) return `${p.minute}' ${p.name} (a.g.)`;
            let { reading } = dados.splitScorerAndAssist(p.name, squad);
            return `${p.minute}' ${reading?.scorer ?? p.name}${reading?.assist ? ` (assist. ${reading.assist})` : ""}`;
        });
        let depois = (t.events[side] || []).map(eventoTexto);
        if (antes.join(" | ") !== depois.join(" | ")) {
            linhas.push(`  eventos ${side} (${fixture[side]})\n    dados: ${antes.join(" | ") || "—"}`
                + `\n    JSON : ${depois.join(" | ") || "—"}`);
        }
    });

    // As catorze linhas de estatística também entram no diff: sem isto, uma posse
    // ou um xG mal lidos passavam despercebidos e o --diff dizia "nenhuma".
    let statsAntes = new Map((atual.stats || []).map((linha) => [linha.label, linha]));
    (t.stats || []).forEach(([rotulo, casa, fora]) => {
        let velho = statsAntes.get(rotulo);
        statsAntes.delete(rotulo);
        if (!velho) { linhas.push(`  estatística "${rotulo}" é nova`); return; }
        if (String(velho.home) !== String(casa) || String(velho.away) !== String(fora)) {
            linhas.push(`  ${rotulo}\n    dados: ${velho.home} / ${velho.away}\n    JSON : ${casa} / ${fora}`);
        }
    });
    statsAntes.forEach((linha, rotulo) => linhas.push(`  estatística "${rotulo}" deixou de aparecer`));

    console.log(linhas.length ? linhas.join("\n") : "  nenhuma.");
}

// Escreve o relatório no ficheiro certo. Substituir um bloco que já existe é a
// operação normal; até aqui era feita à mão, com um script improvisado de cada
// vez, e partiu-se duas vezes — os ficheiros misturam `compactReport(...)` com
// objetos literais, e as duas formas fecham em sítios diferentes.
function acharBloco(texto, fixtureKey) {
    let i = texto.indexOf(`"${fixtureKey}"`);
    if (i < 0) return null;

    let aberturaObj = texto.lastIndexOf("\n    {", i);
    let aberturaCr = texto.lastIndexOf("\n    compactReport(", i);
    let usaCr = aberturaCr > aberturaObj;
    let inicio = (usaCr ? aberturaCr : aberturaObj) + 1;
    let [abre, fecha] = usaCr ? ["(", ")"] : ["{", "}"];

    let j = texto.indexOf(abre, inicio);
    let nivel = 0;
    while (j < texto.length) {
        if (texto[j] === abre) nivel++;
        else if (texto[j] === fecha && --nivel === 0) break;
        j++;
    }
    let fim = j + 1;
    if (texto[fim] === ",") fim++;
    return { inicio, fim };
}

// Enquanto o jogo ainda não tinha relatório, o placar em createLeagueMatch()
// ficava "-" e alguém tinha de o trocar à mão pelo resultado depois de este
// escrever o relatório — a mesma pessoa a escrever o mesmo número duas vezes
// a partir do mesmo ecrã, e a segunda vez é fácil de esquecer. Este relatório
// já traz o placar (`t.score`, para validar os golos contra ele); usa-se o
// mesmo aqui para acertar o jogo na lista, em vez de o deixar por conta de
// quem escreveu a transcrição.
//
// Os ficheiros de cada liga estão em `league.ficheiros` (leagues.js), por isso
// uma liga nova com relatórios não obriga a mexer neste script.

function escaparRegex(texto) {
    return String(texto).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function atualizarPlacarFixture(fixture, score, ficheirosFixtures) {
    let pasta = path.join(__dirname, "..", "js", "data");
    let re = new RegExp(
        `(createLeagueMatch\\(\\s*"[^"]*"\\s*,\\s*"[^"]*"\\s*,\\s*"${escaparRegex(fixture.date)}"`
        + `\\s*,\\s*"${escaparRegex(fixture.home)}"\\s*,\\s*)"-"(\\s*,\\s*"${escaparRegex(fixture.away)}")`
    );

    for (let nome of ficheirosFixtures) {
        let caminho = path.join(pasta, nome);
        if (!fs.existsSync(caminho)) continue;
        let texto = fs.readFileSync(caminho, "utf8");
        if (!re.test(texto)) continue;
        fs.writeFileSync(caminho, texto.replace(re, `$1${jsString(score)}$2`));
        return nome;
    }
    return null;
}

// O ficheiro dos relatórios da liga: `league.ficheiros.relatorios`, relativo a js/data/.
function ficheiroRelatorios(league) {
    let relativo = league?.ficheiros?.relatorios;
    return relativo ? path.posix.join("js/data", relativo) : null;
}

function escrever(t, fixtureKey, ficheiroPadrao, destinoPedido) {
    let destinoBase = destinoPedido || ficheiroPadrao;
    if (!destinoBase) {
        throw new Error("esta liga não declara `ficheiros.relatorios` em leagues.js:"
            + " junta --para <ficheiro> para dizer onde pôr o relatório");
    }
    let pastaRelatorios = path.join(__dirname, "..", path.dirname(destinoBase));
    // O nome do ficheiro sem a extensão serve de prefixo: se o relatório for
    // partido em vários (croatia-reports-2.js), a procura tem de os apanhar a
    // todos. Se não apanhar, um relatório que já existe cai no ramo do relatório
    // novo e é acrescentado outra vez — fica lá duas vezes e o wiring guarda o último.
    let prefixo = path.basename(destinoBase, ".js");
    let ficheiros = fs.existsSync(pastaRelatorios)
        ? fs.readdirSync(pastaRelatorios).filter((f) => f.startsWith(prefixo) && f.endsWith(".js"))
        : [];
    let bloco = relatorioJs(t, fixtureKey);

    let alvo = ficheiros.find((f) => fs.readFileSync(path.join(pastaRelatorios, f), "utf8").includes(`"${fixtureKey}"`));
    if (alvo) {
        let caminho = path.join(pastaRelatorios, alvo);
        let texto = fs.readFileSync(caminho, "utf8");
        let sitio = acharBloco(texto, fixtureKey);
        fs.writeFileSync(caminho, texto.slice(0, sitio.inicio) + bloco + "," + texto.slice(sitio.fim));
        return { ficheiro: path.posix.join(path.posix.dirname(destinoBase), alvo), novo: false };
    }

    let destino = destinoBase;
    let caminho = path.join(__dirname, "..", destino);
    if (!fs.existsSync(caminho)) {
        throw new Error(`é um relatório novo e ${destino} não existe:`
            + " junta --para <ficheiro> para dizer onde pô-lo");
    }
    let texto = fs.readFileSync(caminho, "utf8");
    let fecho = texto.lastIndexOf("\n];");
    if (fecho < 0) throw new Error(`não encontrei o fim do array em ${destino}`);
    let antes = texto.slice(0, fecho);
    // Num array ainda vazio ("= [") o primeiro bloco não leva vírgula atrás:
    // `[,` seria um buraco no array e o wiring cairia ao ler `undefined.fixtureKey`.
    let virgula = /[,\[]$/.test(antes.trimEnd()) ? "" : ",";
    fs.writeFileSync(caminho, antes + virgula + "\n" + bloco + texto.slice(fecho));
    return { ficheiro: destino, novo: true };
}

function prepareReportLayout(t, archived) {
    if (!archived) {
        t.layout = "full";
        return;
    }
    t.layout = archived.layout;
    for (const key of ["shirtColors","charts","shotMap"]) {
        if (archived.layout !== "full" || t[key] === undefined) t[key] = archived[key];
    }
}

function main() {
    let caminho = process.argv[2];
    if (!caminho) {
        console.error("Uso: node scripts/report_build.js <transcricao.json> [--diff] [--write [--para <ficheiro>]]");
        process.exit(2);
    }

    let t = JSON.parse(fs.readFileSync(path.resolve(caminho), "utf8"));
    let dados = loadLeagueData();

    let data = readDate(t.date);
    // A chave não se constrói a partir da data por extenso: o createFixtureKey()
    // do site escreve o ano 2025 a não ser que o jogo traga `year`, e as chaves
    // da Croácia dizem 2025 mesmo nos jogos de 2026, por isso um "28 de Fevereiro
    // de 2026" daria uma chave que não existe. Procura-se o jogo pelo dia, mês e
    // equipas, e usa-se a chave que ele já tem. Um jogo que declare o ano
    // (o Mundial) também tem de bater com o da transcrição.
    let liga = null;
    let fixture = data && t.teams
        ? dados.leagues.flatMap((l) => (l.fixtures || []).map((f) => [l, f])).find(([, f]) =>
            f.home === t.teams.home
            && f.away === t.teams.away
            && String(f.date || "").trim() === `${Number(data.dia)} ${data.mes}`
            && (!f.year || String(f.year) === data.ano))
        : null;
    if (fixture) [liga, fixture] = fixture;

    let fixtureKey = fixture?.fixtureKey || null;
    let ficheiroPadrao = ficheiroRelatorios(liga);

    // Never backfill archived reports or drop saved colours on correction.
    prepareReportLayout(t, fixture?.report);
    validateShirtColors(t.shirtColors);
    validateReportExtras(t);
    let { erros, avisos } = validar(t, dados, fixture);

    console.log(`fixtureKey: ${fixtureKey || "(não consegui construir — verifica a data)"}`);
    erros.forEach((linha) => console.log(`  ERRO  ${linha}`));
    avisos.forEach((linha) => console.log(`  AVISO ${linha}`));
    if (!erros.length && !avisos.length) console.log("  sem reparos.");

    if (process.argv.includes("--diff")) diff(t, fixture, dados);

    if (erros.length) {
        console.error("\nNão escrevo o relatório com erros por resolver.");
        process.exit(1);
    }

    if (!process.argv.includes("--write")) {
        console.log(`\n--- relatório para colar no ${ficheiroPadrao || "ficheiro de relatórios da liga"} ---\n`);
        console.log(relatorioJs(t, fixtureKey) + ",");
        return;
    }

    let destino = process.argv[process.argv.indexOf("--para") + 1];
    let { ficheiro, novo } = escrever(t, fixtureKey, ficheiroPadrao, process.argv.includes("--para") ? destino : null);
    console.log(`\n${novo ? "acrescentado a" : "substituído em"} ${ficheiro}`);

    if (!Number.isFinite(fixture.homeGoals)) {
        let placar = `${t.score.home}-${t.score.away}`;
        let ficheirosFixtures = liga.ficheiros?.fixtures ? [liga.ficheiros.fixtures] : [];
        let alvo = atualizarPlacarFixture(fixture, placar, ficheirosFixtures);
        if (alvo) console.log(`placar ${placar} colocado em js/data/${alvo}`);
        else console.log(`\n  AVISO não encontrei a chamada createLeagueMatch deste jogo para lhe pôr o placar ${placar}`
            + ` — acerta-o à mão em ${ficheirosFixtures.map((f) => `js/data/${f}`).join(" ou ") || "no ficheiro de jogos da liga"}`);
    }
}

if (require.main === module) main();
module.exports = { prepareReportLayout, relatorioJs };

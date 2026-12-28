// Approved historical snapshot. Undiscovered rules remain private.
const coachFameCatalog = [
    {"id":"dinamarca-o-saque-de-valhala","name":"O Saque de Valhala","level":2,"description":"Vencer todos os jogos fora numa época completa com pelo menos 12 deslocações.","earned":{},"season":1},
    {"id":"dinamarca-a-saga-de-ragnar","name":"A Saga de Ragnar","level":2,"description":"Com o mesmo clube, terminar na metade inferior na primeira época, no pódio na segunda e ser campeão na terceira.","earned":{},"season":3},
    {"id":"dinamarca-o-imperio-de-knud","name":"O Império de Knud","level":2,"description":"Ser tricampeão com o mesmo clube e terminar pelo menos uma dessas épocas sem perder.","earned":{},"season":3},
    {"id":"dinamarca-o-muro-de-danevirke","name":"O Muro de Danevirke","level":1,"description":"Passar seis jornadas consecutivas sem sofrer um golo.","earned":{},"season":1},
    {"id":"dinamarca-o-imposto-do-rei","name":"O Imposto do Rei","level":1,"description":"Somar pelo menos quatro pontos contra cada uma das três equipas do pódio final, terminando fora dele.","earned":{},"season":1},
    {"id":"dinamarca-sem-tempo-para-o-funeral","name":"Sem Tempo para o Funeral","level":1,"description":"Ganhar três jogos na mesma época depois de estar a perder aos 75 minutos.","earned":{},"season":1},
    {"id":"dinamarca-hamlet-no-banco","name":"Hamlet no Banco","level":1,"description":"Empatar quatro jogos consecutivos por 1–1. Ganhar ou perder? Fica para a semana.","earned":{},"season":1},
    {"id":"dinamarca-o-rei-sem-coroa","name":"O Rei sem Coroa","level":1,"description":"Terminar duas épocas consecutivas em segundo, a três pontos ou menos do campeão em ambas.","earned":{},"season":2},
    {"id":"dinamarca-o-machado-de-dois-gumes","name":"O Machado de Dois Gumes","level":1,"description":"Numa época, marcar mais golos do que qualquer outra equipa. Na seguinte, sofrer mais do que qualquer outra.","earned":{},"season":2},
    {"id":"dinamarca-harald-blatand-todos-emparelhados","name":"Harald Blåtand · Todos Emparelhados","level":1,"description":"Vencer pelo menos uma vez cada um dos outros treinadores EMG que completaram as três épocas, com um mínimo de cinco adversários distintos.","earned":{},"season":3},
    {"id":"dinamarca-a-maldicao-de-loki","name":"A Maldição de Loki","level":1,"description":"Perder pontos após os 75 minutos em pelo menos cinco jogos de cada uma das três épocas.","earned":{},"season":3},
    {"id":"dinamarca-a-pilhagem-de-domingo","name":"A Pilhagem de Domingo","level":0,"description":"Ganhar três jogos seguidos fora. O barco volta carregado.","earned":{},"season":1},
    {"id":"dinamarca-o-dracar-ficou-sem-remos","name":"O Dracar Ficou sem Remos","level":0,"description":"Perder quatro jogos seguidos fora e não marcar em pelo menos três deles.","earned":{},"season":1},
    {"id":"dinamarca-a-pequena-sereia","name":"A Pequena Sereia","level":0,"description":"Ter pelo menos 60% de posse e zero remates à baliza em dois jogos da época. Cantou, cantou e nada.","earned":{},"season":1},
    {"id":"secretas-o-trauma-nacional","name":"O trauma nacional","level":2,"description":"Sofrer pelo menos nove golos numa final internacional.","earned":{"painatal":"Portugal 3–9 Inglaterra"}},
    {"id":"secretas-nove-para-a-historia","name":"Nove para a história","level":2,"description":"Marcar nove ou mais golos numa final internacional.","earned":{"chico":"Portugal 3–9 Inglaterra"}},
    {"id":"croacia-a-epoca-perfeita","name":"A época perfeita","level":2,"description":"Ser campeão sem perder um único jogo.","earned":{}},
    {"id":"croacia-sem-direito-a-replica","name":"Sem direito a réplica","level":2,"description":"Ser campeão com pelo menos dez pontos de avanço e marcar pelo menos 2,6 golos por jogo.","earned":{"goncalo":"HNK Rijeka · 1.º · 82 pts · 97–47 · 4 derrotas em 36"}},
    {"id":"croacia-o-golpe-de-estado","name":"O golpe de Estado","level":2,"description":"Ser campeão com uma equipa prevista para a metade inferior da tabela.","earned":{}},
    {"id":"croacia-o-ultimo-reduto","name":"O último reduto","level":2,"description":"Terminar no pódio e sofrer no máximo um golo por cada dois jogos.","earned":{}},
    {"id":"croacia-cem-anos-de-perdao","name":"Cem anos de perdão","level":2,"description":"Marcar pelo menos 100 golos e terminar com um saldo de +60 ou mais.","earned":{}},
    {"id":"croacia-o-museu-dos-horrores","name":"O museu dos horrores","level":2,"description":"Terminar em último, sofrer pelo menos 100 golos e perder pelo menos 75% dos jogos.","earned":{}},
    {"id":"escocia-a-epoca-perfeita","name":"A época perfeita","level":2,"description":"Ser campeão sem perder um único jogo.","earned":{}},
    {"id":"escocia-sem-direito-a-replica","name":"Sem direito a réplica","level":2,"description":"Ser campeão com pelo menos dez pontos de avanço e marcar pelo menos 2,6 golos por jogo.","earned":{}},
    {"id":"escocia-o-golpe-de-estado","name":"O golpe de Estado","level":2,"description":"Ser campeão com uma equipa prevista para a metade inferior da tabela.","earned":{}},
    {"id":"escocia-o-ultimo-reduto","name":"O último reduto","level":2,"description":"Terminar no pódio e sofrer no máximo um golo por cada dois jogos.","earned":{}},
    {"id":"escocia-cem-anos-de-perdao","name":"Cem anos de perdão","level":2,"description":"Marcar pelo menos 100 golos e terminar com um saldo de +60 ou mais.","earned":{}},
    {"id":"escocia-o-museu-dos-horrores","name":"O museu dos horrores","level":2,"description":"Terminar em último, sofrer pelo menos 100 golos e perder pelo menos 75% dos jogos.","earned":{"painatal":"Livingston · 12.º · 17 pts · 41–101 · 29 derrotas em 38"}},
    {"id":"croacia-tres-e-o-minimo","name":"Três é o mínimo","level":1,"description":"Jogos com pelo menos três golos marcados · ≥ 15","earned":{"goncalo":"16"}},
    {"id":"croacia-passaporte-carimbado","name":"Passaporte carimbado","level":1,"description":"Pontos conquistados fora, em 18 jogos · ≥ 32","earned":{"goncalo":"40"}},
    {"id":"croacia-cacador-de-gigantes","name":"Caçador de gigantes","level":1,"description":"Pontos em 12 jogos contra os três adversários mais fortes na previsão inicial · ≥ 20","earned":{"goncalo":"27"}},
    {"id":"croacia-ate-ao-ultimo-apito","name":"Até ao último apito","level":1,"description":"Saldo de pontos entre os 75 minutos e o fim dos jogos · ≥ 8","earned":{}},
    {"id":"croacia-contra-as-previsoes","name":"Contra as previsões","level":1,"description":"Lugares acima da previsão inicial na classificação final · ≥ 4","earned":{"cardoso":"4"}},
    {"id":"croacia-o-discurso-do-intervalo","name":"O discurso do intervalo","level":1,"description":"Jogos em que perdia ao intervalo e acabou a pontuar · ≥ 5","earned":{}},
    {"id":"croacia-vitoria-tardia","name":"Vitória tardia","level":1,"description":"Vitórias em jogos que não estava a ganhar aos 75 minutos · ≥ 4","earned":{}},
    {"id":"croacia-portas-abertas","name":"Portas abertas","level":1,"description":"Jogos com três ou mais golos sofridos · ≥ 16","earned":{"painatal":"17"}},
    {"id":"croacia-o-apagao-final","name":"O apagão final","level":1,"description":"Derrotas quando não estava a perder aos 75 minutos · ≥ 5","earned":{}},
    {"id":"croacia-dias-de-tempestade","name":"Dias de tempestade","level":1,"description":"Derrotas por três ou mais golos · ≥ 8","earned":{"painatal":"9"}},
    {"id":"croacia-o-rei-do-0-0","name":"O rei do 0–0","level":1,"description":"Empates sem golos · ≥ 5","earned":{}},
    {"id":"croacia-bilhete-bem-pago","name":"Bilhete bem pago","level":1,"description":"Jogos com pelo menos cinco golos no total · ≥ 14","earned":{"nabais":"15"}},
    {"id":"croacia-fechou-a-loja","name":"Fechou a loja","level":1,"description":"Percentagem de vitórias quando marcou primeiro · ≥ 85","earned":{"gamy":"85,71"}},
    {"id":"croacia-reacao-em-cadeia","name":"Reação em cadeia","level":1,"description":"Pontos por jogo quando sofreu primeiro · ≥ 1","earned":{"goncalo":"1,8"}},
    {"id":"croacia-luvas-brancas","name":"Luvas brancas","level":1,"description":"Faltas cometidas por jogo · ≤ 9","earned":{"nabais":"8,64"}},
    {"id":"croacia-fortaleza","name":"Fortaleza","level":1,"description":"Vitórias em 18 jogos em casa · ≥ 14","earned":{}},
    {"id":"croacia-queda-livre","name":"Queda livre","level":1,"description":"Lugares face à previsão inicial · ≤ -4","earned":{"painatal":"-5"}},
    {"id":"croacia-quarto-de-hora-fatal","name":"Quarto de hora fatal","level":1,"description":"Saldo de pontos entre os 75 minutos e o fim dos jogos · ≤ -9","earned":{"chico":"-9"}},
    {"id":"croacia-a-bola-queima","name":"A bola queima","level":1,"description":"Posse média de bola, em percentagem · ≤ 40","earned":{"cardoso":"35,94"}},
    {"id":"escocia-contra-as-previsoes","name":"Contra as previsões","level":1,"description":"Lugares acima da previsão inicial na classificação final · ≥ 4","earned":{"nabais":6}},
    {"id":"escocia-queda-livre","name":"Queda livre","level":1,"description":"Lugares face à previsão inicial · ≤ -4","earned":{"cardoso":-4}},
    {"id":"mundial-o-conquistador","name":"O Conquistador","level":1,"description":"Vencer o Mundial.","earned":{"chico":"Inglaterra"}},
    {"id":"mundial-maquina-de-guerra","name":"Máquina de guerra","level":1,"description":"Marcar pelo menos 20 golos no torneio.","earned":{"goncalo":"Brasil","chico":"Inglaterra","painatal":"Portugal"}},
    {"id":"mundial-passeio-na-fase-de-grupos","name":"Passeio na fase de grupos","level":1,"description":"Vencer os três jogos do grupo.","earned":{"goncalo":"Brasil","painatal":"Portugal"}},
    {"id":"mundial-especialista-em-eliminatorias","name":"Especialista em eliminatórias","level":1,"description":"Passar quatro eliminatórias consecutivas.","earned":{"chico":"Inglaterra","painatal":"Portugal"}},
    {"id":"mundial-renascido-das-cinzas","name":"Renascido das Cinzas","level":1,"description":"Perder na estreia e chegar à final.","earned":{"chico":"Inglaterra"}},
    {"id":"mundial-carrasco-da-emg","name":"Carrasco da EMG","level":1,"description":"Eliminar pelo menos dois treinadores EMG.","earned":{"chico":"Inglaterra"}},
    {"id":"mundial-arrasador","name":"Arrasador","level":1,"description":"Vencer um jogo por cinco ou mais golos de diferença.","earned":{"chico":"Inglaterra","painatal":"Portugal"}},
    {"id":"mundial-colapso-nacional","name":"Colapso nacional","level":1,"description":"Perder por cinco ou mais golos de diferença.","earned":{"rato":"Alemanha","painatal":"Portugal"}},
    {"id":"mundial-promessa-falhada","name":"Promessa falhada","level":1,"description":"Vencer os três jogos do grupo e cair na primeira eliminatória.","earned":{}},
    {"id":"mundial-quase-imortal","name":"Quase imortal","level":1,"description":"Chegar invicto à final e perdê-la.","earned":{"painatal":"Portugal"}},
    {"id":"mundial-defesa-em-teletrabalho","name":"Defesa em Teletrabalho","level":1,"description":"Sofrer sete ou mais golos num só jogo.","earned":{"painatal":"Portugal"}},
    {"id":"mundial-cardiologista-oficial","name":"Cardiologista oficial","level":1,"description":"Vencer três eliminatórias pela margem mínima.","earned":{}},
    {"id":"mundial-so-faltou-o-guarda-redes","name":"Só faltou o guarda-redes","level":1,"description":"Sofrer quatro ou mais golos e passar a eliminatória.","earned":{"hugo":"França"}},
    {"id":"mundial-o-importante-e-participar","name":"O importante é participar","level":1,"description":"Terminar sem marcar qualquer golo.","earned":{}},
    {"id":"mundial-isto-nao-e-futebol-e-tenis","name":"Isto não é futebol, é ténis","level":1,"description":"Participar num jogo com dez ou mais golos.","earned":{"chico":"Inglaterra","painatal":"Portugal"}},
    {"id":"mundial-rei-dos-penaltis","name":"Rei dos penáltis","level":1,"description":"Passar pelo menos duas eliminatórias nos penáltis.","earned":{}},
    {"id":"secretas-cinco-sem-resposta","name":"Cinco sem resposta","level":1,"description":"Ganhar fora por cinco ou mais golos sem sofrer, em competições de clubes.","earned":{"painatal":"Tomislav (DA) 0–5 NK Lokomotiva","goncalo":"Dundee Utd 0–5 Aberdeen","cardoso":"Dundee Utd 0–5 Hearts"}},
    {"id":"secretas-sem-bola-sem-medo","name":"Sem bola, sem medo","level":1,"description":"Ganhar por dois ou mais golos com 30% de posse ou menos.","earned":{"nabais":"NK Varaždin 4–1 NK Osijek","cardoso":"NK Lokomotiva 0–4 HNK Gorica"}},
    {"id":"secretas-linha-de-montagem","name":"Linha de montagem","level":1,"description":"Marcar quatro ou mais golos com tantos remates à baliza como golos.","earned":{"cardoso":"HNK Gorica 5–1 NK Varaždin"}},
    {"id":"secretas-o-xg-pediu-revisao","name":"O xG pediu revisão","level":1,"description":"Vencer e marcar pelo menos quatro golos acima do xG.","earned":{"chico":"Portugal 3–9 Inglaterra","goncalo":"HNK Rijeka 8–3 Hajduk Split"}},
    {"id":"secretas-ferguson-time","name":"Ferguson Time","level":1,"description":"Marcar duas vezes nos descontos da segunda parte e vencer.","earned":{"gamy":"Espanha 3–1 Cabo Verde"}},
    {"id":"secretas-cinco-por-menos-de-dois","name":"Cinco por menos de dois","level":1,"description":"Vencer por cinco ou mais golos de diferença com menos de 2,00 xG.","earned":{"chico":"Alemanha 0–5 Inglaterra"}},
    {"id":"croacia-porta-blindada","name":"Porta blindada","level":0,"description":"Jogos sem sofrer golos · ≥ 9","earned":{"gamy":"9","cardoso":"9"}},
    {"id":"croacia-polvora-molhada","name":"Pólvora molhada","level":0,"description":"Jogos sem marcar · ≥ 10","earned":{"rato":"10","painatal":"10"}},
    {"id":"croacia-intervalo-para-esquecer","name":"Intervalo para esquecer","level":0,"description":"Jogos em que vencia ao intervalo e não ganhou · ≥ 4","earned":{"rato":"4","chico":"4","cardoso":"4"}},
    {"id":"croacia-casa-assombrada","name":"Casa assombrada","level":0,"description":"Derrotas em 18 jogos em casa · ≥ 10","earned":{"chico":"10","painatal":"11"}},
    {"id":"croacia-paz-armada","name":"Paz armada","level":0,"description":"Empates com dois ou mais golos de cada lado · ≥ 3","earned":{"goncalo":"3","nabais":"3","painatal":"3"}},
    {"id":"croacia-so-vim-pelo-ponto","name":"Só vim pelo ponto","level":0,"description":"Empates · ≥ 12","earned":{"chico":"12","cardoso":"12"}},
    {"id":"croacia-um-chega","name":"Um chega","level":0,"description":"Vitórias por 1–0 · ≥ 3","earned":{"gamy":"3","cardoso":"3"}},
    {"id":"croacia-marcas-tu-marco-eu","name":"Marcas tu, marco eu","level":0,"description":"Jogos em que ambas as equipas marcaram · ≥ 26","earned":{"goncalo":"27","chico":"26","nabais":"26"}},
    {"id":"croacia-ja-tinham-saido-do-estadio","name":"Já tinham saído do estádio","level":0,"description":"Jogos em que marcou aos 90 minutos ou nos descontos finais · ≥ 4","earned":{"goncalo":"7"}},
    {"id":"croacia-ja-estava-no-autocarro","name":"Já estava no autocarro","level":0,"description":"Jogos em que sofreu aos 90 minutos ou nos descontos finais · ≥ 5","earned":{"rato":"6","painatal":"5"}},
    {"id":"croacia-a-justa","name":"À justa","level":0,"description":"Vitórias pela margem mínima · ≥ 6","earned":{"gamy":"6"}},
    {"id":"croacia-aquecimento-de-45-minutos","name":"Aquecimento de 45 minutos","level":0,"description":"Jogos empatados ao intervalo · ≥ 13","earned":{"chico":"13","hugo":"14"}},
    {"id":"croacia-morreu-na-praia","name":"Morreu na praia","level":0,"description":"Derrotas pela margem mínima · ≥ 7","earned":{"hugo":"7"}},
    {"id":"croacia-primeiro-a-chegar","name":"Primeiro a chegar","level":0,"description":"Jogos em que abriu o marcador · ≥ 21","earned":{"goncalo":"26","gamy":"21"}},
    {"id":"croacia-a-bola-e-minha","name":"A bola é minha","level":0,"description":"Posse média de bola, em percentagem · ≥ 55","earned":{"goncalo":"55,86","gamy":"56,42"}},
    {"id":"croacia-fugiu-entre-os-dedos","name":"Fugiu entre os dedos","level":0,"description":"Jogos que vencia aos 75 minutos e não ganhou · ≥ 3","earned":{"chico":"3","painatal":"3","cardoso":"3"}},
    {"id":"croacia-vantagem-de-papel","name":"Vantagem de papel","level":0,"description":"Percentagem de vitórias quando marcou primeiro · ≤ 40","earned":{"chico":"30,77"}},
    {"id":"mundial-muralha-internacional","name":"Muralha internacional","level":0,"description":"Terminar pelo menos três jogos sem sofrer golos.","earned":{"goncalo":"Brasil"}},
    {"id":"mundial-sangue-frio","name":"Sangue frio","level":0,"description":"Passar uma eliminatória nos penáltis.","earned":{"hugo":"França"}},
    {"id":"mundial-turista-internacional","name":"Turista internacional","level":0,"description":"Sair na fase de grupos sem vencer um jogo.","earned":{"nabais":"Estados Unidos"}},
    {"id":"mundial-ultimo-voo-para-casa","name":"Último voo para casa","level":0,"description":"Terminar em último no grupo.","earned":{"nabais":"Estados Unidos"}},
    {"id":"mundial-pesadelo-defensivo","name":"Pesadelo defensivo","level":0,"description":"Sofrer pelo menos 12 golos no torneio.","earned":{"rato":"Alemanha","painatal":"Portugal"}},
    {"id":"mundial-a-maldicao-dos-penaltis","name":"A maldição dos penáltis","level":0,"description":"Ser eliminado num desempate por penáltis.","earned":{}},
    {"id":"mundial-despedida-amarga","name":"Despedida amarga","level":0,"description":"Perder os dois últimos jogos do torneio no tempo de jogo.","earned":{"rato":"Alemanha"}},
    {"id":"mundial-check-in-e-check-out","name":"Check-in e check-out","level":0,"description":"Sair na primeira eliminatória.","earned":{"gamy":"Espanha"}},
    {"id":"mundial-o-diplomata","name":"O diplomata","level":0,"description":"Empatar pelo menos duas vezes na fase de grupos.","earned":{"nabais":"Estados Unidos"}},
    {"id":"mundial-a-medalha-de-chocolate","name":"A medalha de chocolate","level":0,"description":"Terminar em quarto lugar.","earned":{"rato":"Alemanha"}}
];
// Explicitly approved articles only. Match dates and publication dates are independent.
const publishedFames = [
    {
        id: JSON.stringify(["secretas-o-trauma-nacional", "painatal", "fm26", "mundial", "Mundial 2026", "2026-07-19-portugal-inglaterra"]),
        ruleId: "secretas-o-trauma-nacional", coachId: "painatal", edition: "fm26",
        competition: "mundial", event: "2026-07-19-portugal-inglaterra", publishedAt: "2026-12-27T15:49:13Z",
        title: "O Trauma Nacional", headline: "Painatal e o Trauma Nacional",
        dateline: "Mundial 2026 · 19 jul", evidence: "Portugal 3–9 Inglaterra",
        paragraphs: [
            "Sete jogos, sete vitórias. A Portugal faltava só uma para levantar a taça. Depois chegou Bellingham.",
            "Até aos 22 minutos, a final estava empatada a um. Aos 29, Bellingham já tinha um hat-trick e a Inglaterra de Chico ganhava por 4–1. Rafael Leão ainda bisou, mas o último golo português já só fez o 3–7.",
            "Chico levou a taça. Painatal estreou um achievement lendário que ninguém queria descobrir. O Trauma Nacional fica reservado a quem sofrer pelo menos nove golos numa final internacional."
        ]
    },
    {
        id: JSON.stringify(["secretas-nove-para-a-historia", "chico", "fm26", "mundial", "Mundial 2026", "2026-07-19-portugal-inglaterra"]),
        ruleId: "secretas-nove-para-a-historia", coachId: "chico", edition: "fm26",
        competition: "mundial", event: "2026-07-19-portugal-inglaterra", publishedAt: "2026-12-27T15:49:13Z",
        title: "Nove para a história", headline: "Chico · Nove para a história",
        dateline: "Mundial 2026 · 19 jul", evidence: "Portugal 3–9 Inglaterra",
        paragraphs: [
            "Aos três minutos, Gordon abriu o marcador. Portugal ainda empatou, mas Bellingham respondeu com três golos em sete minutos.",
            "A Inglaterra chegou ao intervalo a ganhar por 4–2. Na segunda parte, Palmer, Gordon, Saka e Rogers, por duas vezes, completaram uma final de doze golos.",
            "Chico estreou «Nove para a história». Para lhe fazer companhia, o próximo treinador terá de marcar pelo menos nove golos numa final internacional."
        ]
    }
];

function activeFameNews(edition, now = Date.now(), records = publishedFames) {
    const active = new Map();
    for (const record of records) {
        const rule = publicFameRules.find(item => item.id === record.ruleId);
        const published = Date.parse(record.publishedAt);
        const hours = rule?.level === 2 ? 168 : rule?.level === 1 ? 72 : 0;
        if (!record.id || (edition !== "all" && record.edition !== edition) || record.revoked ||
            !Number.isFinite(published) || published > now || now >= published + hours * 3600000 ||
            !Object.hasOwn(rule.earned, record.coachId)) continue;
        const coach = coachProfiles.find(item => item.id === record.coachId);
        if (coach) active.set(record.id, { record, coach, rule, published });
    }
    return [...active.values()].sort((a, b) => b.published - a.published ||
        b.rule.level - a.rule.level);
}

function evaluateTableFames(league) {
    const table = league.tabela;
    const runnerUp = table.find(row => row.pos === 2);
    const results = [];
    for (const team of table) {
        const coach = coachProfiles.find(item => item.nome === team.jogador);
        if (!coach || !(team.j > 0)) continue;
        const champion = team.pos === 1;
        const change = team.prevista - team.pos;
        const matches = {
            "a-epoca-perfeita": champion && team.d === 0,
            "sem-direito-a-replica": champion && team.pts - runnerUp?.pts >= 10 && team.gm / team.j >= 2.6,
            "o-golpe-de-estado": champion && team.prevista > table.length / 2,
            "o-ultimo-reduto": team.pos <= 3 && team.gs * 2 <= team.j,
            "cem-anos-de-perdao": team.gm >= 100 && team.gm - team.gs >= 60,
            "o-museu-dos-horrores": team.pos === table.length && team.gs >= 100 && team.d * 4 >= team.j * 3,
            "contra-as-previsoes": change >= 4,
            "queda-livre": change <= -4
        };
        for (const [key, earned] of Object.entries(matches)) {
            if (!earned) continue;
            const evidence = key === "contra-as-previsoes" || key === "queda-livre" ? String(change)
                : `${team.equipa} · ${team.pos}.º · ${team.pts} pts · ${team.gm}–${team.gs} · ${team.d} derrotas em ${team.j}`;
            results.push({ key, coachId: coach.id, evidence, provisional: league.status !== "completed" });
        }
    }
    return results;
}

const coachPhotoFrames = {
    "assets/treinadores/goncalo/zepjobes_taca.webp": [
        125,
        60
    ],
    "assets/treinadores/goncalo/goncalo_profile.webp": [
        200,
        50
    ],
    "assets/treinadores/goncalo/goncalo_profile2.webp": [
        124,
        50
    ],
    "assets/treinadores/goncalo/goncalo_profile3.webp": [
        100,
        50
    ],
    "assets/treinadores/goncalo/goncalo_profile4.webp": [
        335,
        50
    ],
    "assets/treinadores/goncalo/goncalo_profile5.webp": [
        100,
        50,
        82
    ],
    "assets/treinadores/goncalo/goncalo_profile6.webp": [
        220,
        54
    ],
    "assets/treinadores/goncalo/zeprijeka2_profile.webp": [
        230,
        50
    ],
    "assets/treinadores/rato/rato_profile.webp": [
        365,
        50
    ],
    "assets/treinadores/rato/rato_profile2.webp": [
        140,
        59
    ],
    "assets/treinadores/rato/rato_profile5.webp": [
        125,
        50
    ],
    "assets/treinadores/rato/rato_profile6.webp": [
        123,
        48
    ],
    "assets/treinadores/chico/chico_profile.webp": [
        117,
        50
    ],
    "assets/treinadores/chico/chico_profile2.webp": [
        112,
        50,
        83
    ],
    "assets/treinadores/chico/chico_profile3.webp": [
        122,
        50
    ],
    "assets/treinadores/nabais/nabais_profile_png.webp": [
        100,
        50,
        74
    ],
    "assets/treinadores/nabais/nabais_profile1.webp": [
        350,
        50
    ],
    "assets/treinadores/nabais/nabais_profile2.webp": [
        100,
        50,
        76
    ],
    "assets/treinadores/gamy/gamy_profile.webp": [
        100,
        50
    ],
    "assets/treinadores/gamy/gamy_profile2.webp": [
        135,
        50
    ],
    "assets/treinadores/gamy/gamy_profile3.webp": [
        100,
        50
    ],
    "assets/treinadores/gamy/gamy_profile4.webp": [
        100,
        50
    ],
    "assets/treinadores/painatal/painatal_profile.webp": [
        350,
        50
    ],
    "assets/treinadores/painatal/painatal_profile1.webp": [
        100,
        50,
        91
    ],
    "assets/treinadores/painatal/painatal_profile2.webp": [
        100,
        50
    ],
    "assets/treinadores/painatal/painatal_profile3.webp": [
        100,
        50,
        85
    ],
    "assets/treinadores/cardoso/cardoso_profile.webp": [
        100,
        50,
        91
    ],
    "assets/treinadores/cardoso/cardoso2_profile.webp": [
        100,
        50,
        81
    ],
    "assets/treinadores/cardoso/cardoso_profile4.webp": [
        135,
        50
    ],
    "assets/treinadores/cardoso/cardoso_profile5.webp": [
        140,
        50
    ],
    "assets/treinadores/hugo/hugo_profile.webp": [
        100,
        50
    ],
    "assets/treinadores/hugo/hugo_profile2.webp": [
        100,
        50
    ],
    "assets/treinadores/hugo/hugo_profile3.webp": [
        115,
        50
    ],
    "assets/treinadores/hugo/hugo_profile4.webp": [
        179,
        50
    ],
    "assets/treinadores/hugo/hugo_profile5.webp": [
        100,
        50
    ]
};

// Championship reports only. Each axis uses its own eligible observations.
const radarLabels = [
    ["Criação", "xG a favor por jogo"], ["Precisão", "Remates à baliza / remates", "%"],
    ["Proteção", "xG contra por jogo", "", -1], ["Poucas faltas", "Faltas por jogo", "", -1],
    ["Passe", "Média de passes completados", "%"], ["Posse", "Posse média", "%"],
    ["Iniciativa", "Marca primeiro", "%"], ["Vantagem", "Vence após marcar primeiro", "%"],
    ["Reação", "Pontos por jogo após sofrer primeiro"], ["Fora", "Pontos por jogo fora"],
    ["Favoritos", "Pontos por jogo contra os três adversários mais bem cotados"],
    ["Reta final", "Saldo de pontos após os 75 minutos"]
];

function radarMinute(value) {
    const parts = String(value).match(/^(\d+)(?:\+(\d+))?/);
    return parts ? Number(parts[1]) * 1000 + Number(parts[2] || 0) : NaN;
}

function readTeamRadar(league, team) {
    const games = league.fixtures.filter(f => league.golos.isLeagueMatch(f) &&
        [f.home, f.away].includes(team.equipa) && getFixtureOutcome(f, team.equipa));
    const favorites = league.tabela.filter(t => t !== team && Number.isFinite(t.prevista))
        .sort((a, b) => a.prevista - b.prevista).slice(0, 3).map(t => t.equipa);
    const sums = radarLabels.map(() => [0, 0]);
    const add = (i, value, denominator = 1) => {
        if (Number.isFinite(value) && denominator > 0) {
            sums[i][0] += value;
            sums[i][1] += denominator;
        }
    };
    const points = diff => diff > 0 ? 3 : diff === 0 ? 1 : 0;
    for (const f of games) {
        const home = f.home === team.equipa;
        const side = home ? "home" : "away";
        const other = home ? "away" : "home";
        const pts = points((home ? 1 : -1) * (f.homeGoals - f.awayGoals));
        if (!home) add(9, pts);
        if (favorites.length === 3 && favorites.includes(f[other])) add(10, pts);
        if (!f.report) continue;
        const stat = (label, key = side) => parseFloat(String(f.report.stats?.find(r => r.label === label)?.[key]).replace(",", "."));
        add(0, stat("xG"));
        add(1, stat("Remates à Baliza") * 100, stat("Remates"));
        add(2, stat("xG", other));
        add(3, stat("Faltas"));
        add(4, stat("Passes Completados"));
        add(5, stat("Posse"));
        const events = [side, other].flatMap((key, index) => (f.report.events?.[key] || [])
            .map(readGoalEvent).filter(e => !e.sendOff)
            .map(e => ({ time: radarMinute(e.minute), diff: index ? -1 : 1 })))
            .sort((a, b) => a.time - b.time);
        if (events.length !== f.homeGoals + f.awayGoals || events.some(e => !Number.isFinite(e.time))) continue;
        const before = events.reduce((n, e) => n + (e.time <= 75000 ? e.diff : 0), 0);
        add(11, pts - points(before));
        if (events.some(e => e.time === events[0].time && e.diff !== events[0].diff)) continue;
        const scored = events[0]?.diff === 1;
        add(6, scored ? 100 : 0);
        if (scored) add(7, pts === 3 ? 100 : 0);
        if (events[0]?.diff === -1) add(8, pts);
    }
    const values = sums.map(([total, n], i) => n ? (i === 11 ? total : total / n) : null);
    return { team, games: games.length, values, samples: sums.map(s => s[1]), scores: [] };
}

function buildTeamRadars(league) {
    const rows = league.tabela.filter(t => t.jogador && coachProfiles.some(coach => coach.nome === t.jogador))
        .map(t => readTeamRadar(league, t)).filter(row => row.games);
    const means = radarLabels.map((label, i) => {
        const values = rows.map(r => r.values[i]).filter(Number.isFinite);
        if (!values.length) return null;
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const sd = Math.sqrt(values.reduce((acc, n) => acc + (n - mean) ** 2, 0) / values.length);
        for (const row of rows) {
            if (!Number.isFinite(row.values[i])) continue;
            const z = sd > 1e-10 ? (row.values[i] - mean) / sd : 0;
            row.scores[i] = Math.min(100, Math.max(0, 50 + 15 * (label[3] || 1) * z));
        }
        return mean;
    });
    return { rows, means };
}

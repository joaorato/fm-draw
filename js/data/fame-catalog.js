// Historical IDs remain stable for published news and offline comparisons.
const fameAdditions = [];
function defineFames(scope, level, rows) {
    for (const [key, name, description, season, story] of rows) {
        fameAdditions.push({ id: scope + "-" + key, name, description, level, season, story, earned: {} });
    }
}
defineFames("mundial", 0, [
    ["duelo", "Duelo EMG", "Eliminar um treinador EMG no Mundial. Ao segundo, vale Carrasco da EMG em vez deste Feito."],
    ["missao", "Missão cumprida", "Chegar aos dezasseis avos de final."],
    ["dezasseis", "Entre os dezasseis", "Chegar aos oitavos de final."],
    ["oito", "Entre os oito melhores", "Chegar aos quartos de final."],
    ["sempre", "Sempre a faturar", "Marcar em todos os jogos do torneio, num mínimo de três."],
    ["resposta", "Resposta imediata", "Sofrer primeiro e vencer sem recorrer a penáltis."]
]);
defineFames("mundial", 1, [
    ["sem-penaltis", "Sem ir à marca", "Vencer três eliminatórias consecutivas sem recorrer ao desempate por penáltis."],
    ["elite", "Elite mundial", "Terminar em terceiro ou quarto lugar."],
    ["finalista", "A um passo da glória", "Ser vice-campeão mundial."],
    ["marcha", "Marcha imparável", "Somar cinco jogos consecutivos sem perder antes dos penáltis."]
]);
const worldMilestones = ["missao", "dezasseis", "oito", "elite", "finalista", "o-conquistador"].map(key => "mundial-" + key);

defineFames("hnl", 0, [
    ["palacio", "O porteiro de Diocleciano", "Não sofrer golos numa deslocação ao Hajduk Split.", null,
        "O palácio do imperador Diocleciano, construído entre os séculos III e IV, faz parte do centro histórico de Split. Nesta visita, ficaste tu com as chaves."]
]);
defineFames("hnl", 1, [
    ["adriatico", "Pirata do Adriático", "Vencer o Rijeka e o Hajduk Split na mesma época.", null,
        "Rijeka e Hajduk disputam o dérbi do Adriático. Para este saque precisas de bater os dois rivais na mesma época."]
]);
defineFames("universal", 0, [
    ["seis", "Não era preciso tanto", "Marcar pelo menos seis golos num jogo."],
    ["tres", "Três golos não chegam", "Perder apesar de marcar pelo menos três golos."],
    ["invicto", "O incorruptível", "Passar dez jogos consecutivos sem perder."],
    ["maquina", "A máquina não para", "Marcar em doze jogos seguidos."],
    ["turista", "Turista indesejado", "Ganhar três deslocações seguidas."],
    ["casa", "Mais valia ficar em casa", "Perder quatro deslocações seguidas e ficar em branco em pelo menos três."],
    ["balneario", "A defesa ficou no balneário", "Sofrer dois golos nos primeiros dez minutos."],
    ["posse", "Posse para inglês ver", "Ter pelo menos 60% de posse e zero remates à baliza em dois jogos."],
    ["autocarro", "Estacionou o autocarro", "Vencer com 30% de posse ou menos."],
    ["sorte", "Chama-lhe sorte", "Vencer três jogos com menos de 1 xG em cada um."],
    ["baliza", "A baliza estava fechada", "Ficar em branco em três jogos com pelo menos 1,5 xG."],
    ["relvado", "A culpa é do relvado", "Perder com pelo menos 1,5 xG e o dobro do xG adversário."]
]);
defineFames("universal", 1, [
    ["imposto", "O imposto do rei", "Acabar fora do pódio e somar pelo menos metade dos pontos possíveis contra cada um dos três primeiros."],
    ["funeral", "Sem tempo para o funeral", "Vencer três jogos em que perdia aos 75 minutos."],
    ["empate", "O empate soube a vitória", "Empatar depois de estar a perder por dois ou mais aos 75 minutos."],
    ["bancada", "Treinador de bancada", "Vencer com um jogador expulso na primeira parte."],
    ["automatico", "Modo automático", "Ganhar cinco jogos consecutivos."],
    ["passar", "Proibido passar", "Não sofrer golos em cinco jogos consecutivos."],
    ["filme", "Preso no mesmo filme", "Empatar três jogos consecutivos por 1–1."],
    ["futebol", "O futebol morreu", "Vencer cinco jogos com menos de 40% de posse."],
    ["amigo", "O guarda-redes é meu amigo", "Ganhar três jogos sem sofrer, enfrentando pelo menos cinco remates à baliza em cada um."],
    ["eficiencia", "Eficiência alemã", "Vencer com três ou mais golos e tantos remates à baliza como golos."],
    ["vinganca", "A vingança serve-se fria", "Perder por três ou mais contra um treinador EMG e vencer o reencontro por margem igual ou maior."]
]);
defineFames("universal", 2, [
    ["territorios", "Conquistador de territórios", "Ganhar todos os jogos fora numa época completa com pelo menos doze deslocações."],
    ["invenciveis", "Os Invencíveis", "Acabar invicto sem ser campeão."],
    ["simples", "O futebol é simples", "Marcar em todos os jogos do campeonato."],
    ["remontada", "A remontada impossível", "Vencer depois de estar a perder por três golos."],
    ["milagre", "O milagre da última jornada", "Ser campeão entrando na última jornada em terceiro ou pior."],
    ["exterminador", "O exterminador", "Vencer todos os outros treinadores EMG em casa e fora, com pelo menos cinco adversários."],
    ["festas", "Estraga-festas", "Vencer na última jornada o líder EMG e tirar-lhe o título."]
]);
defineFames("carreira", 0, [
    ["dobradinha", "A dobradinha", "Ganhar o campeonato e a taça na mesma época."],
    ["besta", "A besta negra", "Ganhar dez jogos de liga ao mesmo treinador EMG."],
    ["trauma", "Trauma permanente", "Passar dez jogos de liga seguidos sem vencer o mesmo treinador EMG."]
]);
defineFames("carreira", 1, [
    ["coroa", "O rei sem coroa", "Terminar duas épocas seguidas em segundo a três pontos ou menos do campeão."],
    ["machado", "O machado de dois gumes", "Ter o melhor ataque e, na época seguinte, a pior defesa, ambos isolados."],
    ["tacas", "O rei das taças", "Ganhar três taças nacionais."],
    ["segundo", "O eterno segundo", "Ser vice-campeão três vezes."],
    ["roda", "A roda da fortuna", "Descer de divisão e ser campeão na época seguinte."],
    ["mercenario", "O mercenário", "Ser campeão por três clubes diferentes."]
]);
defineFames("carreira", 2, [
    ["passaporte", "Passaporte europeu", "Ser campeão em três países europeus."],
    ["especialista", "O especialista em milagres", "Ganhar dois campeonatos com equipas previstas fora do pódio."],
    ["tres", "Não há duas sem três", "Ganhar três campeonatos consecutivos."]
]);
defineFames("dinamarca", 0, [
    ["saque", "O primeiro saque", "Ganhar em casa do FC Copenhaga ou do FC Midtjylland."],
    ["valhala", "Passagem para Valhala", "Chegar ao grupo do título com previsão inicial na metade inferior."],
    ["barco", "O barco salva-vidas", "Garantir a manutenção depois de entrar na segunda fase em zona de descida."],
    ["thor", "O martelo de Thor", "Marcar pelo menos quatro golos ao FC Copenhaga ou ao FC Midtjylland."],
    ["asgard", "A porta de Asgard", "Entrar nos seis primeiros na jornada 22 vindo de fora do top seis."],
    ["midgard", "O senhor de Midgard", "Terminar em sétimo com pelo menos dez pontos sobre o oitavo."]
]);
defineFames("dinamarca", 1, [
    ["banquete", "O banquete de Valhala", "Ganhar aos cinco adversários do grupo do título na segunda fase."],
    ["ponte", "A ponte de Bifröst", "Subir pelo menos três lugares no grupo do título."],
    ["revolta", "A revolta dos pequenos", "Com previsão na metade inferior, acabar acima do FC Copenhaga e do FC Midtjylland."],
    ["inverno", "O inverno de Fimbul", "Passar os dez jogos da segunda fase sem perder."],
    ["preco", "O preço da coroa", "Liderar à jornada 22 e à jornada 31 e perder o título na última."],
    ["vinganca", "A vingança de Thor", "Perder duas vezes com o mesmo clube na fase regular e vencê-lo duas vezes na segunda fase."],
    ["viking", "O último viking", "Ser campeão na terceira época sem pódios nas duas anteriores.", 3]
]);
defineFames("dinamarca", 2, [
    ["ragnarok", "O Ragnarök", "Ser campeão depois de entrar na segunda fase em sexto."],
    ["queda", "A queda dos deuses", "Ganhar todos os jogos contra FC Copenhaga e FC Midtjylland, num mínimo de quatro."],
    ["arvore", "A ascensão de Yggdrasil", "Passar de sétimo a campeão na época seguinte com o mesmo clube.", 2]
]);
defineFames("mundial", 0, [
    ["montanha", "A montanha pariu um rato", "Ficar uma fase abaixo da expectativa inicial."],
    ["rezar", "Foi preciso rezar", "Eliminar nos penáltis uma seleção pelo menos três escalões abaixo."]
]);
defineFames("mundial", 1, [
    ["bronze", "Antes bronze do que nada", "Vencer o jogo de atribuição do terceiro lugar."],
    ["matador", "Matador de favoritos", "Eliminar uma seleção de escalão superior. A partir de três escalões vale David contra Golias."],
    ["gigantes", "Entre os gigantes", "Chegar às meias-finais fora do top 8 do ranking FIFA."],
    ["prometeram", "Prometeram o mundo", "Ficar duas ou três fases abaixo da expectativa inicial."],
    ["ranking", "O ranking é uma sugestão", "Perder contra uma seleção pelo menos três escalões abaixo, salvo quando o mesmo jogo dá O gigante caiu."]
]);
defineFames("mundial", 2, [
    ["david", "David contra Golias", "Eliminar uma seleção pelo menos três escalões acima."],
    ["historia", "A história não estava escrita", "Ser campeão mundial fora do top 10 do ranking FIFA."],
    ["fraude", "A fraude do século", "Ficar pelo menos quatro fases abaixo da expectativa inicial."],
    ["gigante-caiu", "O gigante caiu", "Ser eliminado por uma seleção pelo menos quatro escalões abaixo."]
]);
defineFames("universal", 0, [
    ["oraculo", "O oráculo do FM", "Terminar exatamente na posição prevista."],
    ["jornais", "Não leram os jornais", "Superar a previsão em dois ou três lugares sem receber um Feito mais específico pela classificação."],
    ["robin", "O Robin dos Bosques", "Vencer o primeiro previsto e perder contra o último previsto na mesma liga."],
    ["razao", "O FM tinha razão", "Estar previsto em último e terminar em último."],
    ["minimo", "Era só fazer o mínimo", "Ficar dois ou três lugares abaixo da previsão sem um Infortúnio de classificação mais específico."],
    ["cliente", "O cliente tem sempre razão", "Perder pelo menos duas vezes contra o último previsto."]
]);
defineFames("universal", 1, [
    ["jornalista", "O jornalista foi despedido", "Estar previsto em último e terminar acima do último quarto da tabela."],
    ["intruso", "O intruso", "Chegar ao pódio com previsão na metade inferior. O título tem um Feito próprio."],
    ["usurpador", "O usurpador", "Ser campeão com previsão de segundo ou terceiro lugar."],
    ["imprensa", "O pesadelo da imprensa", "Com previsão na metade inferior, vencer cada um dos três favoritos pelo menos uma vez."],
    ["dinheiro", "O dinheiro não joga", "Ser favorito ao título e terminar fora do pódio sem descer de divisão."],
    ["projeto", "O projeto era a longo prazo", "Descer de divisão com previsão na metade superior, fora do pódio."]
]);
defineFames("universal", 2, [
    ["invertida", "A profecia invertida", "Ser campeão com a equipa prevista em último."],
    ["plantel", "O melhor plantel da segunda divisão", "Descer de divisão com uma equipa prevista no pódio."]
]);
defineFames("dinamarca", 1, [
    ["destino", "O destino escreve-se à mão", "Superar a previsão em cada uma das três épocas.", 3],
    ["exilio", "O exílio de Odin", "Estar previsto no pódio e ficar fora do grupo do título à jornada 22.", 1],
    ["abandono", "Os deuses abandonaram-nos", "Terminar abaixo da previsão em cada uma das três épocas.", 3]
]);
defineFames("dinamarca", 2, [
    ["nornas", "A profecia das Nornas", "Terminar exatamente na posição prevista nas três épocas.", 3]
]);
const unluckyKeys = new Set((
    "montanha rezar prometeram ranking fraude gigante-caiu razao minimo cliente dinheiro projeto plantel exilio abandono " +
    "polvora-molhada portas-abertas dias-de-tempestade morreu-na-praia casa-assombrada intervalo-para-esquecer ja-estava-no-autocarro fugiu-entre-os-dedos vantagem-de-papel queda-livre o-apagao-final quarto-de-hora-fatal o-museu-dos-horrores " +
    "tres casa balneario baliza relvado trauma machado preco a-maldicao-de-loki o-trauma-nacional " +
    "turista-internacional ultimo-voo-para-casa pesadelo-defensivo a-maldicao-dos-penaltis despedida-amarga check-in-e-check-out a-medalha-de-chocolate colapso-nacional promessa-falhada defesa-em-teletrabalho o-importante-e-participar"
).split(" "));
const commonLeagueKeys = new Set("tres-e-o-minimo portas-abertas dias-de-tempestade bilhete-bem-pago o-rei-do-0-0 luvas-brancas a-bola-queima".split(" "));
// Keep the origins separate from the criteria, including for reviewed legacy IDs.
const danishFameStories = {
    destino: "Nas sagas nórdicas, até os heróis têm um destino traçado. Durante três campanhas, reescreveste o teu.",
    exilio: "Odin governa Asgard, a morada dos deuses. Tinhas lugar reservado entre os grandes e acabaste a disputar a manutenção entre os mortais.",
    abandono: "Três campanhas, três previsões falhadas. Ao terceiro inverno, até os deuses deixaram de atender as tuas preces.",
    nornas: "Na mitologia nórdica, as Nornas tecem o destino. Três épocas, três previsões, três destinos cumpridos. O Football Manager sabia de tudo.",
    saque: "O saque era o espólio de uma incursão viking. Aqui, o tesouro são os três pontos trazidos do terreno de um dos gigantes.",
    valhala: "Na mitologia nórdica, Odin recebia em Valhala guerreiros escolhidos entre os mortos em combate. A tua equipa entrou na elite contra todas as previsões.",
    barco: "Os navios vikings de pouco calado conseguiam navegar em águas pouco profundas. A tua equipa também escapou por pouco à descida.",
    thor: "Mjölnir é o martelo de Thor, inimigo dos gigantes. Cada golo é uma martelada num dos dois gigantes da liga.",
    asgard: "Asgard é a morada fortificada dos deuses. A última jornada da fase regular é a derradeira oportunidade de passar os portões.",
    midgard: "Midgard é o mundo dos humanos. Enquanto os deuses disputam o título, o sétimo classificado reina sobre os mortais.",
    banquete: "Em Valhala, os guerreiros de Odin combatiam de dia e festejavam à noite. Venceste todos os rivais à mesa do grupo do título.",
    ponte: "Bifröst é a ponte do arco-íris que liga o mundo dos humanos ao dos deuses. Nesta travessia, subiste pelo menos três lugares.",
    revolta: "Os dois favoritos fazem de gigantes nesta saga. Quem começou entre os pequenos acabou por olhar para ambos de cima.",
    inverno: "Na mitologia nórdica, o Fimbulvetr é um inverno de três anos sem verão. Aqui, a provação dura dez jornadas sem uma derrota.",
    preco: "A coroa representa o poder de um rei. Lideraste nas duas etapas decisivas e perdeste o trono no último dia.",
    vinganca: "Na lenda do martelo roubado, Thor recupera Mjölnir e vira o jogo contra os gigantes. Também tu acertaste contas na segunda fase.",
    viking: "É o último capítulo da campanha dinamarquesa. Depois de duas épocas fora do pódio, o teu primeiro lugar de honra é o trono.",
    ragnarok: "O Ragnarök anuncia a queda de vários deuses e o nascimento de um novo mundo. O último dos seis tornou-se campeão.",
    queda: "No Ragnarök caem até deuses como Odin e Thor. Aqui, os dois grandes da liga caíram em todos os confrontos contigo.",
    arvore: "Yggdrasil é a árvore que liga os mundos da mitologia nórdica. Com o mesmo clube, subiste do grupo de manutenção ao topo da liga.",
    "a-saga-de-ragnar": "As sagas contam as aventuras do lendário Ragnar Lothbrok. A tua saga tem três capítulos com o mesmo clube, da metade inferior até ao título.",
    "o-imperio-de-knud": "Knud, o Grande, reinou sobre Inglaterra, Dinamarca e Noruega. A cada um dos três reinos corresponde um título com o mesmo clube.",
    "harald-blatand-todos-emparelhados": "O rei Harald Blåtand inspirou o nome Bluetooth. Para completar o emparelhamento, tens de vencer cada rival elegível.",
    "a-maldicao-de-loki": "Loki é conhecido pelos seus enganos na mitologia nórdica. A partida repete-se durante três épocas quando os pontos escapam nos minutos finais."
};

const retainedDanishRules = ["a-saga-de-ragnar", "o-imperio-de-knud", "harald-blatand-todos-emparelhados", "a-maldicao-de-loki"];
const gameFameKeys = ["arrasador", "isto-nao-e-futebol-e-tenis", "resposta", "colapso-nacional", "defesa-em-teletrabalho"];
const fameRules = [...coachFameCatalog.filter(r => !r.id.startsWith("dinamarca-") || retainedDanishRules.includes(r.id.slice(10))), ...fameAdditions].map(rule => {
    const key = rule.id.slice(rule.id.indexOf("-") + 1);
    const universal = rule.id.startsWith("croacia-");
    const level = universal && commonLeagueKeys.has(key) ? 0 : rule.level;
    const unlucky = key === "tres" ? rule.id === "universal-tres" : unluckyKeys.has(key);
    const group = universal ? "universal" : gameFameKeys.includes(key) ? "jogo" : rule.id.split("-")[0];
    const story = group === "dinamarca" ? danishFameStories[key] : rule.story;
    return { ...rule, level, unlucky, group, story };
});

// Counting rules use the original 36-match season as reference. Rates and records stay fixed.
function leagueFameThreshold(value, rounds) {
    return Math.ceil(value * rounds / 36);
}

function danishFameDescription(rule) {
    const key = rule.id.slice("croacia-".length);
    if (key === "cacador-de-gigantes") return "Somar pelo menos 5/3 pontos por jogo contra os três adversários mais fortes na previsão inicial.";
    const fixed = ["contra-as-previsoes", "queda-livre", "ate-ao-ultimo-apito", "quarto-de-hora-fatal", "fechou-a-loja",
        "reacao-em-cadeia", "luvas-brancas", "a-bola-queima", "a-bola-e-minha", "vantagem-de-papel"];
    if (fixed.includes(key)) return rule.description;
    return rule.description.replace("18 jogos", "16 jogos").replace(/≥ (\d+)$/, (_, n) => "≥ " + leagueFameThreshold(Number(n), 32));
}

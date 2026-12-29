// Resultado do sorteio dos grupos do Mundial. Enquanto WORLDCUP_DRAW_COMPLETED
// for false a aba corre a cerimónia; depois do sorteio cola-se aqui o que o
// botão "Copiar resultado" põe na área de transferência e passa-se a true, tal
// como o DRAW_COMPLETED do sorteio da Croácia em js/ui/draw.js.
const WORLDCUP_DRAW_COMPLETED = true;

const worldCupDrawResults = [
    { jogador: "Cardoso", grupo: "C", equipa: "Marrocos", codigo: "MAR", bandeira: "assets/flags/mundial/morocco-flag-footylogos.svg" },
    { jogador: "Nabais", grupo: "D", equipa: "Estados Unidos", codigo: "USA", bandeira: "assets/flags/mundial/usa-flag-footylogos.svg" },
    { jogador: "Rato", grupo: "E", equipa: "Alemanha", codigo: "GER", bandeira: "assets/flags/mundial/germany-flag-footylogos.svg" },
    { jogador: "Gamy", grupo: "H", equipa: "Espanha", codigo: "ESP", bandeira: "assets/flags/mundial/spain-flag-footylogos.svg" },
    { jogador: "Hugo", grupo: "I", equipa: "França", codigo: "FRA", bandeira: "assets/flags/mundial/france-flag-footylogos.svg" },
    { jogador: "Gonçalo", grupo: "C", equipa: "Brasil", codigo: "BRA", bandeira: "assets/flags/mundial/brazil-flag-footylogos.svg" },
    { jogador: "Painatal", grupo: "K", equipa: "Portugal", codigo: "POR", bandeira: "assets/flags/mundial/portugal-flag-footylogos.svg" },
    { jogador: "Chico", grupo: "L", equipa: "Inglaterra", codigo: "ENG", bandeira: "assets/flags/mundial/england-flag-footylogos.svg" }
];

// Jogadores que saíram no sorteio mas não vão jogar o Mundial. O sorteio fica
// como foi (a aba Sorteios continua a mostrá-lo); só a aba Ligas os ignora, e a
// seleção deles passa a jogar sem dono.
const worldCupDesistentes = ["Cardoso"];

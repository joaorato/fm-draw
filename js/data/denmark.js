// Keep the preseason out of leagues until the official pairings are published.
const denmark = {
    id: "dinamarca",
    countryId: "dinamarca",
    editionId: "fm27",
    seasonNumber: 1,
    nome: "Liga Dinamarquesa",
    logo: "assets/logos/teams/dinamarca/superliga-denmark-satin-silver-footylogos.svg",
    cupLogo: "assets/logos/teams/dinamarca/danish-cup-gold-footylogos.svg",
    clubs: [
        ["AC Horsens", "ac-horsens", "#ffdd00"],
        ["AGF Aarhus", "agf-aarhus", "#eef3ff"],
        ["Brøndby IF", "brondby-if", "#ffd52e"],
        ["FC Copenhaga", "fc-copenhagen", "#2155ad", false],
        ["FC Midtjylland", "fc-midtjylland", "#e41e32", false],
        ["FC Nordsjælland", "fc-nordsjaelland", "#f95338"],
        ["Lyngby BK", "lyngby-bk", "#4272d5"],
        ["Odense BK", "odense-boldklub-ob", "#278de5"],
        ["Randers FC", "randers-fc", "#86c8f4", true, "gold"],
        ["Silkeborg IF", "silkeborg-if", "#d61230"],
        ["Sønderjyske", "sonderjyske", "#77dced"],
        ["Viborg FF", "viborg-ff", "#189a5a"]
    ].map(([nome, slug, cor, eligible = true, variant = "logo"]) => ({
        nome, cor, eligible, img: "assets/logos/teams/dinamarca/" + slug + "-" + variant + "-footylogos.svg"
    })),
    // Official entries in ceremony order: { coachId, club }.
    results: []
};

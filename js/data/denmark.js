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
        ["AC Horsens", "ac-horsens"],
        ["AGF Aarhus", "agf-aarhus"],
        ["Brøndby IF", "brondby-if"],
        ["FC Copenhaga", "fc-copenhagen", false],
        ["FC Midtjylland", "fc-midtjylland", false],
        ["FC Nordsjælland", "fc-nordsjaelland"],
        ["Lyngby BK", "lyngby-bk"],
        ["Odense BK", "odense-boldklub-ob"],
        ["Randers FC", "randers-fc"],
        ["Silkeborg IF", "silkeborg-if"],
        ["Sønderjyske", "sonderjyske"],
        ["Viborg FF", "viborg-ff"]
    ].map(([nome, slug, eligible = true]) => ({
        nome, eligible, img: "assets/logos/teams/dinamarca/" + slug + "-logo-footylogos.svg"
    })),
    // Official entries in ceremony order: { coachId, club }.
    results: []
};

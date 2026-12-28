const coachByShortName = Object.fromEntries(coachProfiles.map((coach) => [coach.nome, coach]));
let selectedCoachId = coachProfiles[0].id;
let coachStatsScope = "all";

function getCoachMarkup(coach) {
    let initials = coach.nome.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
    let mediaAssets = resolveCoachMedia(coach);
    let media = mediaAssets.cardPhoto
        ? `
            <div class="coach-card-gallery">
                <img src="${mediaAssets.cardPhoto}" alt="${coach.nome}" class="coach-card-photo coach-card-photo-main" loading="lazy" decoding="async" draggable="false">
            </div>
        `
        : `<div class="coach-card-placeholder">${initials}</div>`;

    return `
        <span class="coach-cups" aria-label="Títulos">${coachTitles(coach) ? homeIcon("crown") + coachTitles(coach) : ""}</span>
        <div class="coach-card-media">${media}</div>
        <div class="coach-card-content">
            <small>${coach.cargo}</small><div class="coach-card-name">${coach.nome}</div>
        </div>
    `;
}

function syncCoachCards() {
    let rail = document.getElementById("coachesRail");
    if (!rail) return;
    rail.querySelectorAll(".coach-card").forEach((card) => {
        let selected = card.dataset.coachId === selectedCoachId;
        card.classList.toggle("active", selected);
        card.setAttribute("aria-pressed", selected ? "true" : "false");
    });
}

function selectCoach(id, shouldCenter = true) {
    selectedCoachId = id;
    syncCoachCards();

    if (!shouldCenter) return;
    let rail = document.getElementById("coachesRail");
    let activeCard = rail ? rail.querySelector(`.coach-card[data-coach-id="${id}"]`) : null;
    if (rail && activeCard) {
        activeCard.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
}

function getCoachById(id) {
    return coachProfiles.find((entry) => entry.id === id) || coachProfiles[0];
}

function getCoachByShortName(name) {
    return coachByShortName[name] || null;
}

function getCoachIndex(id) {
    return getRankedCoaches().findIndex((entry) => entry.id === id);
}

function getRankedCoaches() {
    if (coachOrder === "rank") {
        const positions = new Map(buildGeneralStandings(leagues).map(row => [row.jogador, row.posTotal]));
        return [...coachProfiles].sort((a,b) => (positions.get(a.nome) || Infinity) - (positions.get(b.nome) || Infinity));
    }
    return [...coachProfiles].sort((a, b) => (coachOrder === "titles" ? coachTitles(b) - coachTitles(a) : 0)
        || a.nome.localeCompare(b.nome, "pt"));
}

function getAdjacentCoachId(id, direction) {
    let coaches = getRankedCoaches();
    let currentIndex = getCoachIndex(id);
    if (currentIndex === -1) return coaches[0].id;
    let nextIndex = (currentIndex + direction + coaches.length) % coaches.length;
    return coaches[nextIndex].id;
}

function getCoachLinkMarkup(name, className = "") {
    let coach = getCoachByShortName(name);
    if (!coach) return name || "PC";
    let safeClass = className ? ` ${className}` : "";
    return `<button class="coach-link${safeClass}" type="button" data-coach-id="${coach.id}">${coach.nome}</button>`;
}

function coachInitialsImage(name) {
    const initials = name.split(" ").map(part => part[0]).join("").slice(0, 2).toUpperCase();
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
        <rect width="200" height="240" fill="#102b4c"/>
        <text x="100" y="130" text-anchor="middle" fill="#7bddff" font-family="sans-serif" font-weight="bold" font-size="68">${escapeAttribute(initials)}</text></svg>`);
}

function resolveCoachMedia(coach) {
    let folder = coach.assetFolder;
    let files = coachAssetFiles[folder] || [];
    let usableFiles = files.filter((file) => {
        let name = file.toLowerCase();
        return !name.includes("teste") && !name.includes("stats");
    });

    let keywordCardFiles = usableFiles.filter((file) => file.toLowerCase().includes("card"));
    let keywordProfileFiles = usableFiles.filter((file) => file.toLowerCase().includes("profile"));

    let cardFile = keywordCardFiles[0] || usableFiles[0] || null;
    let profileFiles = keywordProfileFiles;
    if (coach.profilePhoto && usableFiles.includes(coach.profilePhoto)) {
        profileFiles = [
            coach.profilePhoto,
            ...profileFiles.filter((file) => file !== coach.profilePhoto)
        ];
    }

    if (!profileFiles.length) {
        profileFiles = usableFiles.filter((file) => file !== cardFile);
    }
    if (!profileFiles.length && cardFile) {
        profileFiles = [cardFile];
    }

    return {
        cardPhoto: cardFile ? `assets/treinadores/${folder}/${cardFile}` : coachInitialsImage(coach.nome),
        profilePhotos: profileFiles.map((file) => `assets/treinadores/${folder}/${file}`)
    };
}

function getCoachStats(coach) {
    if (coachStatsScope !== "all") return buildCoachCareerStats(coach, coachStatsScope);
    return coachCareerStats[coach.id] || null;
}

function renderCoachJourney(coach) {
    const entries = [...leagues].reverse().flatMap((league) => {
        const team = league.tabela.find((entry) => entry.jogador === coach.nome);
        if (!team) return [];
        const result = league.id === "mundial" ? getWorldCupTeamStatus(team.equipa).texto
            : league.countryId === "dinamarca" && !team.j ? "Por iniciar"
            : `${team.pos}.º lugar${league.status === "completed" ? "" : " · Em curso"}`;
        return `<li><img src="${escapeAttribute(team.logo || league.logo)}" alt="" loading="lazy"><div><span>${escapeAttribute(league.nome)} · ${escapeAttribute((league.editionId || "").toUpperCase())}</span><strong>${escapeAttribute(team.equipa)}</strong><small>${escapeAttribute(result)}</small></div></li>`;
    });
    return `<h4>Percurso EMG</h4><ol>${entries.join("")}</ol>`;
}

function compareCoach(id) {
    const coach = getCoachById(id);
    closeCoachModal();
    if (getSelectedEdition() !== "all") selectEdition("all");
    duelPinRight = editingDuelPin = false;
    headToHeadFirst = coach.nome;
    headToHeadSecond = "";
    pendingCoach = coach.nome;
    headToHeadLeague = "all";
    renderHeadToHead();
    openHeadToHead();
}

function setCoachStatsScope(scope) {
    coachStatsScope = ["all", "fm26", "fm27"].includes(scope) ? scope : "all";
    renderCoachModal(getCoachById(selectedCoachId));
    setupCoachModalGallery();
    setupPalmaresFlagInteraction();
    setCoachModalView(profilePage);
    requestAnimationFrame(() => fitNarrativeNames(document.getElementById("coachModal")));
}

function getCoachPhotoPosition(coach, photoPath) {
    let file = photoPath.split("/").pop();
    return coach.profilePhotoPositions?.[file] || "center";
}

function renderCoachStatsMarkup(coach) {
    let stats = getCoachStats(coach);
    const scopeMarkup = `<div class="career-head"><h3>Carreira EMG</h3>
        <div class="coach-stats-scope">Edição ${editionMenu("careerEdition", coachStatsScope, "setCoachStatsScope")}</div></div>`;
    return scopeMarkup + (stats
        ? `
            <div class="coach-modal-stats-grid">
                ${Object.entries(stats).map(([label, value]) => `
                    <div class="coach-stat-card">
                        <div class="coach-stat-label">${label}</div>
                        <div class="coach-stat-value">${value}</div>
                    </div>
                `).join("")}
            </div>
        `
        : `<div class="coach-modal-stats-empty">Ainda não há jogos nem troféus nesta edição. A carreira EMG continua disponível no seletor.</div>`);
}

function renderCoachStatsWideMarkup(coach) {
    // As conquistas são globais: aparecem mesmo numa edição ainda sem jogos.
    if (coachStatsScope === "fm27" && getCoachStats(coach)) {
        return `<div class="profile-identity"><div id="coachRadars"></div>${renderCoachIdentityMarkup(coach)}</div>
            <div id="coachFames"></div>${renderCoachAchievementsMarkup(coach)}`;
    }
    if (coachStatsScope === "fm27") {
        return `<div id="coachFames"></div><div class="coach-modal-stats-empty edition-empty">Sem jogos nesta edição.</div>${renderCoachAchievementsMarkup(coach)}`;
    }
    let stats = getCoachStats(coach);
    let extras = coachProfileExtras[coach.id];
    let trophyMarkup = renderCoachTrophyCabinet(coach);
    let narrative = getCoachNarrative(coach);
    let legacy = getCoachLegacy(coach);
    // Um só seletor de competição para a Narrativa e o Legado.
    let competitions = [...new Set([...narrative, ...legacy].flatMap((item) => (item.performances?.length ? item.performances : [item])
        .map((performance) => performance.context || "Sem competição registada")))];
    let narrativeMarkup = renderCoachInsightGrid("Narrativa", narrative, competitions);
    let legacyMarkup = renderCoachInsightGrid("Legado", legacy, competitions);
    let identityMarkup = renderCoachIdentityMarkup(coach);

    if (!stats && !extras) {
        return `<div class="coach-modal-stats-empty">Stats em breve</div>`;
    }

    return `${trophyMarkup}
        <section class="profile-stories" data-story="narrativa">
            ${renderCoachCompetitionPicker(competitions)}
            <div class="profile-tools"><button aria-pressed="true" onclick="switchStory(this, 'narrativa')">Narrativa</button>
            <button aria-pressed="false" onclick="switchStory(this, 'legado')">Legado</button></div>
            ${narrativeMarkup}${legacyMarkup}
        </section>
        <div class="profile-identity"><div id="coachRadars"></div>${identityMarkup}</div>
        <div id="coachFames"></div>${renderCoachAchievementsMarkup(coach)}`;
}

function renderCoachIdentityMarkup(coach) {
    const editionId = coachStatsScope;
    const identity = buildCoachIdentity(coach, editionId);
    const { totals, fame } = identity;
    const authored = coachProfileExtras[coach.id]?.identity;
    const number = (value) => value.toLocaleString("pt-PT", { maximumFractionDigits: 2 });
    const percent = (value) => `${Math.round(value / (totals.matches || 1) * 100)}%`;
    const evidence = !fame ? "Mínimo de 20 jogos registados para atribuir um achievement." : {
        wins: `${totals.wins} vitórias em ${totals.matches} jogos · ${percent(totals.wins)}`,
        cleanSheets: `${totals.cleanSheets} jogos sem sofrer em ${totals.matches} · ${percent(totals.cleanSheets)}`,
        goalsFor: `${number(totals.goalsFor / totals.matches)} golos marcados por jogo · ${totals.goalsFor} golos`,
        draws: `${totals.draws} empates em ${totals.matches} jogos · ${percent(totals.draws)}`,
        spectacle: `${number((totals.goalsFor + totals.goalsAgainst) / totals.matches)} golos por jogo · marcados e sofridos`
    }[fame.key];
    const rivalry = (entry, label) => entry ? `<button type="button" class="coach-identity-rival" onclick="openCoachIdentityRivalry('${escapeAttribute(coach.id)}', '${escapeAttribute(entry.coach.id)}')"><span>${label}</span><strong>${escapeAttribute(entry.coach.nome)} ↗</strong><small>${entry.wins}V · ${entry.draws}E · ${entry.losses}D em ${entry.matches} jogos</small></button>` : "";
    return `<section class="coach-stats-section coach-identity-section">
        <h4 class="coach-stats-section-title">Identidade</h4>
        <div class="coach-identity-grid">
            <article class="coach-identity-card">
                <span class="coach-identity-label">Tendência · jogos publicados</span>
                <details class="coach-identity-proof"><summary><strong>${fame ? fame.title : "Uma história por escrever"}</strong><span>Ver fundamento ↓</span></summary><p>O traço com maior desvio acima da média dos treinadores na mesma seleção, entre vitórias, jogos sem sofrer, golos marcados, empates e golos totais por jogo. Cada taxa usa os jogos registados de cada treinador; mínimo de 20 jogos. “Espetáculo garantido” exige também pelo menos 1,5 golos sofridos por jogo.</p></details>
                <p>${fame ? fame.description : "Ainda faltam jogos para os números ganharem personalidade."}</p>
                <strong class="coach-identity-evidence">${evidence}</strong>
                ${(identity.strongest || identity.weakest) ? `<div class="coach-identity-rivals">${rivalry(identity.strongest, "Onde faz estragos")}${rivalry(identity.weakest, "Onde a coisa complica")}</div>` : ""}
            </article>
            <article class="coach-identity-card">
                <span class="coach-identity-label">Assinatura editorial</span>
                <h5>${escapeAttribute(authored?.specialty?.value || "Identidade por definir")}</h5>
                <p>${escapeAttribute(authored?.tactical?.value || "A assinatura tática ainda não foi definida.")}</p>
                <span class="coach-identity-editorial">Descrição editorial · não inferida dos resultados</span>
                ${totals.matches ? `<strong class="coach-identity-evidence">${number(totals.goalsFor / totals.matches)} marcados · ${number(totals.goalsAgainst / totals.matches)} sofridos por jogo</strong><small>O que aconteceu em campo, independentemente do estilo.</small>` : ""}
            </article>
        </div>
        <p class="coach-identity-source">${totals.matches} jogos publicados · ${editionId === "all" ? "Histórico EMG" : editionId.toUpperCase()}. Inclui ligas e taças. Escócia: calendário parcial. Os penáltis de desempate não contam como golos nem alteram o registo V/E/D. Confrontos destacados: mínimo de 5 jogos; saldo de vitórias e derrotas por jogo.</p>
    </section>`;
}

function openCoachIdentityRivalry(coachId, rivalId) {
    const editionId = coachStatsScope;
    closeCoachModal();
    if (getSelectedEdition() !== editionId) selectEdition(editionId);
    pendingCoach = "";
    duelPinRight = editingDuelPin = false;
    headToHeadFirst = getCoachById(coachId).nome;
    headToHeadSecond = getCoachById(rivalId).nome;
    headToHeadLeague = "all";
    persistHeadToHead();
    renderHeadToHead();
    openHeadToHead();
}

function renderCoachTrophyCabinet(coach) {
    let extras = coachProfileExtras[coach.id] || {};
    let trophyCounts = extras.trophyCounts || {};
    let defaultVisibleKeys = {
        escocia: ["league", "league-cup", "cup"]
    };
    const wins = [];
    let flagsMarkup = Object.entries(palmaresCountries).map(([countryKey, country]) => {
        let disabled = !country.available;
        let counts = trophyCounts[countryKey] || {};
        let worldCupTeam = countryKey === "mundial"
            ? worldCupEquipas.find((entry) => entry.jogador === coach.nome)
            : null;
        let result = worldCupTeam ? {
            team: worldCupTeam.equipa,
            text: getWorldCupTeamStatus(worldCupTeam.equipa).texto
        } : null;
        let leagueId = { escocia: "scotland", croacia: "croatia" }[countryKey];
        let leagueTeam = leagueId
            ? leagues.find((league) => league.id === leagueId)?.tabela.find((entry) => entry.jogador === coach.nome)
            : null;
        let leagueResult = leagueTeam ? {
            team: leagueTeam.equipa,
            text: leagueTeam.pos === 1 ? "Campeão" : `${leagueTeam.pos}.º lugar`
        } : null;
        let visibleKeys = extras.trophyVisibility?.[countryKey] || defaultVisibleKeys[countryKey] || country.items.map((t) => t.key);
        let items = country.items
            .filter((t) => visibleKeys.includes(t.key))
            .map((t) => ({ ...t, count: counts[t.key] || 0, result: result || (t.key === "league" ? leagueResult : null) }));
        for (const trophy of items.filter(t => t.count > 0)) {
            const image = trophy.cabinetImage || trophy.icon;
            const team = worldCupTeam || leagueTeam;
            wins.push(`<button type="button" class="career-win" data-trophy-img="${escapeAttribute(image || "")}" data-trophy-label="${escapeAttribute(trophy.label)}"${image ? "" : " disabled"}>
                <img src="${escapeAttribute(trophy.icon || country.flag)}" alt="">
                <span><small>${country.label}${team ? " · " + team.equipa : ""}</small><strong>${trophy.label}</strong></span>
                ${trophy.count > 1 ? "×" + trophy.count : ""}<span aria-hidden="true">↗</span></button>`);
        }
        return `
            <button type="button" ${disabled ? "disabled" : ""} class="coach-palmares-flag-item${disabled ? " coach-palmares-flag-item--disabled" : ""}"
                 data-country="${countryKey}"
                 data-available="${country.available}"
                 data-trophies="${escapeAttribute(JSON.stringify(items))}">
                <img class="coach-palmares-flag-img${country.flagFit === "contain" ? " coach-palmares-flag-img--contain" : ""}" src="${country.flag}" alt="${country.label}" loading="lazy">
                <div class="coach-palmares-flag-label">${country.label}</div>
                ${disabled ? `<div class="coach-palmares-coming-soon">Em breve</div>` : ""}
            </button>
        `;
    }).join("");

    return `
        <div class="coach-stats-section">
            <div class="coach-stats-section-title">Palmarés</div>
            ${wins.join("") || "<p>Ainda sem títulos conquistados.</p>"}
            <details class="career-cabinet"><summary>Ver por competição</summary>
            <div class="coach-palmares-flags-rail">
                ${flagsMarkup}
            </div>
            <div class="coach-palmares-trophies-panel" id="palmaresTrophiesPanel"></div></details>
        </div>
    `;
}

function renderTrophySlotsMarkup(items) {
    return items.map((trophy) => {
        // Sem lockedIcon fica o próprio icon, que .coach-trophy-img.locked põe a cinzento.
        let imgSrc = trophy.icon ? (trophy.count > 0 ? trophy.icon : trophy.lockedIcon || trophy.icon) : "";
        let lightboxSrc = trophy.count > 0
            ? (trophy.cabinetImage || trophy.icon || "")
            : (trophy.lockedClickableImage || "");
        let clickable = lightboxSrc ? `data-trophy-img="${lightboxSrc}" data-trophy-label="${trophy.label}"` : "";
        return `
        <div class="coach-trophy-slot coach-trophy-slot--${trophy.key}${trophy.count > 0 ? " unlocked" : ""}"${clickable ? ` ${clickable} style="cursor:pointer"` : ""}>
            <div class="coach-trophy-icon" aria-hidden="true">
                ${imgSrc
                    ? `<img src="${imgSrc}" alt="" class="coach-trophy-img${trophy.count > 0 ? " unlocked" : " locked"}" loading="lazy">`
                    : `<svg viewBox="0 0 24 24" fill="none">
                        <path d="M8 4h8v3c0 2.8-1.7 5.3-4 6.4C9.7 12.3 8 9.8 8 7V4Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
                        <path d="M9 18h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                        <path d="M10 14h4v4h-4z" fill="currentColor" opacity="0.18"/>
                        <path d="M6 5H4c0 2.4 1.2 4 3 4.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                        <path d="M18 5h2c0 2.4-1.2 4-3 4.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                    </svg>`
                }
            </div>
            <div class="coach-trophy-label">${trophy.label}</div>
            <div class="coach-trophy-count">${trophy.count > 0 ? `x${trophy.count}` : "—"}</div>
            ${trophy.result ? `<div class="coach-trophy-result"><span>${trophy.result.team}</span><span>${trophy.result.text}</span></div>` : ""}
        </div>
    `}).join("");
}

let activePalmaresCountry = null;

function setupPalmaresFlagInteraction() {
    let modal = document.getElementById("coachModal");
    if (!modal) return;
    let flags = modal.querySelectorAll(".coach-palmares-flag-item:not(.coach-palmares-flag-item--disabled)");
    let panel = modal.querySelector("#palmaresTrophiesPanel");
    if (!panel) return;

    modal.querySelectorAll(".career-win").forEach(win => {
        win.onclick = () => openTrophyLightbox(win.dataset.trophyImg, win.dataset.trophyLabel);
    });

    function expandFlag(flag) {
        modal.querySelectorAll(".coach-palmares-flag-item.active").forEach((f) => f.classList.remove("active"));
        flag.classList.add("active");
        activePalmaresCountry = flag.dataset.country;
        let items = JSON.parse(flag.dataset.trophies || "[]");
        panel.innerHTML = `<div class="coach-trophy-cabinet">${renderTrophySlotsMarkup(items)}</div>`;
        panel.classList.add("expanded");

        panel.querySelectorAll(".coach-trophy-slot[data-trophy-img]").forEach((slot) => {
            slot.addEventListener("click", () => {
                openTrophyLightbox(slot.dataset.trophyImg, slot.dataset.trophyLabel);
            });
        });
    }

    flags.forEach((flag) => {
        flag.addEventListener("click", () => {
            let wasActive = flag.classList.contains("active");

            modal.querySelectorAll(".coach-palmares-flag-item.active").forEach((f) => f.classList.remove("active"));

            if (wasActive) {
                panel.classList.remove("expanded");
                activePalmaresCountry = null;
                panel.addEventListener("transitionend", function handler() {
                    if (!panel.classList.contains("expanded")) panel.innerHTML = "";
                    panel.removeEventListener("transitionend", handler);
                });
                return;
            }

            expandFlag(flag);
        });
    });

    if (activePalmaresCountry) {
        let remembered = modal.querySelector(`.coach-palmares-flag-item[data-country="${activePalmaresCountry}"][data-available="true"]`);
        if (remembered) expandFlag(remembered);
    }
}

function openTrophyLightbox(src, label) {
    closeTrophyLightbox();

    let lightbox = document.createElement("div");
    lightbox.id = "trophyLightbox";
    lightbox.className = "trophy-lightbox";
    lightbox.innerHTML = `
        <div class="trophy-lightbox-backdrop"></div>
        <div class="trophy-lightbox-content">
            <img src="${src}" alt="${label}">
            <div class="trophy-lightbox-label">${label}</div>
        </div>
    `;
    document.body.appendChild(lightbox);
    lightbox.addEventListener("click", closeTrophyLightbox);

    openOverlay(lightbox, { onEscape: closeTrophyLightbox });
}

function closeTrophyLightbox() {
    let lightbox = document.getElementById("trophyLightbox");
    if (!lightbox) return;
    closeOverlay(lightbox);
}

function renderCoachCompetitionPicker(competitions) {
    if (!competitions.length) return "";
    return `<div class="profile-tools story-picker" role="group" aria-label="Competição">
        ${competitions.map((competition, index) => `<button type="button" data-context="${escapeAttribute(competition)}" data-competition-index="${index}" aria-pressed="${index === 0}">${escapeAttribute(competition.split(" · ")[0])}</button>`).join("")}
    </div><h3 class="story-heading">${escapeAttribute(competitions[0])}</h3>`;
}

function renderCoachInsightGrid(title, items, competitions = []) {
    let hasItems = items.length > 0;
    let sectionSlug = String(title || "").toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-");
    let safeItems = hasItems
        ? items
        : (coachInsightPlaceholders[title] || [
            { label: "A recolher", value: "A recolher", meta: "Sem dados ainda" },
            { label: "A recolher", value: "A recolher", meta: "Sem dados ainda" }
        ]);

    let renderNarrativeTarget = (teamName) => {
        let name = String(teamName || "").trim();
        let team = leagues.flatMap((league) => league.tabela).find((entry) => entry.equipa === name && entry.jogador);
        let coachInfo = team ? { coachName: team.jogador } : coachByNarrativeTeam[name];
        if (!coachInfo) return null;
        let coach = getCoachByShortName(coachInfo.coachName);
        if (!coach) return null;
        return `<span class="coach-narrative-target">${getCoachLinkMarkup(coach.nome, "coach-narrative-link")}</span>`;
    };

    let renderNarrativeOpponents = (line, separatorRegex, separatorLabel) => {
        let parts = String(line || "").split(separatorRegex).map((part) => part.trim()).filter(Boolean);
        if (!parts.length) return "";
        let rendered = parts.map((part) => renderNarrativeTarget(part) || part);
        return `<div class="coach-insight-line">${rendered.join(`<span class="coach-narrative-separator">${separatorLabel}</span>`)}</div>`;
    };

    let renderNarrativeValue = (item) => {
        let input = String(item?.value || "");
        if (!input) return "";
        let valueLines = input.split("\n").filter(Boolean);
        let label = String(item?.label || "");

        if (/Maior Vítima|Némesis/i.test(label)) {
            return valueLines.map((line) => renderNarrativeOpponents(line, /\s+e\s+/, "e")).join("");
        }

        if (/Maior Vitória|Pior Derrota|Jogo Mais Caótico/i.test(label)) {
            return valueLines.map((line) => {
                let segments = line.split(/\s+ou\s+/).map((segment) => segment.trim()).filter(Boolean);
                return segments.map((segment) => {
                    let match = segment.match(/^(.+?)\s+vs\s+(.+)$/i);
                    if (!match) {
                        return `<div class="coach-insight-line">${segment}</div>`;
                    }
                    let score = match[1].trim();
                    let opponent = match[2].trim();
                    let target = renderNarrativeTarget(opponent)
                        || `<span class="coach-narrative-team">${escapeAttribute(opponent)}</span>`;
                    return `
                        <div class="coach-insight-line coach-insight-line--match">
                            <span class="coach-narrative-match-target">${target}</span>
                            <span class="coach-narrative-score">
                                <span class="coach-narrative-score-label">Resultado</span>
                                <span class="coach-narrative-score-value">${score}</span>
                            </span>
                        </div>
                    `;
                }).join("");
            }).join("");
        }

        return valueLines.map((line) => `<div class="coach-insight-line">${line}</div>`).join("");
    };

    const renderLegacyContent = item => {
        const inline = String(item.value).includes(" - ");
        const rows = String(item.value || "").split("\n").filter(Boolean).map(line => {
            const [name, ...parts] = line.split(" - ");
            const row = { Jogador: name };
            const stats = parts.join(" - ") || (!inline ? item.meta : "") || "";
            for (const token of stats.split("|").map(s => s.trim()).filter(Boolean)) {
                const match = token.match(/^(\d+(?:\(\d+\))?)([GAJ])$/);
                if (match) row[{ G: "Golos", A: "Assist.", J: "Jogos" }[match[2]]] = match[1];
                else if (/^\d+[.,]\d+$/.test(token)) row["Média"] = token;
                else if (inline) row.Outros = [row.Outros, token].filter(Boolean).join(" · ");
            }
            return row;
        });
        const keys = ["Jogador", "Média", "Golos", "Assist.", "Jogos", "Outros"].filter(key => rows.some(row => row[key]));
        const context = inline || !String(item.meta).includes("|") ? item.meta : "";
        return `<table class="legacy-table">
            <thead><tr>${keys.map(k => `<th scope="col">${k}</th>`).join("")}</tr></thead>
            <tbody>${rows.map(row => `<tr>${keys.map(k => `<td>${escapeAttribute(row[k] ?? "—")}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>${context ? `<details><summary>Ver contexto</summary>${escapeAttribute(context)}</details>` : ""}`;
    };

    let hasCompetitionPicker = sectionSlug === "legado" || sectionSlug === "narrativa";
    let legacyCompetitions = hasCompetitionPicker ? competitions : [];

    let renderLegacyCard = (item) => {
        let performances = item.performances?.length ? item.performances : [item];
        return `
            <div class="coach-insight-card${hasItems ? "" : " empty"}">
                <div class="coach-insight-label"><span>${item.label}</span></div>
                <div class="coach-legacy-results">
                    ${legacyCompetitions.map((competition, index) => {
                        let performance = performances.find((entry) => (entry.context || "Sem competição registada") === competition);
                        let content = { ...(performance || { value: "Sem dados nesta competição" }), context: "" };
                        return `<div class="coach-legacy-performance" data-competition-index="${index}"${index ? " hidden" : ""}>${sectionSlug === "narrativa"
                            ? `<div class="coach-insight-value">${renderNarrativeValue({ ...content, label: item.label })}</div><div class="coach-insight-meta">${String(content.meta || "").replace(/\n/g, "<br>")}</div>`
                            : renderLegacyContent(content)}</div>`;
                    }).join("")}
                </div>
            </div>
        `;
    };

    let renderValue = (value) => {
        let lines = String(value).split("\n");
        return lines.map((line) => {
            let parts = line.split(" - ");
            if (parts.length > 1) {
                let [name, ...rest] = parts;
                return `<div class="coach-insight-line"><span class="coach-insight-player">${name}</span><span class="coach-insight-inline-meta"> - ${rest.join(" - ")}</span></div>`;
            }
            return `<div class="coach-insight-line">${line}</div>`;
        }).join("");
    };

    return `
        <div class="coach-stats-section coach-stats-section--${sectionSlug}">
            <div class="coach-stats-section-title">${title}</div>
            <div class="coach-insight-grid coach-insight-grid--${sectionSlug}">
                ${safeItems.map((item) => hasCompetitionPicker
                    ? renderLegacyCard(item)
                    : `
                        <div class="coach-insight-card${hasItems ? "" : " empty"}">
                            <div class="coach-insight-label"><span>${item.label}</span></div>
                            <div class="coach-insight-value">${sectionSlug === "narrativa" ? renderNarrativeValue(item) : renderValue(item.value)}</div>
                            <div class="coach-insight-meta">${String(item.meta || "").replace(/\n/g, "<br>")}</div>
                        </div>
                    `
                ).join("")}
            </div>
        </div>
    `;
}

function formatCoachDescription(text) {
    return text
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph) => `<p class="coach-modal-paragraph">${paragraph.replace(/\n/g, "<br>")}</p>`)
        .join("");
}

function setCoachModalView(view) {
    profilePage = view;
    const modal = document.getElementById("coachModal");
    modal.dataset.page = view;
    modal.querySelectorAll("[data-view]").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.view === view);
        tab.setAttribute("aria-selected", String(tab.dataset.view === view));
    });
    for (const [id, show] of Object.entries({
        coachModalPresentation: view === "presentation",
        coachModalStats: view === "stats",
        coachModalStatsWide: view !== "presentation"
    })) {
        const panel = document.getElementById(id);
        panel.hidden = !show;
        panel.classList.toggle("active", show);
    }
    document.getElementById("coachModalJourney").hidden = view !== "presentation";
    const radars = document.getElementById("coachRadars");
    if (view === "identity" && radars && !radars.innerHTML) changeRadar("");
    const fames = document.getElementById("coachFames");
    if (view === "fames" && fames) {
        fames.innerHTML = renderFameCollection(getCoachById(selectedCoachId));
        bindFloatingTooltips(fames, ".fame-info");
    }
    if (view === "stories") requestAnimationFrame(() => fitNarrativeNames(modal));
}

function fitNarrativeNames(scope = document) {
    if (!scope) return;
    scope.querySelectorAll(".coach-narrative-link").forEach((link) => {
        link.style.fontSize = "";
        link.style.letterSpacing = "";
        let target = link.closest(".coach-narrative-match-target") || link.parentElement;
        if (!target) return;
        let availableWidth = target.clientWidth;
        if (!availableWidth) return;

        const sizes = [13, 12, 11, 10, 9];
        link.style.fontSize = `${sizes[0]}px`;

        for (let i = 1; i < sizes.length && link.scrollWidth > availableWidth; i += 1) {
            link.style.fontSize = `${sizes[i]}px`;
        }

        if (link.scrollWidth > availableWidth) {
            link.style.letterSpacing = "0px";
        }
    });
}

function renderCoachModal(coach) {
    let initials = coach.nome.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
    let mediaAssets = resolveCoachMedia(coach);
    const backstage = mediaAssets.profilePhotos.find(src => src.endsWith("/hugo_profile.webp"));
    const images = mediaAssets.profilePhotos.filter(src => src !== backstage);
    document.getElementById("coachCount").textContent = "Treinador　" + String(getCoachIndex(coach.id) + 1).padStart(2, "0") + " / " + String(coachProfiles.length).padStart(2, "0");
    document.getElementById("coachTag").textContent = "Liga EMG　 /　 " + coach.nome;
    let imagePositions = Object.fromEntries(images.map((image) => [image, getCoachPhotoPosition(coach, image)]));
    let media = images.length
        ? `
            <div class="coach-modal-gallery" data-photo-index="0">
                ${images.length > 1 ? `<button class="coach-modal-photo-nav prev" type="button" aria-label="Foto anterior de ${coach.nome}">‹</button>` : ""}
                <img src="${images[0]}" alt="${coach.nome}" class="coach-card-photo coach-modal-photo-main" style="object-position: ${imagePositions[images[0]]};" draggable="false">
                ${images.length > 1 ? `<button class="coach-modal-photo-nav next" type="button" aria-label="Foto seguinte de ${coach.nome}">›</button>` : ""}
            </div>
        `
        : `<div class="coach-card-placeholder">${initials}</div>`;

    let mediaEl = document.getElementById("coachModalMedia");
    mediaEl.innerHTML = media + '<span class="photo-count"></span>' + (backstage ? '<button class="backstage">Bastidores ↗</button>' : "");
    if (backstage) mediaEl.querySelector(".backstage")?.addEventListener("click", () => openPhotoLightbox(backstage, coach.nome));
    if (images.length) frameCoachPhoto(mediaEl, images[0], 0, images.length);
    mediaEl.dataset.images = JSON.stringify(images);
    mediaEl.dataset.imagePositions = JSON.stringify(imagePositions);
    document.getElementById("coachModalJourney").innerHTML = renderCoachJourney(coach);
    const overview = document.getElementById("coachOverview");
    overview.innerHTML = renderCoachOverview(coach);
    bindFloatingTooltips(overview, ".fame-info");
    document.getElementById("coachModalName").textContent = coach.nomePerfil || coach.nome;
    document.getElementById("coachModalRole").textContent = coach.cargo;
    document.getElementById("coachModalDescription").innerHTML = formatCoachDescription(coach.descricao);
    document.getElementById("coachModalHighlight").textContent = coach.destaque;
    document.getElementById("coachModalStatsName").textContent = coach.nomePerfil || coach.nome;

    let statsMediaEl = document.getElementById("coachModalStatsMedia");
    if (statsMediaEl) {
        statsMediaEl.innerHTML = renderCoachStatsMarkup(coach);
    }
    let statsWideEl = document.getElementById("coachModalStatsWideContent");
    if (statsWideEl) {
        statsWideEl.innerHTML = renderCoachStatsWideMarkup(coach);
        bindCoachLinks(statsWideEl);
        statsWideEl.querySelectorAll(".story-picker button").forEach(option => {
            option.addEventListener("click", () => {
                statsWideEl.querySelectorAll(".coach-legacy-performance").forEach(performance => {
                    performance.hidden = performance.dataset.competitionIndex !== option.dataset.competitionIndex;
                });
                statsWideEl.querySelector(".story-heading").textContent = option.dataset.context;
                statsWideEl.querySelectorAll(".story-picker button").forEach(entry => entry.setAttribute("aria-pressed", String(entry === option)));
                requestAnimationFrame(() => fitNarrativeNames(statsWideEl));
            });
        });
    }

}

function openCoachModal(id, preserveTab) {
    const currentView = preserveTab ? profilePage : "presentation";
    let coach = getCoachById(id);
    coachStatsScope = "all";
    // Ao passar de treinador com as setas, a mesma conquista fica aberta para
    // se comparar; abrir o perfil de novo começa fechado.
    if (!preserveTab) {
        activeCoachAchievement = null;
        fameScope = "all";
        fameLevel = -1;
        showAllFames = false;
    }
    const dialog = document.querySelector(".coach-modal-dialog");
    if (dialog) dialog.scrollTop = 0;
    selectCoach(id);
    renderCoachModal(coach);
    setCoachModalView(currentView);
    setupCoachModalGallery();
    setupPalmaresFlagInteraction();
    openOverlay(document.getElementById("coachModal"), { show: "hidden", onEscape: closeCoachModal });
    requestAnimationFrame(() => fitNarrativeNames(document.getElementById("coachModal")));
}

function closeCoachModal() {
    let modal = document.getElementById("coachModal");
    if (!modal) return;
    closeOverlay(modal, { show: "hidden" });
}

function setupCoachModal() {
    let modal = document.getElementById("coachModal");
    let closeBtn = document.getElementById("coachModalClose");
    let backdrop = document.getElementById("coachModalBackdrop");
    let presentationTab = document.getElementById("coachModalTabPresentation");
    let statsTab = document.getElementById("coachModalTabStats");
    let prevCoachBtn = document.getElementById("coachModalPrevCoach");
    let nextCoachBtn = document.getElementById("coachModalNextCoach");

    if (!modal || modal.dataset.bound === "true") return;

    closeBtn?.addEventListener("click", closeCoachModal);
    backdrop?.addEventListener("click", closeCoachModal);

    modal.querySelectorAll("[data-view]").forEach(tab => tab.addEventListener("click", () => setCoachModalView(tab.dataset.view)));
    prevCoachBtn?.addEventListener("click", () => openCoachModal(getAdjacentCoachId(selectedCoachId, -1), true));
    nextCoachBtn?.addEventListener("click", () => openCoachModal(getAdjacentCoachId(selectedCoachId, 1), true));

    modal.dataset.bound = "true";
}

function setupCoachRailDrag() {
    let rail = document.getElementById("coachesRail");
    if (!rail || rail.dataset.dragBound === "true") return;

    rail.addEventListener("dragstart", (event) => {
        if (event.target instanceof HTMLImageElement) {
            event.preventDefault();
        }
    });

    let isPointerDown = false;
    let dragActive = false;
    let axisLocked = false;
    let dragAllowed = false;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let lastX = 0;
    let lastMoveTime = 0;
    let velocity = 0;
    let momentumFrame = null;

    function stopMomentum() {
        if (momentumFrame !== null) {
            cancelAnimationFrame(momentumFrame);
            momentumFrame = null;
        }
    }

    function startMomentum() {
        stopMomentum();
        function step() {
            velocity *= 0.95;
            if (Math.abs(velocity) < 0.04) {
                momentumFrame = null;
                return;
            }
            rail.scrollLeft -= velocity * 18;
            momentumFrame = requestAnimationFrame(step);
        }
        momentumFrame = requestAnimationFrame(step);
    }

    rail.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        stopMomentum();
        isPointerDown = true;
        dragActive = false;
        axisLocked = false;
        dragAllowed = false;
        startX = event.clientX;
        startY = event.clientY;
        startScrollLeft = rail.scrollLeft;
        lastX = event.clientX;
        lastMoveTime = performance.now();
        velocity = 0;
    });

    rail.addEventListener("pointermove", (event) => {
        if (!isPointerDown) return;
        let delta = event.clientX - startX;
        let deltaY = event.clientY - startY;
        let now = performance.now();
        let dt = Math.max(now - lastMoveTime, 1);

        if (!axisLocked) {
            if (Math.abs(delta) > 6 || Math.abs(deltaY) > 6) {
                axisLocked = true;
                dragAllowed = Math.abs(delta) > Math.abs(deltaY);
                if (dragAllowed) {
                    rail.classList.add("is-dragging");
                    rail.setPointerCapture?.(event.pointerId);
                }
            }
        }

        if (!dragAllowed) {
            if (axisLocked) {
                isPointerDown = false;
            }
            return;
        }

        dragActive = true;
        rail.scrollLeft = startScrollLeft - delta;
        let instantVelocity = (event.clientX - lastX) / dt;
        velocity = velocity * 0.72 + instantVelocity * 0.28;
        lastX = event.clientX;
        lastMoveTime = now;
    });

    function stopDrag(event) {
        if (!isPointerDown) return;
        isPointerDown = false;
        rail.classList.remove("is-dragging");
        if (dragAllowed) {
            rail.releasePointerCapture?.(event.pointerId);
        }
        if (dragActive) {
            startMomentum();
        }
        requestAnimationFrame(() => {
            rail.dataset.dragging = dragActive ? "true" : "false";
            setTimeout(() => {
                rail.dataset.dragging = "false";
            }, 0);
        });
    }

    rail.addEventListener("pointerup", stopDrag);
    rail.addEventListener("pointercancel", stopDrag);
    rail.addEventListener("pointerleave", (event) => {
        if (isPointerDown) {
            stopDrag(event);
        }
    });

    rail.dataset.dragBound = "true";
}

function setupCoachModalGallery() {
    let mediaEl = document.getElementById("coachModalMedia");
    if (!mediaEl) return;

    let prevTrigger = mediaEl.querySelector(".coach-modal-photo-nav.prev");
    let nextTrigger = mediaEl.querySelector(".coach-modal-photo-nav.next");
    let image = mediaEl.querySelector(".coach-modal-photo-main");
    if (!image) return;

    let images = [];
    let imagePositions = {};
    try {
        images = JSON.parse(mediaEl.dataset.images || "[]");
        imagePositions = JSON.parse(mediaEl.dataset.imagePositions || "{}");
    } catch (_) {
        images = [];
        imagePositions = {};
    }
    image.addEventListener("click", () => {
        openPhotoLightbox(image.src, image.alt);
    });

    if (images.length <= 1) return;

    function setImageByIndex(nextIndex) {
        let gallery = mediaEl.querySelector(".coach-modal-gallery");
        if (gallery) {
            gallery.dataset.photoIndex = String(nextIndex);
        }
        image.src = images[nextIndex];
        frameCoachPhoto(mediaEl, images[nextIndex], nextIndex, images.length);
        image.style.objectPosition = imagePositions[images[nextIndex]] || "center";
    }

    prevTrigger?.addEventListener("click", (event) => {
        event.stopPropagation();
        let gallery = mediaEl.querySelector(".coach-modal-gallery");
        let currentIndex = Number(gallery?.dataset.photoIndex || 0);
        let nextIndex = (currentIndex - 1 + images.length) % images.length;
        setImageByIndex(nextIndex);
    });

    nextTrigger?.addEventListener("click", (event) => {
        event.stopPropagation();
        let gallery = mediaEl.querySelector(".coach-modal-gallery");
        let currentIndex = Number(gallery?.dataset.photoIndex || 0);
        let nextIndex = (currentIndex + 1) % images.length;
        setImageByIndex(nextIndex);
    });
}

function openPhotoLightbox(src, alt) {
    let lightbox = document.getElementById("photoLightbox");
    let img = document.getElementById("photoLightboxImg");
    if (!lightbox || !img) return;
    img.src = src;
    img.alt = alt || "";
    openOverlay(lightbox, { show: "class", onEscape: closePhotoLightbox });
}

function closePhotoLightbox() {
    let lightbox = document.getElementById("photoLightbox");
    if (!lightbox) return;
    closeOverlay(lightbox, { show: "class" });
}

function setupPhotoLightbox() {
    let lightbox = document.getElementById("photoLightbox");
    if (!lightbox || lightbox.dataset.bound === "true") return;

    lightbox.querySelector(".photo-lightbox-backdrop")?.addEventListener("click", closePhotoLightbox);
    lightbox.querySelector(".photo-lightbox-img")?.addEventListener("click", closePhotoLightbox);

    lightbox.dataset.bound = "true";
}

function renderCoachCards() {
    let rail = document.getElementById("coachesRail");
    if (!rail) return;

    const nav = document.querySelector(".nav");
    const panel = document.querySelector(".coaches-panel");
    if (nav && panel && !panel.dataset.alignmentBound) {
        const syncHeadingWidth = () => panel.style.setProperty("--main-nav-width", `${nav.getBoundingClientRect().width}px`);
        new ResizeObserver(syncHeadingWidth).observe(nav);
        syncHeadingWidth();
        panel.dataset.alignmentBound = "true";
    }

    rail.innerHTML = getRankedCoaches().map((coach) => `
        <div class="coach-card" role="button" tabindex="0" data-coach-id="${coach.id}" aria-pressed="false">
            ${getCoachMarkup(coach)}
        </div>
    `).join("");

    rail.querySelectorAll(".coach-card").forEach((card) => {
        card.addEventListener("click", () => {
            if (rail.dataset.dragging === "true") return;
            openCoachModal(card.dataset.coachId);
        });
        card.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (rail.dataset.dragging === "true") return;
            openCoachModal(card.dataset.coachId);
        });
    });

    rail.onscroll = () => {
        document.getElementById("coachProgress").value = (rail.scrollLeft + rail.clientWidth) / (rail.scrollWidth || 1);
    };
    requestAnimationFrame(rail.onscroll);
    setupCoachRailDrag();
    setupCoachModal();
    setupPhotoLightbox();
    selectCoach(selectedCoachId, false);
}

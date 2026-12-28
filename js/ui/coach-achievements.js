// Conquistas no perfil do treinador: a grelha de treze emblemas por baixo da
// Identidade e o painel de detalhe do que estiver aberto.
//
// As contagens vêm de js/data/coach-achievements.js e são globais. A seleção
// de edição do perfil (coachStatsScope) não muda o tier: só acrescenta quanto
// essa edição deu e filtra a lista de provas.

let activeCoachAchievement = null;

function getAchievementIcon(id, tierId) {
    return `assets/achievements/${id}/${tierId}.webp`;
}

// Antes da Madeira mostra-se o ícone da Madeira apagado, para se ver o que há
// por ganhar.
function renderAchievementIcon(achievement, className) {
    let { definition, tier } = achievement;
    let tierId = tier?.id || achievementTiers[0].id;
    return `<img src="${getAchievementIcon(definition.id, tierId)}" alt="" class="${className}${tier ? "" : " is-locked"}" loading="lazy">`;
}

function formatAchievementCount(achievement) {
    return achievement.proximo === null
        ? `${achievement.total}`
        : `${achievement.total} / ${achievement.proximo}`;
}

function getAchievementScopeLabel(editionId) {
    return emgEditions.find((edition) => edition.id === editionId)?.nome || editionId.toUpperCase();
}

function renderAchievementTile(achievement, editionId) {
    let { definition, tier, porEdicao } = achievement;
    let ativo = activeCoachAchievement === definition.id;
    let daEdicao = editionId !== "all" ? porEdicao[editionId] || 0 : null;
    let largura = Math.round(achievement.progresso * 100);

    return `
        <button type="button" class="coach-achievement-tile${ativo ? " is-active" : ""}${tier ? "" : " is-locked"}"
            data-tier="${tier?.id || "nenhum"}" aria-pressed="${ativo}"
            onclick="toggleCoachAchievement('${definition.id}')">
            ${renderAchievementIcon(achievement, "coach-achievement-icon")}
            <span class="coach-achievement-name">${definition.nome}</span>
            <span class="coach-achievement-tier">${tier ? tier.nome : "Por desbloquear"}</span>
            <span class="coach-achievement-bar" aria-hidden="true"><span style="width: ${largura}%"></span></span>
            <span class="coach-achievement-count">${formatAchievementCount(achievement)}</span>
            ${daEdicao !== null ? `<span class="coach-achievement-edition">+${daEdicao} em ${getAchievementScopeLabel(editionId)}</span>` : ""}
        </button>
    `;
}

// Os tiers ganhos abrem-se em grande; os que faltam ficam apagados e parados.
function renderAchievementLadder(achievement) {
    let { definition, nivel } = achievement;
    return `
        <ol class="coach-achievement-ladder">
            ${achievementTiers.map((tier, index) => {
                let conteudo = `
                    <img src="${getAchievementIcon(definition.id, tier.id)}" alt="${tier.nome}" loading="lazy">
                    <span>${definition.limites[index]}</span>
                `;
                return `
                    <li class="${index <= nivel ? "is-reached" : ""}${index === nivel ? " is-current" : ""}" title="${tier.nome}: ${definition.limites[index]}">
                        ${index <= nivel
                            ? `<button type="button" onclick="openAchievementTierLightbox('${definition.id}', ${index})" aria-label="Ver ${tier.nome} em grande">${conteudo}</button>`
                            : conteudo}
                    </li>
                `;
            }).join("")}
        </ol>
    `;
}

// Onde o tier foi ganho, numa frase: o jogo, a jornada ou o prémio.
function describeAchievementUnlock(prova) {
    let competicao = coachCompetitionNames[prova.league.id] || prova.league.nome;
    let edicao = getAchievementScopeLabel(prova.league.editionId);
    if (prova.fixture) {
        let { fixture } = prova;
        return {
            quando: `Desbloqueado a ${escapeAttribute(fixture.date)}`,
            onde: `${escapeAttribute(fixture.home)} ${escapeAttribute(getFixtureScoreLabel(fixture))} ${escapeAttribute(fixture.away)}`,
            meta: `${competicao} · ${escapeAttribute(fixture.competition || "")} · ${edicao}`
        };
    }
    if (prova.award) {
        return {
            quando: "Desbloqueado no fim da competição",
            onde: `${escapeAttribute(prova.award)} · ${escapeAttribute(prova.detalhe)}`,
            meta: `${competicao} · ${edicao}`
        };
    }
    return {
        quando: `Desbloqueado · ${escapeAttribute(getLeagueXiRoundLabel(prova.league, prova.round))}`,
        onde: `Team of the Week · ${escapeAttribute(prova.detalhe)}`,
        meta: `${competicao} · ${edicao}`
    };
}

function openAchievementTierLightbox(id, index) {
    let achievement = buildCoachAchievements(getCoachById(selectedCoachId)).find((entry) => entry.definition.id === id);
    let tier = achievementTiers[index];
    let prova = achievement?.desbloqueios[index];
    if (!achievement || !tier || !prova) return;
    closeAchievementTierLightbox();

    let { quando, onde, meta } = describeAchievementUnlock(prova);
    let lightbox = document.createElement("div");
    lightbox.id = "achievementTierLightbox";
    // Reaproveita o lightbox dos troféus: fundo, centro e fechar ao clicar.
    lightbox.className = "trophy-lightbox achievement-lightbox";
    lightbox.dataset.tier = tier.id;
    lightbox.innerHTML = `
        <div class="trophy-lightbox-backdrop"></div>
        <div class="trophy-lightbox-content" role="dialog" aria-modal="true" aria-label="${achievement.definition.nome} · ${tier.nome}">
            <img src="${getAchievementIcon(id, tier.id)}" alt="${achievement.definition.nome} · ${tier.nome}">
            <span class="achievement-lightbox-tier">${tier.nome} · ${achievement.definition.limites[index]}</span>
            <strong class="achievement-lightbox-name">${achievement.definition.nome}</strong>
            <span class="achievement-lightbox-when">${quando}</span>
            <span class="achievement-lightbox-where">${onde}</span>
            <small class="achievement-lightbox-meta">${meta}</small>
        </div>
    `;
    document.body.appendChild(lightbox);
    lightbox.addEventListener("click", closeAchievementTierLightbox);
    openOverlay(lightbox, { onEscape: closeAchievementTierLightbox });
}

function closeAchievementTierLightbox() {
    let lightbox = document.getElementById("achievementTierLightbox");
    if (lightbox) closeOverlay(lightbox);
}

// Uma linha por prova: o jogo (que abre o relatório quando o há), a jornada do
// Team of the Week ou o prémio.
function renderAchievementProof(prova) {
    let { league, fixture, quantidade, detalhe } = prova;
    let competicao = coachCompetitionNames[league.id] || league.nome;
    let vezes = quantidade > 1 ? `<span class="coach-achievement-proof-amount">×${quantidade}</span>` : "";
    let nota = detalhe ? `<small>${escapeAttribute(detalhe)}</small>` : "";

    if (fixture) {
        let jogo = `${escapeAttribute(fixture.home)} <strong>${escapeAttribute(getFixtureScoreLabel(fixture))}</strong> ${escapeAttribute(fixture.away)}`;
        let meta = `${competicao} · ${escapeAttribute(fixture.date || "")} · ${escapeAttribute(fixture.competition || "")}`;
        let corpo = `<span class="coach-achievement-proof-main">${jogo}${vezes}</span><span class="coach-achievement-proof-meta">${meta}</span>${nota}`;
        return fixture.report
            ? `<li><button type="button" class="coach-achievement-proof is-clickable" onclick="openMatchReport('${fixture.report.id}')" title="Ver relatório">${corpo}</button></li>`
            : `<li><div class="coach-achievement-proof">${corpo}</div></li>`;
    }

    let titulo = prova.award
        ? `${escapeAttribute(prova.award)} · ${escapeAttribute(detalhe)}`
        : `${escapeAttribute(getLeagueXiRoundLabel(league, prova.round))}${vezes}`;
    let meta = prova.award ? `${competicao} · ${escapeAttribute(prova.equipa)}` : competicao;
    return `<li><div class="coach-achievement-proof"><span class="coach-achievement-proof-main">${titulo}</span><span class="coach-achievement-proof-meta">${meta}</span>${prova.award ? "" : nota}</div></li>`;
}

function renderAchievementDetail(achievement, editionId) {
    let { definition, tier, porEdicao } = achievement;
    let provas = achievement.provas.filter((prova) => editionId === "all" || prova.league.editionId === editionId);
    let edicoes = Object.entries(porEdicao)
        .map(([id, valor]) => `${getAchievementScopeLabel(id)}: ${valor}`).join(" · ");

    return `
        <article class="coach-achievement-detail" data-tier="${tier?.id || "nenhum"}">
            <header class="coach-achievement-detail-head">
                ${renderAchievementIcon(achievement, "coach-achievement-detail-icon")}
                <div>
                    <span class="coach-identity-label">Conquista</span>
                    <h5>${definition.nome}</h5>
                    <p>${definition.descricao}</p>
                    ${edicoes ? `<small>${edicoes}</small>` : ""}
                </div>
                <button type="button" class="coach-achievement-close" onclick="toggleCoachAchievement('${definition.id}')" aria-label="Fechar detalhe">&times;</button>
            </header>
            ${renderAchievementLadder(achievement)}
            <div class="coach-achievement-proofs">
                <span class="coach-identity-label">${editionId === "all" ? "De onde vem" : `De onde vem · ${getAchievementScopeLabel(editionId)}`}</span>
                ${provas.length
                    ? `<ul>${provas.map(renderAchievementProof).join("")}</ul>`
                    : `<p class="coach-achievement-empty">Nada a contar${editionId === "all" ? "" : " nesta edição"}.</p>`}
            </div>
        </article>
    `;
}

function renderCoachAchievementsMarkup(coach) {
    let editionId = coachStatsScope;
    let achievements = buildCoachAchievements(coach);
    const catalog = achievements.length ? achievements : achievementDefinitions.map(definition => ({ definition, nivel: -1 }));

    // Um grupo por tier atual, do mais alto para o mais baixo, e as que ainda
    // não têm tier no fim. Dentro de cada grupo, primeiro a que está mais
    // perto do tier seguinte; com o mesmo progresso fica a ordem das
    // definições, que é também a do Diamante, onde já não há seguinte.
    let grupos = [...achievementTiers.keys()].reverse().concat(-1)
        .map((nivel) => achievements
            .filter((achievement) => achievement.nivel === nivel)
            .sort((a, b) => b.progresso - a.progresso))
        .filter((grupo) => grupo.length);

    return `
        <section class="coach-stats-section coach-achievements-section" data-coach-achievements="${coach.id}">
            <h4 class="coach-stats-section-title">Conquistas</h4>
            <details class="achievement-catalog">
                <summary>Ver todas as Conquistas · ${catalog.length}</summary>
                ${catalog.map(item => `<article data-tier="${item.tier?.id || "nenhum"}">
                    <h5>${item.definition.nome} · ${item.tier?.nome || "Por desbloquear"}</h5>
                    <p>${item.definition.descricao}</p>${renderAchievementLadder(item)}
                </article>`).join("")}
            </details>
            ${grupos.map((grupo) => {
                let tier = grupo[0].tier;
                let ativa = grupo.find((achievement) => achievement.definition.id === activeCoachAchievement);
                // O detalhe abre por baixo do grupo do emblema clicado, não no
                // fim da secção, para não ficar longe dele.
                return `
                    <div class="coach-achievements-group" data-tier="${tier?.id || "nenhum"}">
                        <h5 class="coach-achievements-group-title">${tier ? tier.nome : "Por desbloquear"}<span>${grupo.length}</span></h5>
                        <div class="coach-achievements-grid">
                            ${grupo.map((achievement) => renderAchievementTile(achievement, editionId)).join("")}
                        </div>
                        ${ativa ? renderAchievementDetail(ativa, editionId) : ""}
                    </div>
                `;
            }).join("")}
        </section>
    `;
}

function toggleCoachAchievement(id) {
    activeCoachAchievement = activeCoachAchievement === id ? null : id;
    let section = document.querySelector("[data-coach-achievements]");
    let coach = getCoachById(selectedCoachId);
    if (!section || !coach) return;
    const expanded = section.querySelector(".achievement-catalog").open;
    section.outerHTML = renderCoachAchievementsMarkup(coach);
    document.querySelector("[data-coach-achievements] .achievement-catalog").open = expanded;
    if (activeCoachAchievement) {
        document.querySelector(".coach-achievement-detail")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
}

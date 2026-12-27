let musicStarted = false;
let isMuted = false;
const MUTE_STORAGE_KEY = "fm-draw-muted";

function getMusicElement() {
    return document.getElementById("bgmusic");
}

// Há um botão de som por sorteio, por isso isto anda por classe e não por id:
// dois ids iguais não são válidos e só o primeiro responderia.
function syncMuteButton() {
    document.querySelectorAll(".mute-btn").forEach((btn) => {
        btn.classList.toggle("is-muted", isMuted);
        btn.setAttribute("aria-label", isMuted ? "Ativar música" : "Silenciar música");
    });
}

function applyMuteState() {
    let music = getMusicElement();
    if (!music) return;
    music.muted = isMuted;
    syncMuteButton();
}

function persistMuteState() {
    try {
        sessionStorage.setItem(MUTE_STORAGE_KEY, String(isMuted));
    } catch (_) {}
}

function restoreMuteState() {
    try {
        isMuted = sessionStorage.getItem(MUTE_STORAGE_KEY) === "true";
    } catch (_) {
        isMuted = false;
    }
    applyMuteState();
}

// A faixa é uma por sorteio, não uma por aba: os dois sorteios vivem na mesma
// aba e a escolha está no activeDrawId (js/ui/draw-selector.js). O <audio> é um
// só, muda-se-lhe o src.
//
// Começa no que está escrito no index.html, para a primeira reprodução do
// sorteio da Croácia não voltar a atribuir o mesmo src e reiniciar a faixa.
let currentDrawTrack = "./assets/audio/ucl.mp3";

function getDrawTrack(tab) {
    return (tab || getTabFromHash()) === "draw" ? getActiveDraw().track : null;
}

function isDrawTabCompleted() {
    return getActiveDraw().completed();
}

// O tab vem por argumento porque o setActiveTab chama isto antes do
// history.pushState: nessa altura o location.hash ainda é o da aba anterior.
function tryPlayDrawMusic(tab) {
    let track = getDrawTrack(tab);
    if (!track || isDrawTabCompleted()) return;

    let music = getMusicElement();
    if (!music) return;

    if (currentDrawTrack !== track) {
        currentDrawTrack = track;
        music.src = track;
    }

    music.volume = 0.13;
    music.muted = isMuted;

    let attempt = music.play();
    if (attempt && typeof attempt.then === "function") {
        attempt
            .then(() => {
                musicStarted = true;
            })
            .catch(() => {
                musicStarted = false;
            });
    } else {
        musicStarted = !music.paused;
    }
}

function syncDrawMusic() {
    let music = getMusicElement();
    if (!music) return;

    applyMuteState();

    // Trocar para um sorteio já concluído tem de parar a faixa do anterior, e
    // não só deixar de tocar a nova.
    if (getDrawTrack() && !isDrawTabCompleted()) {
        tryPlayDrawMusic();
    } else {
        music.pause();
    }
}

function bindMusicRecovery() {
    ["pointerdown", "touchstart", "keydown"].forEach((eventName) => {
        document.addEventListener(eventName, () => {
            if (getDrawTrack()) {
                let music = getMusicElement();
                if (music && music.paused && !isMuted) {
                    tryPlayDrawMusic();
                }
            }
        }, { passive: true });
    });

    window.addEventListener("pageshow", () => {
        if (getDrawTrack()) {
            syncDrawMusic();
        }
    });

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && getDrawTrack()) {
            syncDrawMusic();
        }
    });
}

function toggleMute() {
    isMuted = !isMuted;
    applyMuteState();
    persistMuteState();

    if (!isMuted && getDrawTrack()) {
        tryPlayDrawMusic();
    }
}

const TAB_HASHES = { home: "#home", draw: "#sorteio", coaches: "#treinadores", general: "#classificacao", past: "#ligas", duel: "#frente-a-frente", summary: "#resumo" };
const HASH_TO_TAB = Object.fromEntries(Object.entries(TAB_HASHES).map(([tab, hash]) => [hash, tab]));

function toggleHomeMenu(open = document.getElementById("homeMenu").getAttribute("aria-expanded") !== "true") {
    document.getElementById("homeMenu").setAttribute("aria-expanded", String(open));
}

document.addEventListener("keydown", (event) => {
    const menu = document.getElementById("homeMenu");
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
        toggleHomeMenu(false);
        menu.focus();
    }
});

function setActiveTab(tab, pushState) {
    if (!Object.hasOwn(TAB_HASHES, tab)) tab = "home";
    const changed = !document.getElementById(tab + "View").classList.contains("active");
    if (changed) {
        for (const overlay of [...overlayStack].reverse()) overlay.onEscape?.();
        closeMainLeagueMenu();
        removeStandingsTooltip();
    }
    toggleHomeMenu(false);
    document.getElementById("siteShell").classList.toggle("on-home", tab === "home");
    document.getElementById("editionSelector").hidden = !["general", "summary", "duel"].includes(tab);
    for (const key of Object.keys(TAB_HASHES)) {
        const button = document.getElementById(key + "TabBtn");
        document.getElementById(key + "View").classList.toggle("active", key === tab);
        button.classList.toggle("active", key === tab);
        button.setAttribute("aria-current", key === tab ? "page" : "false");
    }
    if (tab === "past") {
        if (document.getElementById("leaguePanel").dataset.league) scheduleLeagueLiveAutoAdvance(leagues.find((league) => league.id === activeLeagueId));
        else if (!document.getElementById("leagueSelector").innerHTML) showLeagueGallery();
    } else {
        stopLeagueLiveAutoAdvance();
    }

    if (tab === "draw") {
        // O renderDrawSelector mostra o sorteio escolhido e manda-o desenhar-se.
        renderDrawSelector();
        tryPlayDrawMusic(tab);
    } else {
        let music = getMusicElement();
        if (music) {
            music.pause();
        }
    }

    if (pushState !== false && changed) {
        history.pushState(null, "", TAB_HASHES[tab]);
        window.scrollTo?.(0, 0);
    }
}

function getTabFromHash() {
    return HASH_TO_TAB[location.hash] || "home";
}

window.addEventListener("popstate", () => setActiveTab(getTabFromHash(), false));

function formatPoints(points) {
    return points > 0 ? `+${points}` : `${points}`;
}

function getPointsClass(points) {
    if (points > 0) return "positive";
    if (points < 0) return "negative";
    return "neutral";
}

function escapeAttribute(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function bindCoachLinks(scope = document) {
    scope.querySelectorAll(".coach-link").forEach((link) => {
        if (link.dataset.bound === "true") return;
        link.addEventListener("click", () => {
            let coachId = link.dataset.coachId;
            openCoachModal(coachId);
        });
        link.dataset.bound = "true";
    });
}

let overlayStack = [];

function openOverlay(el, { show, onEscape } = {}) {
    if (!el) return;
    if (show === "hidden") el.hidden = false;
    else if (show === "class") el.classList.add("active");
    if (overlayStack.some((entry) => entry.el === el)) return;
    removeStandingsTooltip();
    overlayStack.push({ el, onEscape, opener: document.activeElement });
    document.body.classList.add("modal-open");
    el.scrollTop = 0;
    el.setAttribute("tabindex", "-1");
    el.focus?.({ preventScroll: true });
}

function closeOverlay(el, { show } = {}) {
    if (!el) return;
    const top = overlayStack.at(-1);
    if (top?.el === el) removeStandingsTooltip();
    overlayStack = overlayStack.filter((entry) => entry.el !== el);
    if (show === "hidden") el.hidden = true;
    else if (show === "class") el.classList.remove("active");
    else el.remove();
    if (!overlayStack.length) document.body.classList.remove("modal-open");
    if (top?.el === el && top.opener?.isConnected) top.opener.focus({ preventScroll: true });
}

document.addEventListener("keydown", (event) => {
    // Native modal dialogs own Escape and Tab while open above a custom overlay.
    if (event.target.closest?.("dialog[open]")) return;
    const top = overlayStack.at(-1);
    if (event.key === "Escape") {
        if (top && !document.querySelector(".league-main-select-wrap.open")) top.onEscape?.();
        else {
            const trigger = document.querySelector(".league-main-select-wrap.open .league-main-select");
            closeMainLeagueMenu();
            trigger?.focus({ preventScroll: true });
        }
    }
    if (!top || event.key !== "Tab") return;
    const items = [...top.el.querySelectorAll("a[href], button, select, input, textarea, summary, [tabindex]")]
        .filter((item) => item.tabIndex >= 0 && !item.disabled && item.getClientRects().length);
    const index = items.indexOf(document.activeElement);
    if (index < 0 || (event.shiftKey ? index === 0 : index === items.length - 1)) {
        event.preventDefault();
        (event.shiftKey ? items.at(-1) : items[0])?.focus();
    }
});

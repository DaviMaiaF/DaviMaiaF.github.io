"use strict";

// Trajetória (git log): filtros por tipo e navegação com as setas.
// Sem JavaScript a lista continua completa e legível.
(() => {
  const tools = document.querySelector("[data-timeline-tools]");
  const list = document.querySelector(".gitlog");
  if (!tools || !list) return;

  const commits = Array.from(list.querySelectorAll(".gitlog__commit"));
  const filters = Array.from(tools.querySelectorAll("[data-filter]"));
  const status = tools.querySelector("[data-timeline-status]");
  const visible = () => commits.filter((commit) => !commit.hidden);

  tools.hidden = false;

  // Roving tabindex: só um commit entra na ordem do Tab; as setas andam entre eles.
  const setCurrent = (commit, { focus = false } = {}) => {
    commits.forEach((item) => {
      item.tabIndex = item === commit ? 0 : -1;
      item.classList.toggle("is-current", item === commit);
    });
    if (focus && commit) commit.focus();
  };

  const applyFilter = (type) => {
    filters.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === type)));
    commits.forEach((commit) => {
      commit.hidden = type !== "todos" && commit.dataset.type !== type;
    });
    const shown = visible();
    commits.forEach((commit) => commit.classList.toggle("is-last", commit === shown[shown.length - 1]));
    setCurrent(shown[0]);
    status.textContent = window.i18n.t("tl.status", { shown: shown.length, total: commits.length });
  };

  filters.forEach((button) => {
    button.addEventListener("click", () => applyFilter(button.dataset.filter));
  });

  list.addEventListener("keydown", (event) => {
    const shown = visible();
    const index = shown.indexOf(document.activeElement);
    if (index === -1) return;

    const moves = {
      ArrowDown: Math.min(index + 1, shown.length - 1),
      ArrowUp: Math.max(index - 1, 0),
      Home: 0,
      End: shown.length - 1,
    };
    if (!(event.key in moves)) return;

    event.preventDefault();
    setCurrent(shown[moves[event.key]], { focus: true });
  });

  // Clicar num item também o torna o atual (sem roubar cliques em links).
  list.addEventListener("click", (event) => {
    const commit = event.target.closest(".gitlog__commit");
    if (commit && !event.target.closest("a")) setCurrent(commit, { focus: true });
  });

  applyFilter("todos");
  status.textContent = "";
})();

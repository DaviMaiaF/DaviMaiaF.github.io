"use strict";

(() => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));

  // Menu do celular: abre e fecha pelo botão.
  const setMenuOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };

  toggle.addEventListener("click", () => {
    setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Fecha o menu depois de escolher uma seção.
  links.forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));

  // Esc fecha o menu e devolve o foco ao botão.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  // Marca no menu a seção que está na tela.
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const markCurrent = (id) => {
    links.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => markCurrent(entry.target.id));
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );

  sections.forEach((section) => observer.observe(section));

  renderProjects();
})();

/* ------------------------------------------------------------------------
   Projetos: lidos de data/projects.json
   ------------------------------------------------------------------------ */

// Cria um elemento com classe, texto e filhos (sem innerHTML).
function el(tag, { className, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  if (attrs) Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  children.filter(Boolean).forEach((child) => node.append(child));
  return node;
}

function link(href, text) {
  return el("a", { text, attrs: { href } });
}

function projectLinks(project) {
  const links = [];
  if (project.repo) links.push(link(project.repo, "repositório"));
  if (project.demo) links.push(link(project.demo, "ver online"));
  return links;
}

function buildReadme(project, panelId) {
  const links = projectLinks(project);

  return el("div", { className: "projects__readme", attrs: { id: panelId, hidden: "" } }, [
    el("p", { className: "readme__cmd", text: `$ cat ${project.folder}/README.md`, attrs: { "aria-hidden": "true" } }),
    project.highlights.length
      ? el("ul", { className: "readme__highlights" }, project.highlights.map((item) => el("li", { text: item })))
      : null,
    project.team ? el("p", { className: "readme__team", text: project.team }) : null,
    el("ul", { className: "tags", attrs: { "aria-label": "Tecnologias" } }, project.stack.map((item) => el("li", { text: item }))),
    el("p", { className: "readme__links" },
      links.length ? links : [el("span", { className: "readme__private", text: "Código privado." })]
    ),
  ]);
}

function buildFolder(project) {
  const panelId = `readme-${project.id}`;
  // Linha legível sem abrir: nome, público/privado, pasta e resumo.
  const button = el("button", {
    className: "projects__folder",
    attrs: { type: "button", "aria-expanded": "false", "aria-controls": panelId },
  }, [
    el("span", { className: "projects__top" }, [
      el("span", { className: "projects__name", text: project.name }),
      el("span", { className: project.public ? "badge" : "badge badge--muted", text: project.public ? "público" : "privado" }),
      el("span", { className: "projects__folder-name", text: `~/projetos/${project.folder}`, attrs: { "aria-hidden": "true" } }),
    ]),
    el("span", { className: "projects__summary", text: project.summary }),
    el("span", { className: "projects__toggle", text: "detalhes", attrs: { "aria-hidden": "true" } }),
  ]);
  const readme = buildReadme(project, panelId);

  button.addEventListener("click", () => {
    setFolderOpen(button, button.getAttribute("aria-expanded") !== "true");
  });

  const heading = el("h3", { className: "projects__heading" }, [button]);
  return el("li", { className: "projects__item", attrs: { id: `projeto-${project.id}` } }, [heading, readme]);
}

function setFolderOpen(button, open) {
  button.setAttribute("aria-expanded", String(open));
  document.getElementById(button.getAttribute("aria-controls")).hidden = !open;
}

function buildOther(project) {
  const links = projectLinks(project);
  const parts = [
    el("span", { className: "others__name", text: project.name }),
    document.createTextNode(" — "),
    el("span", { className: "others__summary", text: project.summary }),
  ];
  if (links.length) {
    parts.push(document.createTextNode(" "));
    const linkBox = el("span", { className: "others__links" });
    links.forEach((item, index) => {
      if (index) linkBox.append(" · ");
      linkBox.append(item);
    });
    parts.push(linkBox);
  }
  return el("li", {}, parts);
}

// Abre o README do projeto indicado no endereço (#projeto-...).
function openProjectFromHash() {
  if (!location.hash.startsWith("#projeto-")) return;
  const item = document.getElementById(location.hash.slice(1));
  const button = item && item.querySelector(".projects__folder");
  if (!button) return;
  setFolderOpen(button, true);
  // Rolagem imediata: a suave do CSS é interrompida enquanto a página ainda carrega.
  item.scrollIntoView({ behavior: "instant", block: "start" });
}

async function renderProjects() {
  const featuredBox = document.querySelector("[data-projects]");
  const othersBox = document.querySelector("[data-others]");
  if (!featuredBox) return;

  try {
    const response = await fetch("data/projects.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    featuredBox.append(el("ul", { className: "projects__list" }, data.featured.map(buildFolder)));
    data.others.forEach((project) => othersBox.append(buildOther(project)));

    openProjectFromHash();
    window.addEventListener("hashchange", openProjectFromHash);
  } catch (error) {
    featuredBox.append(el("p", { className: "output" }, [
      document.createTextNode("Não foi possível carregar os projetos. Veja os repositórios em "),
      link("https://github.com/DaviMaiaF", "github.com/DaviMaiaF"),
      document.createTextNode("."),
    ]));
  }
}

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

  // Tema claro/escuro. Sem escolha salva, segue o sistema.
  const root = document.documentElement;
  const themeToggle = document.querySelector(".theme-toggle");
  const systemLight = window.matchMedia("(prefers-color-scheme: light)");

  const currentTheme = () => root.dataset.theme || (systemLight.matches ? "light" : "dark");

  const syncThemeToggle = () => {
    themeToggle.setAttribute("aria-pressed", String(currentTheme() === "light"));
  };

  themeToggle.addEventListener("click", () => {
    const next = currentTheme() === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch (error) {
      /* localStorage indisponível: a escolha vale só nesta visita */
    }
    syncThemeToggle();
  });

  // Se o sistema mudar e não houver escolha salva, acompanha.
  systemLight.addEventListener("change", syncThemeToggle);

  syncThemeToggle();
})();

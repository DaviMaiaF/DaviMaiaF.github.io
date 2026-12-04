"use strict";

// Tradução PT/EN. O HTML já vem em português; os textos dos dois idiomas
// ficam em data/i18n.json. O idioma inicial é decidido no <head>.
//
// - data-i18n="chave"                → troca o texto do elemento
// - data-i18n-attr="atributo:chave"  → troca atributos (aria-label, alt, content)
// - i18n.t("chave", { var })         → texto para o JavaScript
// - i18n.tx(campo)                   → campo { pt, en } dos dados de projetos
window.i18n = (() => {
  const root = document.documentElement;
  let lang = root.dataset.lang === "en" ? "en" : "pt";
  let strings = { pt: {}, en: {} };

  const t = (key, vars = {}) => {
    const text = strings[lang][key] ?? strings.pt[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? String(vars[name]) : ""));
  };

  const tx = (field) =>
    field && typeof field === "object" && !Array.isArray(field) ? field[lang] ?? field.pt : field;

  const apply = () => {
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-attr]").forEach((node) => {
      node.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":").map((part) => part.trim());
        node.setAttribute(attr, t(key));
      });
    });
    root.lang = lang === "en" ? "en" : "pt-BR";
    root.dataset.lang = lang;
  };

  const setLang = (next) => {
    if (next === lang) return;
    lang = next;
    try {
      localStorage.setItem("lang", next);
    } catch (error) {
      /* sem localStorage: vale só nesta visita */
    }
    // Mantém ?lang=en no endereço para quem copiar o link.
    const url = new URL(location.href);
    if (next === "en") url.searchParams.set("lang", "en");
    else url.searchParams.delete("lang");
    history.replaceState(null, "", url);

    apply();
    document.dispatchEvent(new CustomEvent("i18n:change", { detail: { lang } }));
  };

  const ready = fetch("data/i18n.json")
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then((data) => {
      strings = data;
      apply();
    })
    .catch(() => {
      // Sem traduções: fica o português do HTML.
      lang = "pt";
      root.lang = "pt-BR";
      root.dataset.lang = "pt";
    })
    .finally(() => root.classList.remove("i18n-pending"));

  const toggle = document.querySelector(".lang-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => ready.then(() => setLang(lang === "en" ? "pt" : "en")));
  }

  return {
    ready,
    t,
    tx,
    setLang,
    get lang() {
      return lang;
    },
  };
})();

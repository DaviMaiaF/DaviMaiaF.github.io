"use strict";

// Terminal digitável: um extra. Tudo o que ele mostra também está na página.
// Usa el() e link() de main.js e as traduções de i18n.js.
(() => {
  const { t, tx } = window.i18n;
  const dialog = document.getElementById("terminal");
  const opener = document.querySelector(".terminal-open");
  if (!dialog || !opener || typeof dialog.showModal !== "function") {
    if (opener) opener.hidden = true; // navegador sem <dialog>: esconde o extra
    return;
  }

  const output = dialog.querySelector(".term__output");
  const form = dialog.querySelector(".term__form");
  const input = dialog.querySelector(".term__input");
  const closeButton = dialog.querySelector(".term__close");

  // Seções da página (id) e os nomes aceitos no cd, em português e em inglês.
  const sectionAliases = {
    inicio: "inicio", home: "inicio",
    habilidades: "habilidades", skills: "habilidades",
    trajetoria: "trajetoria", journey: "trajetoria",
    projetos: "projetos", projects: "projetos",
    certificados: "certificados", certificates: "certificados",
    recomendacoes: "recomendacoes", recommendations: "recomendacoes",
    contato: "contato", contact: "contato",
  };
  const sectionNames = () =>
    window.i18n.lang === "en"
      ? ["home", "skills", "journey", "projects", "certificates", "recommendations", "contact"]
      : ["inicio", "habilidades", "trajetoria", "projetos", "certificados", "recomendacoes", "contato"];

  const contacts = [
    ["e-mail", "mailto:maiadavi7@gmail.com", "maiadavi7@gmail.com"],
    ["linkedin", "https://www.linkedin.com/in/davimaiaf", "linkedin.com/in/davimaiaf"],
    ["github", "https://github.com/DaviMaiaF", "github.com/DaviMaiaF"],
  ];

  let projects = [];
  let navigated = false; // um comando levou a uma parte da página
  const commandHistory = [];
  let historyIndex = 0;

  // Tira acentos e caixa: "Trajetória" e "trajetoria" valem igual.
  const normalize = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

  /* ---------------- Saída ---------------- */

  const line = (...children) => {
    const node = el("p", { className: "term__line" }, children.map((child) =>
      typeof child === "string" ? document.createTextNode(child) : child
    ));
    output.append(node);
    return node;
  };

  const muted = (text) => el("span", { className: "term__muted", text });
  const strong = (text) => el("span", { className: "term__strong", text });

  // Link que leva a uma parte da página e fecha o terminal.
  const pageLink = (hash, text) => {
    const anchor = link(hash, text);
    anchor.addEventListener("click", () => {
      navigated = true;
      dialog.close();
    });
    return anchor;
  };

  const scrollToEnd = () => {
    output.scrollTop = output.scrollHeight;
  };

  /* ---------------- Comandos ---------------- */

  const commands = {
    help: {
      run() {
        line(t("term.available"));
        Object.keys(commands).forEach((name) => {
          line(strong(shownName(name).padEnd(10, " ")), muted(t(`term.about.${name}`)));
        });
        line(muted(t("term.tip")));
      },
    },
    whoami: {
      run() {
        line(strong("Davi Maia de Figueiredo"));
        line(t("term.whoami.role"));
        line(t("term.whoami.now"));
      },
    },
    ls: {
      run() {
        if (!projects.length) {
          line(muted(t("term.ls.loading")));
          return;
        }
        projects.forEach((project) => {
          line(strong(`${project.folder}/`.padEnd(24, " ")), muted(tx(project.name)));
        });
        line(muted(t("term.ls.hint")));
      },
    },
    cat: {
      args: () => projects.map((project) => project.folder),
      run(arg) {
        if (!arg) {
          line(t("term.cat.noArg"));
          return;
        }
        const wanted = normalize(arg).replace(/\/?(readme\.md)?$/, "").replace(/\/$/, "");
        const project = projects.find((item) =>
          item.folder === wanted || normalize(item.name.pt ?? item.name) === wanted || normalize(tx(item.name)) === wanted
        );
        if (!project) {
          line(t("term.cat.notFound", { arg }));
          return;
        }
        line(strong(tx(project.name)), muted(`  (${t(project.public ? "proj.public" : "proj.private")})`));
        line(tx(project.summary));
        const links = [pageLink(`#projeto-${project.id}`, t("term.cat.onPage"))];
        if (project.repo) links.push(link(project.repo, t("proj.repo")));
        if (project.demo) links.push(link(project.demo, t("proj.demo")));
        const linkLine = line();
        links.forEach((item, index) => {
          if (index) linkLine.append(" · ");
          linkLine.append(item);
        });
      },
    },
    cd: {
      args: () => sectionNames(),
      run(arg) {
        const target = normalize(arg || "~").replace(/^~\/?/, "");
        const id = target === "" ? "inicio" : sectionAliases[target];
        if (!id) {
          line(t("term.cd.notFound", { arg, list: sectionNames().join(", ") }));
          return;
        }
        navigated = true;
        dialog.close();
        history.replaceState(null, "", `${location.search}#${id}`);
        document.getElementById(id).scrollIntoView();
      },
    },
    contato: {
      run() {
        contacts.forEach(([label, href, text]) => line(strong(label.padEnd(10, " ")), link(href, text)));
      },
    },
    clear: {
      run() {
        output.replaceChildren();
      },
    },
    sudo: {
      run() {
        line(t("term.sudo.denied"));
        line(muted(t("term.sudo.joke")), pageLink("#contato", t("term.sudo.link")), muted("."));
      },
    },
    exit: {
      run() {
        dialog.close();
      },
    },
  };

  // "contact" também funciona, e é o nome mostrado quando o site está em inglês.
  const commandAliases = { contact: "contato" };
  const shownName = (name) => (window.i18n.lang === "en" && name === "contato" ? "contact" : name);

  const run = (raw) => {
    const text = raw.trim();
    line(el("span", { className: "term__echo", text: "$ " }), text);
    if (!text) return;

    const [name, ...rest] = text.split(/\s+/);
    const wanted = normalize(name);
    const command = commands[commandAliases[wanted] ?? wanted];
    if (command) {
      command.run(rest.join(" "));
    } else {
      line(t("term.notFound", { name }));
    }
  };

  /* ---------------- Completar com Tab ---------------- */

  const complete = () => {
    const parts = input.value.split(/\s+/);
    let options;

    if (parts.length <= 1) {
      const prefix = normalize(parts[0] || "");
      options = Object.keys(commands).map(shownName).filter((name) => name.startsWith(prefix));
      if (options.length === 1) input.value = `${options[0]} `;
    } else {
      const command = commands[commandAliases[normalize(parts[0])] ?? normalize(parts[0])];
      if (!command || !command.args) return;
      const prefix = normalize(parts.slice(1).join(" "));
      options = command.args().filter((name) => name.startsWith(prefix));
      if (options.length === 1) input.value = `${parts[0]} ${options[0]}`;
    }

    if (options.length > 1) {
      line(muted(options.join("   ")));
      scrollToEnd();
    }
  };

  /* ---------------- Eventos ---------------- */

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value;
    if (value.trim()) commandHistory.push(value);
    historyIndex = commandHistory.length;
    input.value = "";
    run(value);
    scrollToEnd();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Tab" && input.value.trim()) {
      event.preventDefault();
      complete();
    } else if (event.key === "ArrowUp" && commandHistory.length) {
      event.preventDefault();
      historyIndex = Math.max(historyIndex - 1, 0);
      input.value = commandHistory[historyIndex];
    } else if (event.key === "ArrowDown" && commandHistory.length) {
      event.preventDefault();
      historyIndex = Math.min(historyIndex + 1, commandHistory.length);
      input.value = commandHistory[historyIndex] || "";
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      output.replaceChildren();
    }
  });

  opener.addEventListener("click", () => {
    dialog.showModal();
    if (!output.childElementCount) {
      line(t("term.welcome"));
      line(t("term.welcomeA"), strong("help"), t("term.welcomeB"));
    }
    input.focus();
  });

  closeButton.addEventListener("click", () => dialog.close());

  // Clicar fora da janela fecha.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Ao fechar, o foco volta para o botão que abriu, a menos que um comando
  // tenha levado a outra parte da página.
  dialog.addEventListener("close", () => {
    if (!navigated) opener.focus();
    navigated = false;
  });

  fetch("data/projects.json")
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then((data) => {
      projects = data.featured;
    })
    .catch(() => {
      /* sem projetos: ls e cat avisam */
    });
})();

"use strict";

// Terminal digitável: um extra. Tudo o que ele mostra também está na página.
// Usa el() e link() de main.js.
(() => {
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

  const sections = {
    inicio: "Início",
    habilidades: "Habilidades",
    trajetoria: "Trajetória",
    projetos: "Projetos",
    certificados: "Certificados",
    contato: "Contato",
  };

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
      about: "mostra esta lista",
      run() {
        line("Comandos disponíveis:");
        Object.entries(commands).forEach(([name, command]) => {
          line(strong(name.padEnd(10, " ")), muted(command.about));
        });
        line(muted("Dica: Tab completa, ↑ ↓ repetem comandos, Esc fecha."));
      },
    },
    whoami: {
      about: "quem é o Davi",
      run() {
        line(strong("Davi Maia de Figueiredo"));
        line("Engenheiro de software · dados, segurança e desenvolvimento. Brasília – DF.");
        line("Estagiário de ciência de dados e desenvolvimento no TCU, procurando a primeira vaga júnior.");
      },
    },
    ls: {
      about: "lista os projetos",
      run() {
        if (!projects.length) {
          line(muted("Carregando projetos... tente de novo em um instante."));
          return;
        }
        projects.forEach((project) => {
          line(strong(`${project.folder}/`.padEnd(24, " ")), muted(project.name));
        });
        line(muted("Use cat <projeto> para ver um deles, por exemplo: cat decada"));
      },
    },
    cat: {
      about: "mostra um projeto (cat decada)",
      args: () => projects.map((project) => project.folder),
      run(arg) {
        if (!arg) {
          line("Diga qual projeto, por exemplo: cat decada. Use ls para ver a lista.");
          return;
        }
        const wanted = normalize(arg).replace(/\/?(readme\.md)?$/, "").replace(/\/$/, "");
        const project = projects.find((item) => item.folder === wanted || normalize(item.name) === wanted);
        if (!project) {
          line(`cat: ${arg}: projeto não encontrado. Use ls para ver a lista.`);
          return;
        }
        line(strong(project.name), muted(project.public ? "  (público)" : "  (privado)"));
        line(project.summary);
        const links = [pageLink(`#projeto-${project.id}`, "ver na página")];
        if (project.repo) links.push(link(project.repo, "repositório"));
        if (project.demo) links.push(link(project.demo, "ver online"));
        const linkLine = line();
        links.forEach((item, index) => {
          if (index) linkLine.append(" · ");
          linkLine.append(item);
        });
      },
    },
    cd: {
      about: "vai para uma seção (cd projetos)",
      args: () => Object.keys(sections),
      run(arg) {
        const target = normalize(arg || "~");
        const id = target === "~" || target === "" ? "inicio" : target.replace(/^~\//, "");
        if (!(id in sections)) {
          line(`cd: ${arg}: seção não encontrada. Seções: ${Object.keys(sections).join(", ")}`);
          return;
        }
        navigated = true;
        dialog.close();
        history.replaceState(null, "", `#${id}`);
        document.getElementById(id).scrollIntoView();
      },
    },
    contato: {
      about: "e-mail, LinkedIn e GitHub",
      run() {
        contacts.forEach(([label, href, text]) => line(strong(label.padEnd(10, " ")), link(href, text)));
      },
    },
    clear: {
      about: "limpa a tela",
      run() {
        output.replaceChildren();
      },
    },
    sudo: {
      about: "tenta virar administrador",
      run() {
        line("davi não está no arquivo sudoers. Este incidente será reportado.");
        line(muted("Brincadeira. Mas se quiser contratar alguém júnior, "), pageLink("#contato", "fale comigo"), muted("."));
      },
    },
    exit: {
      about: "fecha o terminal",
      run() {
        dialog.close();
      },
    },
  };

  const run = (raw) => {
    const text = raw.trim();
    line(el("span", { className: "term__echo", text: "$ " }), text);
    if (!text) return;

    const [name, ...rest] = text.split(/\s+/);
    const command = commands[normalize(name)];
    if (command) {
      command.run(rest.join(" "));
    } else {
      line(`${name}: comando não encontrado. Digite help para ver os comandos.`);
    }
  };

  /* ---------------- Completar com Tab ---------------- */

  const complete = () => {
    const value = input.value;
    const parts = value.split(/\s+/);
    let options;
    let prefix;

    if (parts.length <= 1) {
      prefix = normalize(parts[0] || "");
      options = Object.keys(commands).filter((name) => name.startsWith(prefix));
      if (options.length === 1) input.value = `${options[0]} `;
    } else {
      const command = commands[normalize(parts[0])];
      if (!command || !command.args) return;
      prefix = normalize(parts.slice(1).join(" "));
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
      line("Bem-vindo! Este terminal é um extra: tudo o que ele mostra também está na página.");
      line("Digite ", strong("help"), " e aperte Enter para ver os comandos.");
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

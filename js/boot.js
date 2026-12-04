"use strict";

// Abertura em estilo boot do Linux. O CSS faz a animação e esconde a tela
// sozinho; aqui só tratamos "pular" e marcamos a sessão para não repetir.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("is-booting")) return;

  const boot = document.getElementById("boot");
  const skip = boot.querySelector(".boot__skip");

  try {
    sessionStorage.setItem("booted", "1");
  } catch (error) {
    /* sem sessionStorage: a abertura pode repetir, sem problema */
  }

  const finish = () => {
    if (!root.classList.contains("is-booting")) return;
    const hadFocus = boot.contains(document.activeElement);
    root.classList.remove("is-booting");
    document.removeEventListener("keydown", onKey);
    // Quem pulou pelo teclado continua no começo da página.
    if (hadFocus) document.getElementById("conteudo").focus();
  };

  const onKey = (event) => {
    if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      finish();
    }
  };

  skip.addEventListener("click", finish);
  boot.addEventListener("pointerdown", finish);
  document.addEventListener("keydown", onKey);
  boot.addEventListener("animationend", (event) => {
    if (event.target === boot) finish();
  });
})();

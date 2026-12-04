# davimaiaf.github.io

Portfólio pessoal de **Davi Maia de Figueiredo**, engenheiro de software (UCB) em busca da
primeira vaga júnior em dados, segurança ou desenvolvimento.

O site imita um terminal Linux: cada seção é um comando (`whoami`, `neofetch`, `git log`,
`ls`, `ssh`). Mesmo assim, ninguém precisa digitar nada para navegar: o menu e os botões
ficam sempre visíveis.

**Site:** https://davimaiaf.github.io/ · em inglês: https://davimaiaf.github.io/?lang=en

## Stack

HTML, CSS e JavaScript puros, sem build e sem dependências. Publicado no GitHub Pages.

```
index.html              página única com as seções (em português)
css/style.css           estilos
js/i18n.js              troca PT/EN
js/main.js              menu e lista de projetos
js/boot.js              abertura em estilo boot (pulável)
js/timeline.js          filtros e setas na trajetória
js/terminal.js          terminal digitável (extra)
data/i18n.json          textos da página em pt e en
data/projects.json      projetos, com textos em pt e en
scripts/check_i18n.py   confere se nenhum texto ficou sem tradução
assets/img/             foto otimizada
```

## Traduções

O HTML fica em português. Cada texto traduzível tem `data-i18n="chave"` (ou
`data-i18n-attr="atributo:chave"`), e os dois idiomas ficam em `data/i18n.json`. Ao mudar um
texto, mude o HTML e as duas línguas no JSON, e rode:

```bash
python3 scripts/check_i18n.py
```

O script falha se faltar tradução ou se o português do HTML e o do JSON divergirem.

## Rodar localmente

Como a página lê arquivos em `data/`, sirva a pasta por HTTP em vez de abrir o arquivo direto:

```bash
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.

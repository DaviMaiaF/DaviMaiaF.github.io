# davimaiaf.github.io

Portfólio pessoal de **Davi Maia de Figueiredo**, engenheiro de software (UCB) em busca da
primeira vaga júnior em dados, segurança ou desenvolvimento.

O site imita um terminal Linux: cada seção é um comando (`whoami`, `neofetch`, `git log`,
`ls`, `ssh`). Mesmo assim, ninguém precisa digitar nada para navegar: o menu e os botões
ficam sempre visíveis.

**Site:** https://davimaiaf.github.io/

## Stack

HTML, CSS e JavaScript puros, sem build e sem dependências. Publicado no GitHub Pages.

```
index.html          página única com as seções
css/style.css       estilos
js/main.js          menu e comportamento
data/projects.json  conteúdo dos projetos
```

## Rodar localmente

Como a página lê arquivos em `data/`, sirva a pasta por HTTP em vez de abrir o arquivo direto:

```bash
python3 -m http.server 8000
```

Depois, abra http://localhost:8000.

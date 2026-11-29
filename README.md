# Caderno — blog Jekyll

Um ponto de partida para um blog pessoal de textos longos, com navegação simples, arquivo por ano, temas e RSS. A inspiração é a clareza editorial de blogs de pesquisa como o Lil’Log: títulos em destaque, resumos, datas e leitura confortável.

## Rodar localmente

Requer Ruby e Bundler instalados.

```sh
bundle install
bundle exec jekyll serve
```

Abra `http://127.0.0.1:4000/blog/`.

## Personalizar

- Ajuste `title`, `description`, `url`, `baseurl` e `author` em `_config.yml`.
- Troque o texto de apresentação em `index.html` e `about.md`.
- Publique novos artigos como `_posts/AAAA-MM-DD-titulo.md` com front matter YAML.
- Edite cores, tipografia e largura em `assets/css/main.css`.

Para publicar em `https://hermengardo.github.io/blog`, mantenha `baseurl: "/blog"`. Para um repositório `hermengardo.github.io`, use `baseurl: ""`.

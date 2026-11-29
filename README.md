# Blog de José Alexandre Soares de Oliveira

Blog pessoal em Jekyll, com perfil e publicações.

## Rodar localmente

Requer Ruby e Bundler instalados.

```sh
bundle install
bundle exec jekyll serve
```

Abra `http://127.0.0.1:4000/blog/`.

## Personalizar

- Ajuste `title`, `description`, `url`, `baseurl` e `author` em `_config.yml`.
- Troque o texto de apresentação em `index.html`.
- Publique novos artigos como `_posts/AAAA-MM-DD-titulo.md` com front matter YAML.
- O artigo de exemplo está marcado com `published: false` e não aparece no site.
- Edite cores, tipografia e largura em `assets/css/main.css`.

Para publicar em `https://hermengardo.github.io/blog`, mantenha `baseurl: "/blog"`. Para um repositório `hermengardo.github.io`, use `baseurl: ""`.

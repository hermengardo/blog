# Logs

Blog pessoal em Jekyll, com perfil e publicações.

## Rodar localmente

Requer Ruby e Bundler instalados.

```sh
bundle install
bundle exec jekyll serve
```

Abra `http://127.0.0.1:4000/blog/`.

## Publicação

Site: <https://hermengardo.github.io/blog/>.

O workflow `.github/workflows/pages.yml` compila o Jekyll e publica no GitHub Pages a cada push na branch `master`. Também é possível iniciá-lo manualmente pela aba Actions do GitHub.

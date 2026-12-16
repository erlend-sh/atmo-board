# Colifori design preview

This branch holds the clickable design mockup that colifori's interface is built from. It shares no history with `main`, so the app never carries it. Each commit here is one saved revision of the preview.

- `index.html` is the whole mockup: one HTML file with no build step. Open it in a browser, or at https://erlend-sh.github.io/colifori/ once GitHub Pages serves this branch.
- `mu-site.js` adds the mu socials site (Articles, Links, Docs and its sample data), which `index.html` loads beside it.

It runs on sample data, partly copied from discourse.atmosphere.community and partly made up. The spaces button next to the community name in the top left switches between the Atmosphere Community site (the default) and mu socials. Nothing it does leaves the page.

The app in `src/` on `main` is the real implementation. New design ideas are usually tried here first and then ported.

## Updating it

From a checkout of the repo:

```sh
git worktree add ../colifori-preview preview
cp path/to/new/index.html path/to/new/mu-site.js ../colifori-preview/
cd ../colifori-preview && git commit -am "Preview: <what changed>" && git push
```

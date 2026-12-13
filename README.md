# Atmo Board design preview

This branch holds the clickable design mockup that atmo-board's interface is built from. It shares no history with `main`, so the app never carries it. Each commit here is one saved revision of the preview.

- `index.html` is the whole mockup: one HTML file with no build step. Open it in a browser.
- `mu-site.js` adds the mu socials site (Articles, Links, Docs and its sample data), which `index.html` loads beside it.

It runs on sample data, partly copied from discourse.atmosphere.community and partly made up. The "Demo" switch in the bottom right changes which site it shows, and the viewer switch shows the forum as a visitor, a newcomer, a member or a moderator. Nothing it does leaves the page.

The app in `src/` on `main` is the real implementation. New design ideas are usually tried here first and then ported.

## Updating it

From a checkout of the repo:

```sh
git worktree add ../atmo-board-preview preview
cp path/to/new/index.html path/to/new/mu-site.js ../atmo-board-preview/
cd ../atmo-board-preview && git commit -am "Preview: <what changed>" && git push
```

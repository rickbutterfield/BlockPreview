# Documentation site

Built with [Starlight](https://starlight.astro.build). There are no pages to edit here: they come from `/docs`, the README and the changelog.

| Command | What it does |
|---|---|
| `npm run dev` | Serves this checkout's docs and updates as you edit them |
| `npm run check` | Builds this checkout's docs and fails on a broken link |
| `npm run build` | Builds every version from its `vX/main` branch into `dist`, as published. Run `git fetch` first |

Run `npm ci` first. It needs Node.js 22.23.4 or later.

- **Publishing:** `.github/workflows/docs-site.yml` publishes to GitHub Pages when the docs change on `v7/main`, or when it's run by hand.
- **Adding a page:** add the Markdown file to `/docs` on every version, then list it in `scripts/sync.mjs` and in the sidebar in `astro.config.mjs`.
- **Adding a major version:** put it first in `versions.mjs`, and move this folder and the workflow to its branch.
- **Changing the address:** edit `site` and `root` in `versions.mjs`.

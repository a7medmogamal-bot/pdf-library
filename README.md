# PDF library

Static site for Bo's PDF library.

- `gh-pages` holds the `/pdf-library/` build for the GitHub Pages project site.
- `main` holds a domain-root build for Vercel and other root-hosted sites.
- `source` holds the project source and build script.

Build from `source` with `node build.mjs` for a domain root. For GitHub Pages, use `BASE=/pdf-library node build.mjs`.

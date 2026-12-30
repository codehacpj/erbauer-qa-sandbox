# AGENTS.md

## Commands
- `npm test` runs `node --test`.
- `npm run lint` only runs `node --check` on `src/server.js` and `src/validation.js`. It does not cover tests or HTML.
- There is no install step and there are no dependencies.

## Conventions
- The project is ESM (`"type": "module"`), so use `import`/`export`.
- `public/index.html` is a single static file, read on each request by `src/server.js`. It has no build step and no frontend tests. Check changes to it manually by loading `/`.
- Prices are defined in the HTML, not in JS or a data file.

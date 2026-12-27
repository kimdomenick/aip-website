# aip-website

AIP website, built with Astro and Tailwind CSS. Content comes from DatoCMS, and Netlify hosts the site.

## Setup

1. Use the Node version in `.nvmrc` (`nvm use`).
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add the DatoCMS token.
4. Run `npm run cms:check` to confirm the token works.
5. Run `npm run dev` and open http://localhost:4321.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the built site |
| `npm run cms:check` | Test the DatoCMS connection |
| `npm run cms:models` | Preview the DatoCMS models to create; add `-- --apply` to create them |
| `npm run cms:content` | Preview the initial content to load as drafts; add `-- --apply` to load it |

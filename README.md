# Kelvin Gian · Portfolio

Two sites in one, built with React and Vite and deployed to GitHub Pages.

| Route | Site | What's there |
|---|---|---|
| `#/` | **Work** | Hero, about, experience timeline, projects, skills, and contact |
| `#/play` | **Play** | Boot screen, particle hero, the game-lessons run (inspired by League of Legends, Marvel Rivals, and SCP: Secret Laboratory), and the *Keep Going* inspiration wall |

The floating **Work / Play** toggle switches between the two sites.

## Editing content

- **Professional info:** `src/data/professional.js` holds experience, projects, skills, and links.
- **Play mode text:** `src/data/hobbies.js` holds the journey lessons, whispers, and quotes.
- **Keep Going wall images:** `src/assets/inspiration/` holds the wall images. The site picks up every image in the folder and spreads the quote cards between them. Keep each image at most 1000 px wide.

## Scripts

```bash
npm run dev      # local dev server
npm run build    # production build to dist/
npm run lint     # ESLint, also run by the deploy workflow
npm run smoke    # browser smoke test of the built site, see below
```

Pushes to `main` deploy the site. The workflow in `.github/workflows/deploy.yml` runs `npm ci`, `npm run lint`, and `npm run build`, then publishes `dist/` to GitHub Pages.

## Smoke test

`scripts/smoke.cjs` opens the built site in headless Microsoft Edge and checks the scroll effects, the lightbox, the intent terminal, and reduced motion. It exits with code 1 if any check fails. It does not run in CI.

1. Build the site: `npm run build`
2. Serve the build: `npx vite preview`
3. In a second terminal, run the test: `npm run smoke`

To use Chrome or another Chromium browser, set `BROWSER` to its path before you run the test.

## Animations

The site uses no UI framework. All animations are hand-written CSS and `requestAnimationFrame` loops, and they respect `prefers-reduced-motion`.

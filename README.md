# TinyLabs

Small experiments. Big questions. Science on a budget.

[Visit the Tiny Labs journal](https://ravindratarunokusumo.github.io/tinylabs/).

This repository contains the original Tiny Labs React journal, illustrations, animations, interactive results, scoring and audit code, and replication protocols. GitHub Pages hosts a static build of the original frontend, without invoking paid model APIs.

## Local development

Requires Node.js 22.13 or newer. No model-service credentials are required to develop or test the public journal.

    npm install
    npm test
    npm run dev

Production build: npm run build. Preview: npm run preview.

GitHub Actions runs the offline tests, builds the site, and deploys the `dist/` directory on pushes to `main`.

## Repository structure

- `app/`: original study-specific source, including the React UI, published records, methods, and archived server-side OpenRouter/Cloudflare D1 runners. The original hosted runner requires its own compatible server environment, D1 database and separately managed API credential; it is **not deployed by Pages**.
- `experiments/`: replication designs, offline simulation and analysis code, budgets, and tests. Proposed or in-progress replications are not presented as completed studies.
- `public/`: assets, report downloads and available static trial-trace archives. Where an archived trace is incomplete, the UI labels coverage and never reconstructs missing calls.
- `docs/`: the first static export, retained as historical source; the live site is built from the React frontend by Vite.

When updating records, use the completed-publication gate in `app/publication.js`, verify the story against the result, run tests, and commit source. Scores measure evidence coverage and audit safeguards, not empirical truth. A completed experiment may be inconclusive or have a low score.

No API keys or deployment credentials are stored in this repository. Paid model calls must be performed separately, with the original protocol's caps and safeguards.

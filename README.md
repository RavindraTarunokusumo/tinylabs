# TinyLabs

Small experiments. Big questions. Science on a budget.

[Visit the TinyLabs journal](https://ravindratarunokusumo.github.io/TinyLabs/).

This repository contains the published experiment records, study narratives, scoring and audit code, and replication protocols from the original Tiny Labs journal. The website is a read-only, dependency-free GitHub Pages export.

## Local development

Requires Node.js 22.13 or newer. No installation or OpenRouter key is required to build or test the public journal.

    npm test
    npm run build
    python -m http.server 8000 --directory docs

Open http://localhost:8000. GitHub Pages publishes the generated `docs/` directory on `main`.

## Repository structure

- `app/`: original study-specific source, including the archived React UI, published records, methods, and server-side OpenRouter/Cloudflare D1 runner code. The original hosted runner requires its own compatible server environment, D1 database and separately managed API credential; it is **not deployed by Pages**.
- `experiments/`: replication designs, offline simulation and analysis code, budgets, and tests. Proposed or in-progress replications are not presented as completed studies.
- `scripts/build-pages.mjs`: dependency-free generator using the original publication gate, narratives, and scoring formula.
- `docs/`: generated static journal, data downloads, and assets. Full remote trial traces not present in the archive have not been fabricated or extracted.

When updating records, use the completed-publication gate in `app/publication.js`, verify the story against the result, run tests, regenerate `docs/`, and commit both source and output. Scores measure evidence coverage and audit safeguards, not empirical truth. A completed experiment may be inconclusive or have a low score.

No API keys, live database content or deployment credentials are stored in this repository. Paid model calls must be performed separately, with the original protocol's caps and safeguards.

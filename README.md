# BVFFB Beta

Development version of Bella Vista Fantasy Football. This repository is separate from [the production site](https://carthur010.github.io/BVFFB/).

## Run locally

Use Node.js 20 or newer for the checks. No package installation is required.

```sh
node tests/smoke.cjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ in a browser. Serve the repository root over HTTP so the browser can load the JSON files.

## Data

The baseline is Beta 2 with the December 19, 2026 snapshot. Results run through Week 14. Week 15 projections use saved lineups. Check Scores reads the public BVFFB score feed on demand and accepts only matching scores under 30 minutes old. It does not recalculate the projections or update any files.

The site uses the existing ESPN team image links and initials for missing images. Favorites, picks and theme preferences use browser storage with beta-specific keys. No ESPN credentials or automated writes to the original repository are required.

## Deployment

The root contains a static site suitable for GitHub Pages. Keep all development and deployment changes in this repository.

# Dino Rush

Dino Rush is a standalone browser game served from `index.html`.

## Run locally

Use Node.js 20 or newer, then run:

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The game loads Three.js from a CDN, so the browser needs an internet connection.

## Deploy to Vercel

Import the repository into Vercel and deploy. `vercel.json` selects the static "Other" framework, skips dependency installation, builds `out/index.html`, and serves that directory. The deployment does not run Next.js or `npm run dev`.

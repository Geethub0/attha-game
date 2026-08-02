# Attha

Cowrie-shell race board game — stack, capture, race to heaven.

**Play:** https://geethub0.github.io/attha-game/

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (with base `/attha-game/`).

## Modes

- 2 or 4 players (local)
- vs Computer / watch AI
- Online P2P (PeerJS room code)
- Save / load / undo

## Scripts

| Command | What |
|--------|------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview build |
| `npm run lint` | ESLint |

## Deploy

Pushes to `main` deploy via GitHub Pages (`.github/workflows/deploy.yml`).

## Native (optional)

```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npm run cap:android
```

See `LAUNCH.md`.

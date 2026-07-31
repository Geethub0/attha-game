# Launch path — keep shipping

## Done in this pass
- Brand title, icon, PWA manifest, fonts
- Wood-themed home (not purple template)
- How-to-play + win celebration
- Roll animation + SFX (muteable)
- Cleaner production logging

## Next (priority order)

1. **Feel** — animate coins square-by-square; haptic on mobile; stronger capture flash
2. **Reliability** — PeerJS + free TURN (e.g. Metered); reconnect banner; host migration
3. **Code health** — split `App.jsx` into `rules/`, `board/`, `net/`, `ai/`
4. **AI** — stacking + roll-merge awareness; difficulty Easy/Normal/Hard
5. **Store-ready** — Capacitor wrapper → Play Store / App Store; screenshots; privacy policy
6. **Retention** — daily challenge seed, stats, optional accounts later

## Store vs web
Ship **web + PWA first** (already on GitHub Pages). Wrap with Capacitor when controls + net feel solid.

## Diff vs Ludo apps
You are **not** cloning Ludo — Attha’s cowrie dice + stacking is the hook. Lead marketing with that, not “another Ludo.”

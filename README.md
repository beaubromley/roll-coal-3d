# RCMH 2: Capital Discipline

Two separate games on one site, with a hub in front:

- **Drilling**: Roll Coal, Make Hole 2: Company Man (`apps/drill`, served at `/drill/`)
- **Completions**: It'll Frac, starring Floyd (`apps/frac`, served at `/frac/`)

They share only an optional character (not built yet). See `PLAN.md` for decisions, the scan of both codebases, and the phases.

```
npm install
npm run build      # hub, drilling, completions -> ./dist
npm run preview    # http://127.0.0.1:4173
npm test           # completions headless tests
npm run typecheck
npm run drift      # what changed in the original repos since this copy
```

Run one game with hot reload: `npm run dev:drill` or `npm run dev:frac` (open `/drill/` or `/frac/` on the printed port).

Local only. No remote is set; nothing is pushed.

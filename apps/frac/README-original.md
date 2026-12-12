# Floyd the Frac Hand: the 3D time-travel build

Work in progress. Plan: `../docs/FLOYD-TIME-TRAVEL-PLAN.md`. The earlier It'll Frac plan (pad layout, cast, jokes) is `PLAN.md` here.

The shipped 2D game is still at the repo root and is live at ftfh.vercel.app. It is also kept as the tag `classic-2d-final` and the branch `classic-2d`.

```
cd time-travel
npm install
npm run dev        play it (title, story cards, the pad)
npm test           headless tests (pumping sim and the wireline job)
npm run build      type check and build
```

Open `/wireline.html` in dev to play job 1 (shooting perfs) on a flat page.

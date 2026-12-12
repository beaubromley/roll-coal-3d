// One build for the whole site: the hub at /, Drilling at /drill/, Completions at /frac/ (plus two test pages).
// Because it is a single build, code both games use (Babylon above all) lands in shared chunks that the browser downloads and caches once.
// Public files live in apps/public: the hub's at the top, each game's in its own folder, so they come out at /, /drill/ and /frac/.
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
// VITE_BUILD is the build stamp shown on the Drilling title screen (UTC month/day.hour/minute); computed here so `npm run build`
// works the same on Windows, Linux CI and Vercel.
const stamp = () => {
  const d = new Date(), p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}.${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
};

/** In dev, saving a file used to reload the page and wipe a game in progress. This plugin swallows the reload and tells the page instead, which shows a "new build, click to reload" chip. */
const noAutoReload = () => ({
  name: "no-auto-reload",
  apply: "serve" as const,
  handleHotUpdate({ server }: { server: { ws: { send: (m: unknown) => void } } }) { server.ws.send({ type: "custom", event: "rc-files-changed" }); return []; },
});

export default defineConfig(({ command }) => ({
  root: "apps",
  publicDir: "public",
  base: "/",
  plugins: [noAutoReload()],
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1" },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      // Babylon goes in one file. Left to itself the bundler cut it into several hundred tiny ones, so opening a game made 550 requests:
      // slow to start, and any one of them failing (or going missing after a new deploy) broke the load.
      output: { codeSplitting: { groups: [{ name: "babylon", test: /node_modules[\\/]@babylonjs[\\/]/ }] } },
      input: {
        hub: at("apps/index.html"),
        drill: at("apps/drill/index.html"),
        frac: at("apps/frac/index.html"),
        wireline: at("apps/frac/wireline.html"),
        manifold: at("apps/frac/manifold.html"),
      },
    },
  },
  define: command === "build" ? { "import.meta.env.VITE_BUILD": JSON.stringify(process.env.VITE_BUILD || stamp()) } : {},
}));

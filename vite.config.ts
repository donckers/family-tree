import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

const DATA_FILES = [
  "people.json",
  "lineages.json",
  "timeline.json",
  "pruned-branches.json",
  "locations.json",
  "migrations.json",
  "media-manifest.json",
];

function familyDataPlugin(): Plugin {
  const dataDir = path.resolve(import.meta.dirname, "data");

  const serve = (reqUrl: string | undefined, res: import("http").ServerResponse, next: () => void) => {
    const url = reqUrl || "";
    const match = url.match(/\/data\/([^/?#]+\.json)/);
    if (!match || !DATA_FILES.includes(match[1])) {
      next();
      return;
    }
    const file = path.join(dataDir, match[1]);
    if (!fs.existsSync(file)) {
      next();
      return;
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    fs.createReadStream(file).pipe(res);
  };

  return {
    name: "family-data",
    configureServer(server) {
      server.middlewares.use((req, res, next) => serve(req.url, res, next));
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => serve(req.url, res, next));
    },
    writeBundle() {
      const outDir = path.resolve(import.meta.dirname, "dist/data");
      fs.mkdirSync(outDir, { recursive: true });
      for (const file of DATA_FILES) {
        fs.copyFileSync(path.join(dataDir, file), path.join(outDir, file));
      }
    },
  };
}

export default defineConfig({
  base: process.env.GITHUB_PAGES === "1" ? "/family-tree/" : "/",
  plugins: [react(), familyDataPlugin()],
  build: {
    sourcemap: false,
    assetsInlineLimit: 0,
  },
});

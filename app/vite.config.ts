import { resolve } from "node:path";

import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Phase 9.4: a tiny dev-only middleware that proxies the Redraft Finding button
// to a server-side `runFlow` call. Browsers never see the API key — the SDK
// runs in the Vite dev process, not the bundle.
//
// The handler module is loaded via `ssrLoadModule` so Vite's transform
// pipeline (rather than Node's raw NodeNext resolver) handles the workspace
// TS imports inside `./server/redraft.ts`. This keeps `vite.config.ts` free of
// any direct `@yoca/logic` import — important because the config file is
// bundled by esbuild at build time and would otherwise need the workspace
// package to ship built JS.

interface RedraftHandlerModule {
  isModelKeyAvailable: () => boolean;
  redraftFinding: (options: { caseId: string; repoRoot: string }) => Promise<unknown>;
}

function redraftBridge(): Plugin {
  return {
    apply: "serve",
    name: "yoca-redraft-bridge",
    configureServer(server) {
      // `server.config.root` is the Vite project root (`app/` for this repo);
      // the repo root is always one level up regardless of platform separator.
      const repoRoot = resolve(server.config.root, "..");
      const loadHandler = async (): Promise<RedraftHandlerModule> =>
        (await server.ssrLoadModule("/server/redraft.ts")) as unknown as RedraftHandlerModule;

      server.middlewares.use("/api/redraft/status", (_req, res) => {
        void (async () => {
          try {
            const mod = await loadHandler();
            const payload = JSON.stringify({ key_present: mod.isModelKeyAvailable() });
            res.setHeader("Content-Type", "application/json");
            res.statusCode = 200;
            res.end(payload);
          } catch (error) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(
              JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
            );
          }
        })();
      });

      server.middlewares.use("/api/redraft", (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "POST only" }));
          return;
        }
        const chunks: Buffer[] = [];
        req.on("data", (chunk: Buffer) => chunks.push(chunk));
        req.on("end", () => {
          void (async () => {
            try {
              const mod = await loadHandler();
              if (!mod.isModelKeyAvailable()) {
                res.statusCode = 503;
                res.setHeader("Content-Type", "application/json");
                res.end(
                  JSON.stringify({
                    error: "ANTHROPIC_API_KEY is not set in the dev-server environment.",
                  }),
                );
                return;
              }
              const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as {
                case_id?: unknown;
              };
              if (typeof body.case_id !== "string" || body.case_id.length === 0) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                res.end(JSON.stringify({ error: "case_id is required" }));
                return;
              }
              const draft = await mod.redraftFinding({ caseId: body.case_id, repoRoot });
              res.statusCode = 200;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify(draft));
            } catch (error) {
              res.statusCode = 500;
              res.setHeader("Content-Type", "application/json");
              res.end(
                JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
              );
            }
          })();
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), redraftBridge()],
});

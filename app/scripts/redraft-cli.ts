import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { redraftFinding } from "../server/redraft.js";

// CLI wrapper around the dev-server's `redraftFinding`. Lets `scripts/local.sh
// redraft <case_id>` exercise the same path the "Redraft finding" button hits
// without booting the full Vite dev server.

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, "..");
const repoRoot = resolve(appRoot, "..");

async function main(): Promise<void> {
  const caseId = process.argv[2];
  if (typeof caseId !== "string" || caseId.length === 0) {
    console.error("Usage: pnpm --filter @yoca/app redraft <CASE-ID>");
    process.exit(2);
  }

  if (
    typeof process.env.ANTHROPIC_API_KEY !== "string" ||
    process.env.ANTHROPIC_API_KEY.length === 0
  ) {
    console.error("ANTHROPIC_API_KEY is not set. Add it to .env or `export` it before running.");
    process.exit(1);
  }

  const draft = await redraftFinding({ caseId, repoRoot });
  console.log(JSON.stringify(draft, null, 2));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});

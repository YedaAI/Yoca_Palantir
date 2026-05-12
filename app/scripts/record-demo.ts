import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, renameSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Server } from "node:http";

import { createServer as createViteServer } from "vite";

// Phase 8.1: deterministic Playwright capture of the reviewer walkthrough.
// The recipe boots the Vite dev server against the fixture, drives the
// home → queue → case → sign-off drawer → attestation flow, and writes:
//   - media/demo.webm — 1280×720 video of the full walkthrough
//   - media/frames/*.png — five still PNGs referenced by README.md
//
// `media/` lives at the repo root (not under `docs/`) because `docs/` is
// gitignored — only the marketing-facing media should appear on GitHub.
//
// When `ffmpeg-static` is available, the script also converts the WebM into
// the README-safe MP4 + GIF pair. Playwright ships as a devDependency so the
// capture recipe stays reproducible, but contributors still need to install
// Chromium once with `pnpm --filter @yoca/app exec playwright install chromium`.

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, "..");
const repoRoot = resolve(appRoot, "..");
const outputDir = resolve(repoRoot, "media");
const framesDir = resolve(outputDir, "frames");
const targetWebm = resolve(outputDir, "demo.webm");
const targetMp4 = resolve(outputDir, "demo.mp4");
const targetGif = resolve(outputDir, "demo.gif");
const require = createRequire(import.meta.url);

const HOST = "127.0.0.1";
const PORT = 5198;

interface PlaywrightLike {
  chromium: {
    launch: (options?: { headless?: boolean }) => Promise<{
      close: () => Promise<void>;
      newContext: (options: {
        recordVideo: { dir: string; size: { height: number; width: number } };
        viewport: { height: number; width: number };
      }) => Promise<{
        close: () => Promise<void>;
        newPage: () => Promise<PlaywrightPage>;
      }>;
    }>;
  };
}

interface PlaywrightPage {
  click: (selector: string, options?: { timeout?: number }) => Promise<void>;
  goto: (url: string) => Promise<unknown>;
  keyboard: { press: (key: string) => Promise<void> };
  screenshot: (options?: {
    fullPage?: boolean;
    path?: string;
    type?: "jpeg" | "png";
  }) => Promise<Buffer>;
  waitForSelector: (selector: string, options?: { timeout?: number }) => Promise<unknown>;
  waitForTimeout: (ms: number) => Promise<void>;
}

function loadFfmpegPath(): string | null {
  try {
    const ffmpegPath = require("ffmpeg-static") as string | null;
    return typeof ffmpegPath === "string" ? ffmpegPath : null;
  } catch {
    return null;
  }
}

async function runCommand(binary: string, args: readonly string[]): Promise<void> {
  await new Promise<void>((resolveCommand, rejectCommand) => {
    const child = spawn(binary, [...args], {
      stdio: "inherit",
    });

    child.once("error", rejectCommand);
    child.once("exit", (code) => {
      if (code === 0) {
        resolveCommand();
        return;
      }

      rejectCommand(
        new Error(`Command failed: ${binary} ${args.join(" ")} (exit ${String(code)})`),
      );
    });
  });
}

async function loadPlaywright(): Promise<PlaywrightLike> {
  try {
    const mod = (await import("playwright")) as unknown as PlaywrightLike;
    return mod;
  } catch (error) {
    console.error("Could not load Playwright. Install it once with:");
    console.error("  pnpm --filter @yoca/app add -D playwright");
    console.error("  pnpm --filter @yoca/app exec playwright install chromium");
    throw error;
  }
}

async function startViteDevServer(): Promise<{ close: () => Promise<void>; url: string }> {
  const server = await createViteServer({
    configFile: resolve(appRoot, "vite.config.ts"),
    root: appRoot,
    server: { host: HOST, port: PORT, strictPort: true },
  });
  await server.listen();
  const baseUrl = `http://${HOST}:${String(PORT)}`;
  return {
    close: async () => {
      await server.close();
      // Closing the underlying HTTP server explicitly so the script exits.
      const httpServer = server.httpServer as Server | null;
      if (httpServer !== null) {
        await new Promise<void>((resolveClose) => httpServer.close(() => resolveClose()));
      }
    },
    url: baseUrl,
  };
}

function newestWebmIn(dir: string): string | null {
  const entries = readdirSync(dir)
    .filter((name) => name.endsWith(".webm"))
    .map((name) => ({ name, mtime: statSync(resolve(dir, name)).mtimeMs }))
    .sort((left, right) => right.mtime - left.mtime);
  return entries[0] === undefined ? null : resolve(dir, entries[0].name);
}

async function captureFrame(
  page: PlaywrightPage,
  fileName: string,
  options: { fullPage?: boolean } = {},
): Promise<void> {
  const fullPath = resolve(framesDir, fileName);
  await page.screenshot({ fullPage: options.fullPage ?? false, path: fullPath, type: "png" });
  console.log(`  · frame ${fullPath}`);
}

async function main(): Promise<void> {
  mkdirSync(outputDir, { recursive: true });
  mkdirSync(framesDir, { recursive: true });

  const playwright = await loadPlaywright();
  const vite = await startViteDevServer();

  const browser = await playwright.chromium.launch({ headless: true });
  const context = await browser.newContext({
    recordVideo: { dir: outputDir, size: { height: 720, width: 1280 } },
    viewport: { height: 720, width: 1280 },
  });
  const page = await context.newPage();

  try {
    // 1. Overview / home — fullPage so the stat grid + both chart panels +
    //    the activity panels show in a single still.
    await page.goto(`${vite.url}/`);
    await page.waitForSelector(".stat-grid", { timeout: 10_000 });
    await page.waitForTimeout(2_000);
    await captureFrame(page, "01-home.png", { fullPage: true });

    // 2. Active queue.
    await page.goto(`${vite.url}/queue`);
    await page.waitForSelector("table.data-table tbody tr", { timeout: 10_000 });
    await page.waitForTimeout(2_000);
    await captureFrame(page, "02-queue.png", { fullPage: true });

    // 3. Case detail (with the AI-agent surface in view) — fullPage so the
    //    evidence viewer, missing-evidence checklist, and the Draft finding
    //    panel with its Redraft button all land in the README image.
    await page.click("table.data-table tbody tr:nth-child(1) a.table-link");
    await page.waitForSelector("section.panel:has(h2:has-text('Draft finding'))", {
      timeout: 10_000,
    });
    await page.waitForTimeout(2_500);
    await captureFrame(page, "03-case.png", { fullPage: true });

    // 4. Sign-off drawer — viewport-only so the drawer overlay is the focus.
    await page.click("text=Review and sign off");
    await page.waitForSelector("text=Reviewer decision", { timeout: 8_000 }).catch(() => undefined);
    await page.waitForTimeout(2_500);
    await captureFrame(page, "04-drawer.png");

    // Close the drawer before navigating away so the video stays linear.
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1_500);

    // 5. Attestation history.
    await page.goto(`${vite.url}/attestations`);
    await page.waitForTimeout(2_500);
    await captureFrame(page, "05-attestations.png", { fullPage: true });
  } finally {
    await context.close();
    await browser.close();
    await vite.close();
  }

  const latest = newestWebmIn(outputDir);
  if (latest !== null && latest !== targetWebm) {
    renameSync(latest, targetWebm);
  }

  console.log(`\nCaptured ${targetWebm}.`);
  const ffmpegPath = loadFfmpegPath();
  if (ffmpegPath === null) {
    console.log("Next steps (ffmpeg required):");
    console.log(`  ffmpeg -y -i ${targetWebm} -c:v libx264 -crf 22 -pix_fmt yuv420p ${targetMp4}`);
    console.log(
      `  ffmpeg -y -i ${targetMp4} -vf "fps=12,scale=720:-1:flags=lanczos" -loop 0 ${targetGif}`,
    );
    console.log("Target GIF size for the README hero: < 8 MB.");
    return;
  }

  await runCommand(ffmpegPath, [
    "-y",
    "-i",
    targetWebm,
    "-c:v",
    "libx264",
    "-crf",
    "22",
    "-pix_fmt",
    "yuv420p",
    targetMp4,
  ]);
  await runCommand(ffmpegPath, [
    "-y",
    "-i",
    targetMp4,
    "-vf",
    "fps=12,scale=720:-1:flags=lanczos",
    "-loop",
    "0",
    targetGif,
  ]);
  console.log(`Converted ${targetMp4}.`);
  console.log(`Converted ${targetGif}.`);
  console.log("Target GIF size for the README hero: < 8 MB.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

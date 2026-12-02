// Renders docs/diagrams/architecture.html to light and dark PNGs at 2x (800 CSS px wide -> 1600 px).
// Usage (from the repo root, after `npm ci` in mobile/, which provides Playwright):
//   node docs/diagrams/render.cjs
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const repoRoot = path.resolve(__dirname, "..", "..");
const { chromium } = require(path.join(repoRoot, "mobile", "node_modules", "playwright"));
const source = pathToFileURL(path.join(__dirname, "architecture.html")).href;

async function launch() {
  try {
    return await chromium.launch();
  } catch {
    // Playwright's bundled Chromium is not downloaded: fall back to the installed Google Chrome.
    return chromium.launch({ channel: "chrome" });
  }
}

(async () => {
  const browser = await launch();
  for (const theme of ["light", "dark"]) {
    const page = await browser.newPage({ viewport: { width: 800, height: 700 }, deviceScaleFactor: 2 });
    await page.goto(theme === "dark" ? `${source}#dark` : source);
    await page.evaluate(() => document.fonts.ready);
    const out = path.join(repoRoot, "docs", "images", `architecture-${theme}.png`);
    await page.locator(".canvas").screenshot({ path: out });
    console.log("wrote", path.relative(repoRoot, out));
    await page.close();
  }
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});

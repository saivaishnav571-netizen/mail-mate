import { chromium } from "playwright";
import fs from "node:fs";

const url = process.env.URL || "http://127.0.0.1:5173/";
const width = Number(process.env.W || 1440);
const height = Number(process.env.H || 900);
const outDir = process.env.OUT || "shots/now";
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(2400);

await page.evaluate(() => {
  document.querySelectorAll("[data-reveal], [data-reveal-stagger]").forEach((n) => n.classList.add("is-revealed"));
});

const ids = ["top", "demo", "difference", "how", "ai", "approval", "data", "faq"];

// Sticky chrome belongs to the viewport, not the section; hide it so element
// shots show the section itself rather than a header floating mid-sentence.
await page.addStyleTag({ content: ".skip-link, .site-header { visibility: hidden !important; }" });

for (const id of ids) {
  const el = id === "top" ? await page.$(".hero") : await page.$("#" + id);
  if (!el) continue;
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1300);
  await el.screenshot({ path: `${outDir}/${id}-${width}.png` });
}

const metrics = await page.$(".metrics-band");
if (metrics) {
  await metrics.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1300);
  await metrics.screenshot({ path: `${outDir}/metrics-${width}.png` });
}

await page.evaluate(() => {
  document.querySelectorAll("style").forEach((node) => {
    if (node.textContent.includes(".skip-link, .site-header")) node.remove();
  });
});

// Open the command palette for a screenshot.
await page.keyboard.press("Control+K");
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/palette-${width}.png` });
await page.keyboard.press("Escape");

await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/full-${width}.png`, fullPage: true });

await browser.close();
console.log("captured", outDir);

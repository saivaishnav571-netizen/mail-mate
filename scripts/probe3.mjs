import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.waitForTimeout(2500);

const data = await page.evaluate(() => ({
  band: Array.from(document.querySelectorAll(".metrics-grid [data-count]")).map((n) => ({
    text: n.textContent,
    data: n.dataset.count,
    parent: n.parentElement.parentElement.textContent.trim().slice(0, 40)
  })),
  modelStats: Array.from(document.querySelectorAll(".model-stats, .model-stat")).map((n) => n.textContent.replace(/\s+/g, " ").trim()),
  intelNote: document.querySelector("[data-intel-metrics-note]")?.textContent
}));

console.log(JSON.stringify(data, null, 2));
await browser.close();

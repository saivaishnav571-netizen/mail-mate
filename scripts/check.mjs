import { chromium } from "playwright";

const url = "http://127.0.0.1:5173/";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
page.on("pageerror", (err) => errors.push("pageerror: " + err.message));

await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(2200);

const state = await page.evaluate(() => {
  const feed = document.querySelector("[data-feed-subject]");
  const ticker = document.querySelectorAll(".ticker-item");
  const rail = document.querySelectorAll(".section-rail a").length;
  const count = document.querySelector("[data-count]")?.textContent;
  return {
    feed: feed?.textContent,
    ticker: ticker.length,
    rail,
    count,
    tickerReady: document.querySelector(".ticker-band")?.className,
    palette: !!document.querySelector("#palette-dialog")
  };
});

console.log("state", JSON.stringify(state));
console.log("errors", JSON.stringify(errors));

await browser.close();

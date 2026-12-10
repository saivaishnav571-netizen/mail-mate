import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.waitForTimeout(2000);

await page.keyboard.press("Control+K");
await page.waitForTimeout(300);
const dims = await page.evaluate(() => {
  const d = document.querySelector("#palette-dialog");
  const inner = d.querySelector(".palette-inner");
  const list = d.querySelector(".palette-list");
  const r = d.getBoundingClientRect();
  const ir = inner.getBoundingClientRect();
  const lr = list.getBoundingClientRect();
  return {
    dialog: [r.width, r.height, r.top, r.bottom],
    inner: [ir.height, ir.top, ir.bottom],
    list: [lr.height, lr.top, lr.bottom, list.scrollHeight],
    innerStyle: getComputedStyle(inner).maxHeight,
    dialogStyle: getComputedStyle(d).maxHeight,
    footerTop: document.querySelector(".site-footer")?.getBoundingClientRect().top,
    docHeight: document.documentElement.scrollHeight
  };
});
console.log(JSON.stringify(dims, null, 2));
await page.keyboard.press("Escape");

await page.evaluate(() => document.querySelector(".site-footer").scrollIntoView());
await page.waitForTimeout(800);
await page.screenshot({ path: "shots/now/footer-1440.png" });

const ai = await page.$("#ai");
await ai.scrollIntoViewIfNeeded();
await page.waitForTimeout(600);
await ai.screenshot({ path: "shots/now/ai2-1440.png" });

await browser.close();

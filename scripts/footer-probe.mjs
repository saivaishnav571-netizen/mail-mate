import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.waitForTimeout(2000);

await page.evaluate(() => {
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, document.documentElement.scrollHeight);
});
await page.waitForTimeout(800);

const info = await page.evaluate(() => {
  const f = document.querySelector(".site-footer").getBoundingClientRect();
  const h = document.querySelector(".site-header").getBoundingClientRect();
  const sk = document.querySelector(".skip-link").getBoundingClientRect();
  return {
    scrollY: window.scrollY,
    inner: window.innerHeight,
    doc: document.documentElement.scrollHeight,
    footer: [f.top, f.bottom, f.height],
    header: [h.top, h.bottom],
    skip: [sk.top, sk.bottom],
    active: document.activeElement?.className,
    footerDisplay: getComputedStyle(document.querySelector(".site-footer")).display
  };
});
console.log(JSON.stringify(info, null, 2));

await page.screenshot({ path: "shots/now/footer-clean.png" });
const footer = await page.$(".site-footer");
await footer.screenshot({ path: "shots/now/footer-element.png" });

await browser.close();

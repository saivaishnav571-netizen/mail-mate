import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);

const state = await page.evaluate(() => {
  const skip = document.querySelector(".skip-link");
  const list = document.querySelector(".palette-list");
  const tabs = document.querySelector(".stage-tabs, [data-stage-tabs]");
  const demo = document.querySelector(".demo-tabs, [data-bucket-tabs]");
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) };
  };
  return {
    active: document.activeElement?.tagName + "." + document.activeElement?.className,
    skipTransform: skip ? getComputedStyle(skip).transform : null,
    skipRect: rect(skip),
    headerPos: getComputedStyle(document.querySelector(".site-header") || document.body).position,
    headerH: rect(document.querySelector(".site-header")),
    list: list ? { scrollH: list.scrollHeight, clientH: list.clientHeight, offsetH: list.offsetHeight } : null,
    dialog: rect(document.querySelector("dialog.palette")),
    tabsTag: tabs?.className,
    tabsScroll: tabs ? { scrollW: tabs.scrollWidth, clientW: tabs.clientWidth } : null,
    demoTabs: demo ? { cls: demo.className, scrollW: demo.scrollWidth, clientW: demo.clientWidth } : null,
    tabEls: Array.from(document.querySelectorAll("[data-stage], .stage-tab")).map((t) => t.textContent.trim().slice(0, 14)),
    docScrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth
  };
});

await page.keyboard.press("Control+K");
await page.waitForTimeout(400);
const openState = await page.evaluate(() => {
  const dialog = document.querySelector("dialog.palette");
  const list = document.querySelector(".palette-list");
  const foot = document.querySelector(".palette-foot");
  const r = (el) => {
    const b = el.getBoundingClientRect();
    return { y: Math.round(b.y), bottom: Math.round(b.bottom), h: Math.round(b.height) };
  };
  return {
    dialog: r(dialog),
    list: { ...r(list), scrollH: list.scrollHeight, clientH: list.clientHeight, canScroll: list.scrollHeight > list.clientHeight },
    foot: r(foot),
    viewportH: window.innerHeight
  };
});

console.log(JSON.stringify({ state, openState }, null, 2));
await browser.close();

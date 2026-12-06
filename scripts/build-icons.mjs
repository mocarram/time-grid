#!/usr/bin/env node
// Renders the app icons from design-system/assets/Logos with the Chromium that
// Playwright already uses for the end-to-end tests (no extra tooling).
//
//   node scripts/build-icons.mjs
//
// Writes public/icons/*.png, public/favicon.ico and public/icon.svg.

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { chromium } from "@playwright/test";

const LOGOS = "design-system/assets/Logos";
const mark = readFileSync(`${LOGOS}/mark.svg`, "utf8");
const maskable = readFileSync(`${LOGOS}/mark-maskable.svg`, "utf8");

const OUT = [
  // [file, svg, size]
  ["icon-192.png", mark, 192],
  ["icon-512.png", mark, 512],
  ["icon-maskable-512.png", maskable, 512],
  // iOS draws its own rounded mask and needs an opaque square.
  ["apple-touch-icon.png", maskable, 180],
  ["favicon-32.png", mark, 32],
  ["favicon-16.png", mark, 16],
];

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
const page = await browser.newPage({ deviceScaleFactor: 1 });
const png = {};
for (const [file, svg, size] of OUT) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`,
  );
  png[file] = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}
await browser.close();

mkdirSync("public/icons", { recursive: true });
for (const [file] of OUT.filter(([f]) => !f.startsWith("favicon-"))) writeFileSync(`public/icons/${file}`, png[file]);

// favicon.ico holding the 16 and 32 px PNGs (ICO allows PNG entries).
const images = [png["favicon-16.png"], png["favicon-32.png"]];
const header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = header.length;
images.forEach((img, i) => {
  const size = i === 0 ? 16 : 32;
  const e = 6 + 16 * i;
  header.writeUInt8(size, e);
  header.writeUInt8(size, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(img.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += img.length;
});
writeFileSync("public/favicon.ico", Buffer.concat([header, ...images]));
copyFileSync(`${LOGOS}/mark.svg`, "public/icon.svg");
console.log("icons written:", OUT.map(([f]) => f).join(", "));

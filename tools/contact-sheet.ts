// Tiles images into one labelled sheet, so a batch can be checked by looking at a single picture.
//   npx tsx tools/contact-sheet.ts <out.png> <image or folder>...
// Renders in the installed Chrome (or Edge), which reads png, webp and jpg alike.
import { chromium } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const [out, ...inputs] = process.argv.slice(2);
const files = inputs
  .flatMap((p) => (statSync(p).isDirectory() ? readdirSync(p).map((f) => join(p, f)) : [p]))
  .filter((f) => /\.(png|webp|jpe?g)$/i.test(f));
if (!out || !files.length) throw new Error('usage: contact-sheet.ts <out.png> <image or folder>...');

const cells = files.map((f) => {
  const type = extname(f).slice(1).toLowerCase().replace('jpg', 'jpeg');
  return `<figure><img src="data:image/${type};base64,${readFileSync(f, 'base64')}"><figcaption>${basename(f)}</figcaption></figure>`;
});
const columns = Math.min(4, files.length);
const html = `<style>body{margin:0;display:grid;grid-template-columns:repeat(${columns},300px);background:#888;font:12px sans-serif}
figure{margin:0;padding:4px;text-align:center}img{width:100%;height:220px;object-fit:contain}</style>${cells.join('')}`;

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch({ channel: 'msedge' }));
const page = await browser.newPage({ viewport: { width: columns * 300, height: 100 } });
await page.setContent(html, { waitUntil: 'load' });
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`${out}: ${files.length} images`);

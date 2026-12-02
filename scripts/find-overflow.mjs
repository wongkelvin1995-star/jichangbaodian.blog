// 调试辅助：找出指定页面在指定宽度下超出视口的元素。用法：node scripts/find-overflow.mjs <dist 内路径> <宽度>
import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [path = '/', width = '320'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: Number(width), height: 800 } });
// 直接加载构建产物并内联样式表，无需启动服务器
const file = resolve('dist', '.' + path, 'index.html');
let html = readFileSync(file, 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g, (_, href) => `<style>${readFileSync(resolve('dist', '.' + href), 'utf8')}</style>`);
await page.setContent(html, { baseURL: pathToFileURL(file).href });
const out = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const res = [];
  for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect();
    if (r.right > vw + 1 && r.width > 0) {
      let scroll = false;
      for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) scroll = true;
      if (!scroll) res.push(`${e.tagName.toLowerCase()}.${e.className} right=${Math.round(r.right)} w=${Math.round(r.width)} :: ${(e.textContent ?? '').trim().slice(0, 30)}`);
    }
  }
  return { vw, sw: document.documentElement.scrollWidth, res: res.slice(0, 25) };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();

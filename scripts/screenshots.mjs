// 生成视觉验收截图到 reports/screenshots/（直接加载 dist 构建产物并内联样式，无需启动服务器）。
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const shots = [
  ['/', 1440, 'home-1440', true],
  ['/', 375, 'home-375', true],
  ['/guide/choose/', 1440, 'guide-1440', false],
  ['/guide/choose/', 320, 'guide-320', false],
  ['/brands/lingdong/', 1024, 'brand-1024', false],
  ['/tools/match/', 768, 'tool-768', false],
  ['/brands/lingdong/', 375, 'brand-375', true],
  ['/prices/', 1440, 'prices-1440', false],
];
mkdirSync('reports/screenshots', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
for (const [path, width, name, full] of shots) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const file = resolve('dist', '.' + path, 'index.html');
  const html = readFileSync(file, 'utf8').replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g, (_, href) => `<style>${readFileSync(resolve('dist', '.' + href), 'utf8')}</style>`);
  await page.setContent(html, { baseURL: pathToFileURL(file).href });
  await page.screenshot({ path: `reports/screenshots/${name}.png`, fullPage: full });
  await page.close();
}
await browser.close();
console.log(`已生成 ${shots.length} 张截图`);

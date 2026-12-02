// 个人中心视觉验收截图（需要预览服务在 4387 端口运行，因为页面依赖脚本与 /user-data.json）。
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

mkdirSync('reports/screenshots', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
const base = 'http://localhost:4387';
const seed = JSON.stringify({
  app: 'jichangbaodian-user', version: 1, profile: { nickname: '示例访客', avatar: 0 },
  favorites: [{ brandId: 'lingdong', category: '主用候选', note: '', addedAt: '2026-12-02' }, { brandId: 'flycat', category: '备用候选', note: '', addedAt: '2026-12-02' }],
});
for (const [path, width, name, full, withData] of [
  ['/user/', 1440, 'user-home-1440', true, false],
  ['/user/', 375, 'user-home-375', true, false],
  ['/user/favorites/', 1440, 'user-favorites-1440', false, true],
  ['/', 375, 'header-375', false, false],
  ['/', 1440, 'header-1440', false, false],
]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  if (withData) await ctx.addInitScript((s) => localStorage.setItem('jcbd-user-v1', s), seed);
  const page = await ctx.newPage();
  await page.goto(base + path);
  if (path.startsWith('/user/')) await page.waitForFunction(() => document.documentElement.dataset.userReady === '1');
  await page.screenshot({ path: `reports/screenshots/${name}.png`, fullPage: full, clip: name.startsWith('header') ? { x: 0, y: 0, width, height: 420 } : undefined });
  await ctx.close();
}
await browser.close();
console.log('个人中心截图已生成');

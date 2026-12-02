import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const WIDTHS = [320, 375, 768, 1024, 1440, 1920];
const KEY_PAGES = ['/', '/guide/choose/', '/prices/', '/brands/lingdong/', '/tools/match/', '/annual/2026/', '/evidence/'];
const sitemapUrls = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/jichangbaodian\.blog([^<]+)<\/loc>/g)].map((m) => m[1]!);

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const w of WIDTHS) {
  test(`响应式 ${w}px：关键页面无横向溢出、无控制台错误、中文字体生效`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: 900 });
    const errors = trackErrors(page);
    for (const url of KEY_PAGES) {
      await page.goto(url);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();
      expect(await overflow(page), `${url} @${w}`).toBeLessThanOrEqual(0);
      const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
      expect(font).toMatch(/PingFang SC|Microsoft YaHei/);
    }
    expect(errors).toEqual([]);
  });
}

test('全站页面在 320px 与 1440px 下均无横向溢出且返回 200', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  for (const w of [320, 1440]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const url of sitemapUrls) {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), url).toBe(200);
      expect(await overflow(page), `${url} @${w}`).toBeLessThanOrEqual(0);
    }
  }
  expect(sitemapUrls.length).toBeGreaterThanOrEqual(60);
  expect(errors).toEqual([]);
});

// 全站不允许任何横向滚动：页面本身、任何内部容器都不能左右滚动，表格内容也不能被容器裁掉。
const horizontalIssues = (page: Page) =>
  page.evaluate(() => {
    const issues: string[] = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth) issues.push(`页面溢出 ${doc.scrollWidth - doc.clientWidth}px`);
    for (const e of document.querySelectorAll<HTMLElement>('body *')) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || e.clientWidth === 0) continue;
      const over = e.scrollWidth - e.clientWidth;
      if (over <= 1) continue;
      if (s.overflowX === 'auto' || s.overflowX === 'scroll') issues.push(`可横向滚动：${e.tagName.toLowerCase()}.${e.className} 超出 ${over}px`);
      else if (e.classList.contains('table-wrap')) issues.push(`表格被裁切：超出 ${over}px :: ${(e.textContent ?? '').trim().slice(0, 24)}`);
    }
    return issues;
  });

for (const w of WIDTHS) {
  test(`无横向滚动 ${w}px：全站页面没有可左右滚动或被裁切的区域`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: w, height: 800 });
    const problems: string[] = [];
    for (const url of sitemapUrls) {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      for (const i of await horizontalIssues(page)) problems.push(`${url} → ${i}`);
    }
    expect(problems).toEqual([]);
  });
}

test('窄屏表格堆叠为卡片并显示列标签；宽屏保持表格', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/brands/lingdong/');
  const table = page.locator('section[aria-labelledby="plans"] table');
  await expect(table).toHaveCSS('display', 'block');
  const cell = table.locator('tbody tr').first().locator('td').nth(1);
  expect(await cell.evaluate((e) => getComputedStyle(e, '::before').content)).toContain('月付');
  await expect(table.locator('thead')).toHaveCSS('position', 'absolute');
  // 工具动态生成的结果表同样堆叠且带标签
  await page.goto('/tools/match/?cycle=annual&budget=100');
  const res = page.locator('#match-result table');
  await expect(res).toHaveCSS('display', 'block');
  await expect(res.locator('tbody td').first()).toHaveAttribute('data-label', '套餐');
  expect(await horizontalIssues(page)).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/rankings/');
  await expect(page.locator('main table').first()).toHaveCSS('display', 'table');
});

test('中文、数字、英文与特殊字符正常渲染（无缺字方块）', async ({ page }) => {
  await page.goto('/brands/lingdong/');
  const body = await page.locator('main').innerText();
  expect(body).toContain('¥99');
  expect(body).toContain('ld888');
  expect(body).toContain('IEPL/IPLC');
  expect(body).toContain('灵动云');
  expect(body).not.toMatch(/�|□/);
  // 以含中文与符号的元素宽度判断字体确实渲染出字形
  const wd = await page.locator('h1').evaluate((e) => e.getBoundingClientRect().width);
  expect(wd).toBeGreaterThan(100);
});

test('不存在的地址返回真实 404', async ({ page }) => {
  const res = await page.goto('/this-page-does-not-exist/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('404');
});

test('桌面导航：链接跳转与浏览器返回', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('#main-nav > ul > li > a', { hasText: '品牌数据库' }).click();
  await expect(page).toHaveURL(/\/brands\/$/);
  await page.locator('.cards a', { hasText: '灵动云' }).first().click();
  await expect(page).toHaveURL(/\/brands\/lingdong\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/brands\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

test('移动菜单：aria-expanded、焦点管理与 Esc 关闭', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const btn = page.locator('.nav-toggle');
  const nav = page.locator('#main-nav');
  await expect(btn).toBeVisible();
  await expect(nav).toBeHidden();
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(nav).toBeVisible();
  await expect(nav.locator('a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(btn).toBeFocused();
  await btn.click();
  await nav.locator('a', { hasText: '机场怎么选' }).click();
  await expect(page).toHaveURL(/\/guide\/choose\/$/);
});

test('键盘：跳到正文链接、Tab 可达导航、Enter 打开菜单、焦点可见', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/guide/choose/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  // 跳过链接 → 站点标识 → Telegram 图标 → 个人中心图标 → 菜单按钮
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await expect(page.locator('.nav-toggle')).toBeFocused();
  const outline = await page.locator('.nav-toggle').evaluate((e) => getComputedStyle(e).outlineStyle);
  expect(outline).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-nav')).toBeVisible();
  // 折叠目录可用键盘展开
  await page.keyboard.press('Escape');
  const summary = page.locator('.toc-mobile summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.toc-mobile ul')).toBeVisible();
});

test('三栏布局随宽度收起', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/guide/choose/');
  await expect(page.locator('.doc-left')).toBeVisible();
  await expect(page.locator('.doc-right')).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 900 });
  await expect(page.locator('.doc-right')).toBeHidden();
  await expect(page.locator('.doc-left')).toBeVisible();
  await expect(page.locator('.toc-mobile')).toBeVisible();
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(page.locator('.doc-left')).toBeHidden();
});

test('搜索：有结果、空结果、从顶栏提交', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/search/');
  await page.fill('#search-q', '灵动云');
  await page.click('#search-form button[type=submit]');
  await expect(page.locator('#search-result .result-count')).toContainText('找到');
  await expect(page.locator('#search-result a[href="/brands/lingdong/"]')).toBeVisible();
  await page.fill('#search-q', 'zzzqqq不存在');
  await page.click('#search-form button[type=submit]');
  await expect(page.locator('#search-result')).toContainText('没有找到');
  // 套餐名也能搜到品牌
  await page.fill('#search-q', '穿云');
  await page.keyboard.press('Enter');
  await expect(page.locator('#search-result a[href="/brands/lingdong/"]')).toBeVisible();
  await page.goto('/');
  await page.fill('#hq', '年付');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\/\?q=/);
  await expect(page.locator('#search-result .result-count')).toContainText('找到');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('智慧选购助手：过滤、错误态、无匹配、首页带参进入', async ({ page }) => {
  await page.goto('/tools/match/');
  await page.fill('#m-budget', '100');
  await page.selectOption('#m-cycle', 'annual');
  await page.fill('#m-gb', '50');
  await page.click('#match-form button[type=submit]');
  const out = page.locator('#match-result');
  await expect(out).toContainText('飞猫云');
  await expect(out).toContainText('学生版');
  await expect(out).not.toContainText('MINI链接');
  // 第三方订阅：灵动云仅破晓、凌霄
  await page.fill('#m-budget', '');
  await page.fill('#m-gb', '');
  await page.selectOption('#m-cycle', 'monthly');
  await page.selectOption('#m-sub', 'third-party');
  await page.click('#match-form button[type=submit]');
  await expect(out).toContainText('破晓');
  await expect(out).not.toContainText('拂风');
  await expect(out).not.toContainText('暮光加速');
  // 错误态
  await page.fill('#m-budget', 'abc');
  await page.click('#match-form button[type=submit]');
  await expect(out.locator('[role=alert]')).toContainText('预算');
  // 无匹配
  await page.fill('#m-budget', '1');
  await page.click('#match-form button[type=submit]');
  await expect(out).toContainText('没有匹配的套餐');
  // 清空
  await page.click('#match-form button[type=reset]');
  await expect(out).toBeEmpty();
  // 首页预算选择器
  await page.goto('/');
  await page.fill('#q-budget', '30');
  await page.selectOption('#q-cycle', 'monthly');
  await page.fill('#q-gb', '100');
  await page.locator('[data-module="05"] button[type=submit]').click();
  await expect(page).toHaveURL(/\/tools\/match\/\?budget=30/);
  await expect(page.locator('#match-result .result-count')).toContainText('匹配到');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://jichangbaodian.blog/tools/match/');
});

test('套餐比较：添加、重复、上限、移除、清空', async ({ page }) => {
  await page.goto('/tools/compare/');
  const out = page.locator('#cmp-result');
  await expect(out).toContainText('尚未选择');
  await page.selectOption('#cmp-brand', 'lingdong');
  await page.selectOption('#cmp-plan', 'lingdong-05-12m');
  await page.click('#cmp-add');
  await expect(out).toContainText('再选至少 1 个');
  await page.click('#cmp-add');
  await expect(out.locator('[role=alert]')).toContainText('已在比较列表');
  await page.selectOption('#cmp-plan', 'lingdong-06-once');
  await page.click('#cmp-add');
  await expect(out.locator('table')).toBeVisible();
  await expect(out).toContainText('¥8.25');
  await expect(out).toContainText('—（一次性）');
  await page.selectOption('#cmp-brand', 'flycat');
  await page.selectOption('#cmp-plan', 'flycat-01-12m');
  await page.click('#cmp-add');
  await page.selectOption('#cmp-plan', 'flycat-02-1m');
  await page.click('#cmp-add');
  await expect(out.locator('tbody tr')).toHaveCount(4);
  await page.selectOption('#cmp-plan', 'flycat-03-1m');
  await page.click('#cmp-add');
  await expect(out.locator('[role=alert]')).toContainText('最多比较 4 个');
  await page.locator('#cmp-chosen button').first().click();
  await expect(page.locator('#cmp-chosen li')).toHaveCount(3);
  await page.click('#cmp-clear');
  await expect(page.locator('#cmp-chosen li')).toHaveCount(0);
  await expect(out).toContainText('尚未选择');
});

test('年付/优惠计算：未确认不打折、确认后打折、无效输入拒绝', async ({ page }) => {
  await page.goto('/tools/cost/');
  const out = page.locator('#cost-result');
  await page.fill('#c-price', '99');
  await page.click('#cost-form button[type=submit]');
  await expect(out).toContainText('¥99.00');
  await expect(out).toContainText('¥8.25');
  await expect(out).toContainText('未套用');
  await page.check('#c-confirmed');
  await page.click('#cost-form button[type=submit]');
  await expect(out).toContainText('¥79.20');
  await expect(out).toContainText('¥6.60');
  for (const bad of ['', '-5', 'abc', '0', '1.234']) {
    await page.fill('#c-price', bad);
    await page.click('#cost-form button[type=submit]');
    await expect(out.locator('[role=alert]'), bad).toBeVisible();
  }
  await page.fill('#c-price', '99');
  await page.fill('#c-rate', '8');
  await page.click('#cost-form button[type=submit]');
  await expect(out.locator('[role=alert]')).toContainText('折扣');
});

test('流量估算：公式结果与错误态', async ({ page }) => {
  await page.goto('/tools/traffic/');
  await page.click('#traffic-form button[type=submit]');
  await expect(page.locator('#traffic-result')).toContainText('135');
  await page.fill('#t-hours', '30');
  await page.click('#traffic-form button[type=submit]');
  await expect(page.locator('#traffic-result [role=alert]')).toBeVisible();
});

test('订阅兼容筛选：按证据状态、协议与套餐名过滤', async ({ page }) => {
  await page.goto('/tools/compatibility/');
  const rows = page.locator('#compat-table tbody tr:visible');
  await expect(rows).toHaveCount(20);
  await page.selectOption('#k-status', 'has-basis');
  await expect(rows).toHaveCount(7);
  await expect(page.locator('#compat-count')).toContainText('7 / 20');
  await page.selectOption('#k-status', 'by-request-some-plans');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('灵动云');
  await page.selectOption('#k-status', 'any');
  await page.fill('#k-plan', '破晓');
  await expect(rows).toHaveCount(1);
  await page.fill('#k-plan', '不存在的套餐');
  await expect(page.locator('#compat-count')).toContainText('没有符合条件');
  await page.click('#compat-form button[type=reset]');
  await expect(rows).toHaveCount(20);
});

test('购买风险清单：勾选、本地存储持久化、重置', async ({ page }) => {
  await page.goto('/tools/checklist/');
  await expect(page.locator('#checklist-progress')).toContainText('0 / 12');
  await page.check('input[name="price-total"]');
  await page.check('input[name="refund-rule"]');
  await expect(page.locator('#checklist-progress')).toContainText('2 / 12');
  await page.reload();
  await expect(page.locator('input[name="price-total"]')).toBeChecked();
  await expect(page.locator('#checklist-progress')).toContainText('2 / 12');
  const stored = await page.evaluate(() => localStorage.getItem('jcbd-checklist-v1'));
  expect(JSON.parse(stored!)).toEqual(['price-total', 'refund-rule']);
  await page.click('#checklist-reset');
  await expect(page.locator('#checklist-progress')).toContainText('0 / 12');
});

test('首页：30 个模块、内嵌计算器、无失效按钮', async ({ page }) => {
  await page.goto('/');
  const mods = await page.locator('[data-module]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-module')))].sort());
  expect(mods).toEqual(Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, '0')));
  await page.fill('[data-module="18"] #c-price', '99');
  await page.locator('[data-module="18"] button[type=submit]').click();
  await expect(page.locator('#cost-result')).toContainText('¥8.25');
  const hrefs = await page.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(hrefs.every((h) => h && h !== '#')).toBe(true);
  await expect(page.locator('h1')).toHaveText('机场宝典 · 一站式机场选购与实用知识指南');
});

test('推广链接：sponsored 标记；梯子云不可点击', async ({ page }) => {
  await page.goto('/brands/lingdong/');
  const a = page.locator('a[data-affiliate="lingdong"]').first();
  await expect(a).toHaveAttribute('href', 'https://varnexa.lingdongaff.com/#/?code=cRtb57aR');
  await expect(a).toHaveAttribute('rel', /sponsored/);
  await page.goto('/brands/tiziyun/');
  await expect(page.locator('a[href*="tizi2.lingdongaff.com"]')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('https://tizi2.lingdongaff.com/#/?code=NSTRhs22');
  await expect(page.locator('main')).toContainText('目的品牌未确认');
});

test.describe('无 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('正文、价格表与工具说明在无 JS 时仍可读', async ({ page }) => {
    await page.goto('/guide/choose/');
    expect((await page.locator('article').innerText()).length).toBeGreaterThan(1500);
    await page.goto('/prices/');
    await expect(page.locator('table').first()).toBeVisible();
    await expect(page.locator('main')).toContainText('穿云');
    await page.goto('/tools/match/');
    await expect(page.locator('main')).toContainText('筛选规则');
    await expect(page.locator('main table').first()).toBeVisible();
    await page.goto('/tools/compatibility/');
    await expect(page.locator('#compat-table tbody tr')).toHaveCount(20);
  });
});

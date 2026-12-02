import { test, expect, type Page } from '@playwright/test';

const PAGES = ['', 'favorites', 'subscriptions', 'budget', 'compare', 'coupons', 'price-watch', 'profile', 'checklist', 'bookmarks', 'learning', 'risk-watch', 'history', 'notifications', 'settings'];
const url = (slug: string) => (slug ? `/user/${slug}/` : '/user/');
const ready = (page: Page) => page.waitForFunction(() => document.documentElement.dataset.userReady === '1');
const store = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('jcbd-user-v1') ?? 'null'));
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}
const horizontalIssues = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth) out.push(`页面溢出 ${doc.scrollWidth - doc.clientWidth}px`);
    for (const e of document.querySelectorAll<HTMLElement>('body *')) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || e.clientWidth === 0) continue;
      if (e.scrollWidth - e.clientWidth > 1 && (s.overflowX === 'auto' || s.overflowX === 'scroll' || e.classList.contains('table-wrap'))) out.push(`${e.tagName}.${e.className}`);
    }
    return out;
  });

test('15 个个人中心路由：直接访问与刷新均 200、noindex、无控制台错误、无横向滚动', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  for (const w of [375, 1440]) {
    await page.setViewportSize({ width: w, height: 850 });
    for (const slug of PAGES) {
      const res = await page.goto(url(slug));
      expect(res?.status(), slug).toBe(200);
      await ready(page);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
      await expect(page.locator('#uc-app .uc-card, #uc-app .uc-stats').first()).toBeVisible();
      expect(await horizontalIssues(page), `${slug}@${w}`).toEqual([]);
    }
  }
  await page.reload();
  await ready(page);
  await expect(page.locator('h1')).toHaveText('个人资料设置');
  expect(errors).toEqual([]);
});

test('入口：导航、头像图标、Telegram 图标、首页按钮；首页白色按钮文字可见', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const tg = page.locator('.icon-btn.tg');
  await expect(tg).toBeVisible();
  await expect(tg).toHaveAttribute('href', 'https://t.me/+vaDF0_RAvJ9hN2Y1');
  await expect(tg).toHaveAttribute('target', '_blank');
  await expect(page.locator('#main-nav > ul > li > a').last()).toHaveText('个人中心');
  for (const text of ['机场怎么选', '进入个人宝典']) {
    const b = page.locator('.hero .cta a', { hasText: text });
    await expect(b).toBeVisible();
    const [color, bg] = await b.evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
    expect(color).toBe('rgb(255, 255, 255)');
    expect(bg).not.toBe('rgb(255, 255, 255)');
  }
  await page.locator('.hero .cta a', { hasText: '进入个人宝典' }).click();
  await expect(page).toHaveURL(/\/user\/$/);
  await page.goto('/');
  await page.locator('.icon-btn.user').click();
  await expect(page).toHaveURL(/\/user\/$/);
  // 移动端：图标在菜单按钮旁可见，菜单内有个人中心
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await expect(page.locator('.icon-btn.tg')).toBeVisible();
  await expect(page.locator('.icon-btn.user')).toBeVisible();
  await page.locator('.nav-toggle').click();
  await page.locator('#main-nav a', { hasText: '个人中心' }).click();
  await expect(page).toHaveURL(/\/user\/$/);
});

test('新用户：初始数据为 0 或空状态', async ({ page }) => {
  await page.goto('/user/');
  await ready(page);
  const stats = page.locator('.uc-stat');
  await expect(stats.filter({ hasText: '收藏机场' }).locator('b')).toHaveText('0');
  await expect(stats.filter({ hasText: '已记录套餐' }).locator('b')).toHaveText('0');
  await expect(stats.filter({ hasText: '每月网络支出' }).locator('b')).toHaveText('¥0');
  await expect(stats.filter({ hasText: '年度网络预算' }).locator('b')).toHaveText('未设置');
  await expect(stats.filter({ hasText: '知识学习进度' }).locator('b')).toHaveText('0/26');
  await expect(page.locator('#uc-app')).toContainText('没有 30 天内到期的套餐');
  await expect(page.locator('#uc-app')).toContainText('20 家品牌');
  await expect(page.locator('#uc-app')).toContainText('275 个套餐价格点');
});

test('品牌收藏：全站按钮与个人中心联动、分类、备注、筛选、加入对比、取消', async ({ page }) => {
  await page.goto('/brands/');
  await page.locator('[data-fav-brand="lingdong"]').click();
  await expect(page.locator('[data-fav-brand="lingdong"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/brands/flycat/');
  await page.locator('[data-fav-brand="flycat"]').first().click();
  await page.goto('/prices/');
  await expect(page.locator('[data-fav-brand="lingdong"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-fav-brand="worryfree"]').click();
  await expect(page.locator('[data-user-badge]')).toHaveText('3');
  await page.goto('/user/favorites/');
  await ready(page);
  await expect(page.locator('.uc-item')).toHaveCount(3);
  // 默认按最低月付标价排序：无忧连接 ¥19 < 灵动云 ¥20 < 飞猫云 ¥25
  await expect(page.locator('.uc-item h3').first()).toContainText('无忧连接');
  const first = page.locator('.uc-item').filter({ hasText: '灵动云' });
  await first.locator('select[name="cat"]').selectOption('主用候选');
  await page.locator('.uc-item').filter({ hasText: '灵动云' }).locator('input[name="note"]').fill('https://example.com/sub');
  await page.keyboard.press('Tab');
  await expect(page.locator('.uc-flash.err')).toContainText('请勿填写链接');
  await page.locator('.uc-item').filter({ hasText: '灵动云' }).locator('input[name="note"]').fill('等年付活动');
  await page.keyboard.press('Tab');
  await expect(page.locator('.uc-flash')).toContainText('备注已保存');
  await page.locator('select[name="l"]').selectOption('BGP');
  await expect(page.locator('.uc-item')).toHaveCount(1);
  await page.locator('select[name="l"]').selectOption('any');
  await page.locator('.uc-item').filter({ hasText: '灵动云' }).getByRole('button', { name: '加入对比' }).click();
  await page.locator('.uc-item').filter({ hasText: '飞猫云' }).getByRole('button', { name: '加入对比' }).click();
  await page.locator('.uc-item').filter({ hasText: '无忧连接' }).getByRole('button', { name: '取消收藏' }).click();
  await expect(page.locator('.uc-item')).toHaveCount(2);
  await page.reload();
  await ready(page);
  await expect(page.locator('.uc-item')).toHaveCount(2);
  const s = await store(page);
  expect(s.favorites.find((f: { brandId: string }) => f.brandId === 'lingdong')).toMatchObject({ category: '主用候选', note: '等年付活动' });
  await page.goto('/user/compare/');
  await ready(page);
  await expect(page.locator('table')).toContainText('灵动云');
  await expect(page.locator('table')).toContainText('飞猫云');
});

test('套餐管理：新增、校验、到期状态、修改、归档、删除', async ({ page }) => {
  await page.goto('/user/subscriptions/');
  await ready(page);
  const iso = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('sv-SE');
  const fill = async (plan: string, price: string, exp: string, note = '') => {
    await page.locator('input[name="planName"]').fill(plan);
    await page.locator('input[name="price"]').fill(price);
    await page.locator('input[name="expiresAt"]').fill(exp);
    await page.locator('input[name="note"]').fill(note);
    await page.locator('.uc-form button[type="submit"]').click();
  };
  await fill('拂风', 'abc', iso(5));
  await expect(page.locator('.uc-flash.err')).toContainText('价格');
  await fill('拂风', '20', iso(5), 'vless://secret');
  await expect(page.locator('.uc-flash.err')).toContainText('请勿');
  await fill('拂风', '20', iso(5), '主力');
  await expect(page.locator('.uc-item').first()).toContainText('7 天内到期');
  await expect(page.locator('.uc-item').first()).toContainText('5 天');
  await page.locator('select[name="cycle"]').selectOption('12');
  await fill('穿云', '99', iso(200));
  await expect(page.locator('.uc-item').nth(1)).toContainText('正常使用');
  await page.locator('input[name="purchasedAt"]').fill(iso(-40));
  await fill('旧套餐', '30', iso(-3));
  await expect(page.locator('.uc-item').nth(2)).toContainText('已到期');
  // 修改
  await page.locator('.uc-item').first().getByRole('button', { name: '修改' }).click();
  await expect(page.locator('input[name="planName"]')).toHaveValue('拂风');
  await page.locator('input[name="planName"]').fill('拂风（续）');
  await page.locator('.uc-form button[type="submit"]').click();
  await expect(page.locator('.uc-item').first()).toContainText('拂风（续）');
  // 归档
  await page.locator('.uc-item').filter({ hasText: '旧套餐' }).getByRole('button', { name: '归档' }).click();
  await expect(page.locator('.uc-card').filter({ hasText: '历史套餐归档（1）' })).toContainText('旧套餐');
  // 删除（确认框）
  page.once('dialog', (d) => d.accept());
  await page.locator('.uc-item').filter({ hasText: '旧套餐' }).getByRole('button', { name: '删除' }).click();
  await expect(page.locator('#uc-app')).not.toContainText('旧套餐');
  await page.reload();
  await ready(page);
  await expect(page.locator('.uc-card').filter({ hasText: '当前套餐（2）' })).toBeVisible();
  // 首页与预算、消息联动
  await page.goto('/user/');
  await ready(page);
  await expect(page.locator('.uc-stat').filter({ hasText: '已记录套餐' }).locator('b')).toHaveText('2');
  await expect(page.locator('.uc-stat').filter({ hasText: '每月网络支出' }).locator('b')).toHaveText('¥28.25');
  await expect(page.locator('.uc-card').filter({ hasText: '即将到期套餐' })).toContainText('拂风（续）');
  await page.goto('/user/notifications/');
  await ready(page);
  await expect(page.locator('#uc-app')).toContainText('套餐到期提醒');
  await page.goto('/user/budget/');
  await ready(page);
  await page.locator('input[name="monthly"]').fill('25');
  await page.locator('input[name="annual"]').fill('100');
  await page.locator('.uc-form button[type="submit"]').click();
  await expect(page.locator('.uc-kv').first()).toContainText('超出 ¥3.25');
  await expect(page.locator('#uc-app')).toContainText('一次付清');
  await expect(page.locator('#uc-app table').first()).toBeVisible();
});

test('对比方案：2–5 家限制、保存、重命名、删除', async ({ page }) => {
  await page.goto('/user/compare/');
  await ready(page);
  await page.locator('input[name="brands"][value="lingdong"]').check();
  await page.locator('.uc-form button[type="submit"]').click();
  await expect(page.locator('.uc-flash.err')).toContainText('2 至 5 家');
  for (const id of ['lingdong', 'twilight', 'breezenet']) await page.locator(`input[name="brands"][value="${id}"]`).check();
  await page.locator('input[name="name"]').first().fill('年付候选');
  await page.locator('.uc-form button[type="submit"]').click();
  const t = page.locator('#uc-app table');
  await expect(t).toContainText('第三方订阅规则');
  await expect(t).toContainText('仅破晓、凌霄');
  await expect(t).toContainText('ld888');
  await expect(t).toContainText('不代表性能排名');
  await page.locator('input[name="rename"]').fill('三家对比');
  await page.keyboard.press('Tab');
  await page.reload();
  await ready(page);
  await expect(page.locator('input[name="rename"]')).toHaveValue('三家对比');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: '删除方案' }).click();
  await expect(page.locator('#uc-app')).toContainText('还没有保存任何对比方案');
});

test('优惠宝典、价格关注、需求匹配', async ({ page }) => {
  await page.goto('/user/coupons/');
  await ready(page);
  await expect(page.locator('.uc-item')).toHaveCount(20);
  const star = page.locator('.uc-item').filter({ hasText: '星岛梦' });
  await expect(star).toContainText('折扣比例未确认');
  await expect(star).toContainText('nmw888');
  await expect(page.locator('.uc-item').filter({ hasText: '梯子云' })).toContainText('入口待核实');
  await expect(page.locator('.uc-item a[href*="tizi2.lingdongaff.com"]')).toHaveCount(0);
  await expect(page.locator('.uc-item').first().locator('a[rel*="sponsored"]')).toHaveAttribute('href', 'https://varnexa.lingdongaff.com/#/?code=cRtb57aR');
  await page.locator('.uc-item').first().getByRole('button', { name: '☆ 收藏' }).click();
  await page.locator('input[type="checkbox"]').first().check();
  await expect(page.locator('.uc-item')).toHaveCount(1);

  await page.goto('/user/price-watch/');
  await ready(page);
  await page.locator('select[name="p"]').selectOption('lingdong-05-12m');
  await page.getByRole('button', { name: '关注', exact: true }).click();
  const row = page.locator('#uc-app tbody tr');
  await expect(row).toContainText('¥99');
  await expect(row).toContainText('¥8.25');
  await expect(row).toContainText('无变化');
  await expect(page.locator('#uc-app')).toContainText('不生成趋势图');
  await page.locator('select[name="p"]').selectOption('lingdong-05-12m');
  await page.getByRole('button', { name: '关注', exact: true }).click();
  await expect(page.locator('.uc-flash.err')).toContainText('已在关注列表');

  await page.goto('/user/profile/');
  await ready(page);
  await page.locator('input[name="budget"]').fill('20');
  await page.locator('select[name="cycle"]').selectOption('monthly');
  await page.locator('.uc-form button[type="submit"]').click();
  const a = await page.locator('.uc-item h3').allInnerTexts();
  expect(a.length).toBeGreaterThan(0);
  await expect(page.locator('.uc-item').first()).toContainText('不超过每月预算');
  await page.locator('select[name="client"]').selectOption('clash');
  await page.locator('input[name="budget"]').fill('');
  await page.locator('.uc-form button[type="submit"]').click();
  const b = await page.locator('.uc-item h3').allInnerTexts();
  expect(b).not.toEqual(a);
  await expect(page.locator('#uc-app')).toContainText('资料缺口');
  await expect(page.locator('#uc-app')).not.toContainText('暮光加速');
  await page.locator('input[name="budget"]').fill('1');
  await page.locator('input[name="gb"]').fill('5000');
  await page.locator('.uc-form button[type="submit"]').click();
  await expect(page.locator('#uc-app')).toContainText('没有同时满足全部条件');
});

test('选购清单、知识收藏、学习路线', async ({ page }) => {
  await page.goto('/user/checklist/');
  await ready(page);
  await page.locator('select[name="brand"]').selectOption('lingdong');
  await page.getByRole('button', { name: '创建' }).click();
  const list = page.locator('.uc-card').filter({ hasText: '灵动云购买清单' });
  await expect(list.locator('.uc-checklist li')).toHaveCount(15);
  await list.locator('.uc-checklist input').nth(0).check();
  await page.locator('.uc-card').filter({ hasText: '灵动云购买清单' }).locator('.uc-checklist input').nth(1).check();
  await page.locator('.uc-card').filter({ hasText: '灵动云购买清单' }).locator('.uc-checklist input').nth(2).check();
  await expect(page.locator('#uc-app')).toContainText('已完成 3 / 15（20%）');
  await expect(page.locator('#uc-app')).toContainText('不是品牌安全评分');
  await page.locator('input[name="custom"]').fill('确认支付方式');
  await page.getByRole('button', { name: '添加', exact: true }).click();
  await expect(page.locator('#uc-app')).toContainText('已完成 3 / 16');
  await page.reload();
  await ready(page);
  await expect(page.locator('#uc-app')).toContainText('确认支付方式');

  await page.goto('/guide/choose/');
  await page.locator('[data-bookmark]').click();
  await expect(page.locator('[data-bookmark]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/user/bookmarks/');
  await ready(page);
  await expect(page.locator('.uc-card').filter({ hasText: '机场选购攻略（1）' })).toContainText('机场怎么选');
  await page.locator('select[name="cat"]').selectOption('机场入门知识');
  await expect(page.locator('.uc-card').filter({ hasText: '机场入门知识（1）' })).toBeVisible();
  await page.goto('/user/history/');
  await ready(page);
  await expect(page.locator('#uc-app')).toContainText('机场怎么选');

  await page.goto('/user/learning/');
  await ready(page);
  await expect(page.locator('#uc-app')).toContainText('已学习 0 / 26 篇');
  await page.getByRole('button', { name: /^标记已学习/ }).first().click();
  await page.getByRole('button', { name: /^标记已学习/ }).first().click();
  await expect(page.locator('#uc-app')).toContainText('已学习 2 / 26 篇（8%）');
  await expect(page.locator('.uc-card').filter({ hasText: '第一阶段' }).locator('h2')).toContainText('2/4');
  for (const href of await page.locator('.uc-checklist a').evaluateAll((as) => as.map((x) => x.getAttribute('href')))) {
    const r = await page.request.get(href!);
    expect(r.status(), href!).toBe(200);
  }
  await page.getByRole('button', { name: /^重新学习/ }).first().click();
  await expect(page.locator('#uc-app')).toContainText('已学习 1 / 26 篇');
});

test('风险关注、浏览记录、消息', async ({ page }) => {
  await page.goto('/user/risk-watch/');
  await ready(page);
  await page.locator('select[name="b"]').selectOption('tiziyun');
  await page.getByRole('button', { name: '关注', exact: true }).click();
  const c = page.locator('.uc-card').filter({ hasText: '梯子云' }).last();
  await expect(c).toContainText('目的品牌未确认');
  await expect(c.locator('.uc-item').filter({ hasText: '线路维护' })).toContainText('尚未收录相关事件');
  await expect(page.locator('#uc-app')).not.toContainText('零风险');
  await expect(page.locator('#uc-app')).not.toContainText('绝对安全');

  await page.goto('/brands/lingdong/');
  await page.goto('/articles/traffic-budget/');
  await page.goto('/user/history/');
  await ready(page);
  await expect(page.locator('.uc-checklist li')).toHaveCount(2);
  await page.getByRole('button', { name: /^删除记录/ }).first().click();
  await expect(page.locator('.uc-checklist li')).toHaveCount(1);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: '清空全部记录' }).click();
  await expect(page.locator('#uc-app')).toContainText('还没有浏览记录');
  // 关闭记录后不再新增
  await page.goto('/user/settings/');
  await ready(page);
  await page.locator('input[name="history"]').uncheck();
  await page.locator('.uc-form button[type="submit"]').click();
  await page.goto('/brands/flycat/');
  expect((await store(page)).history).toEqual([]);

  await page.goto('/user/notifications/');
  await ready(page);
  await expect(page.locator('#uc-app')).toContainText('个人宝典中心上线');
  await expect(page.locator('#uc-app')).toContainText('不会在你离线时推送');
  await page.getByRole('button', { name: '全部标为已读' }).click();
  await expect(page.locator('#uc-app')).toContainText('未读 0');
});

test('设置：昵称头像、导出、导入校验、重置与清空（带确认）', async ({ page }) => {
  await page.goto('/user/settings/');
  await ready(page);
  await page.locator('input[name="nickname"]').fill('老王');
  await page.locator('input[name="avatar"][value="2"]').check();
  await page.locator('input[name="compact"]').check();
  await page.locator('.uc-form button[type="submit"]').click();
  await expect(page.locator('[data-uc-name]')).toHaveText('老王');
  await expect(page.locator('[data-uc-avatar]')).toHaveText('老');
  await expect(page.locator('.uc')).toHaveClass(/compact/);
  await page.goto('/brands/');
  await page.locator('[data-fav-brand="sogo"]').click();
  await page.goto('/user/settings/');
  await ready(page);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出 JSON 备份' }).click()]);
  expect(dl.suggestedFilename()).toMatch(/^jichangbaodian-user-\d{4}-\d{2}-\d{2}\.json$/);
  const text = (await (await dl.createReadStream()).toArray()).map(String).join('');
  const backup = JSON.parse(text);
  expect(backup).toMatchObject({ app: 'jichangbaodian-user', version: 1 });
  expect(backup.favorites).toHaveLength(1);
  // 清空：先取消，再确认
  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('button', { name: '清空全部个人数据' }).click();
  expect((await store(page)).favorites).toHaveLength(1);
  page.once('dialog', (d) => {
    expect(d.message()).toContain('无法恢复');
    void d.accept();
  });
  await page.getByRole('button', { name: '清空全部个人数据' }).click();
  await expect(page.locator('.uc-flash')).toContainText('已清空');
  expect((await store(page)).favorites).toHaveLength(0);
  await expect(page.locator('[data-uc-name]')).toHaveText('未命名访客');
  // 导入：坏文件被拒绝且不覆盖
  await page.locator('#uc-import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other","version":1}') });
  await expect(page.locator('.uc-flash.err')).toContainText('导入失败');
  await page.locator('#uc-import').setInputFiles({ name: 'new.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'jichangbaodian-user', version: 9 })) });
  await expect(page.locator('.uc-flash.err')).toContainText('更新的版本');
  expect((await store(page)).favorites).toHaveLength(0);
  // 导入：正确备份恢复
  page.once('dialog', (d) => d.accept());
  await page.locator('#uc-import').setInputFiles({ name: 'ok.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.locator('.uc-flash')).toContainText('备份已导入');
  expect((await store(page)).favorites).toHaveLength(1);
  await expect(page.locator('[data-uc-name]')).toHaveText('老王');
  // 重置偏好保留收藏
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: '重置偏好设置' }).click();
  const s = await store(page);
  expect(s.profile.nickname).toBe('');
  expect(s.favorites).toHaveLength(1);
});

test('SEO 保护：个人中心不进入 sitemap 与搜索索引，公开页不受影响', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).not.toContain('/user');
  expect((sitemap.match(/<loc>/g) ?? []).length).toBe(64);
  const index = await (await request.get('/search-index.json')).text();
  expect(index).not.toContain('/user/');
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap: https://jichangbaodian.blog/sitemap.xml');
  await page.goto('/guide/choose/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://jichangbaodian.blog/guide/choose/');
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

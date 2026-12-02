import { describe, it, expect } from 'vitest';
import raw from '@/data/generated/brands.json';
import type { Dataset } from '@/lib/types';
import { subStatusByBrand, subPlansByBrand } from '@/data/compat';
import {
  defaultData, parseStored, validateImport, exportJSON, containsSecretLike, daysLeft, subState, budgetSummary, budgetReferencePlans,
  cycleDifferences, matchNeeds, buildNotifications, STORE_VERSION, APP_ID, type BrandFacts, type Subscription, type NoticeContext,
} from '@/lib/userStore';

const d = raw as unknown as Dataset;
const ctx = { subStatusByBrand, subPlansByBrand };
const facts: BrandFacts[] = d.brands.map((b) => ({ id: b.id, name: b.name, lineText: b.network.find((n) => /线路/.test(n.label ?? ''))?.text ?? '', regionText: b.network.find((n) => /地区|节点/.test(n.label ?? ''))?.text ?? '' }));
const sub = (o: Partial<Subscription> = {}): Subscription => ({ id: 's1', brandId: 'lingdong', brandName: '灵动云', planName: '拂风', priceFen: 2000, cycleMonths: 1, purchasedAt: '2026-11-01', expiresAt: '2026-12-31', monthlyGB: 100, renew: false, role: 'main', note: '', archived: false, ...o });

describe('存储与版本', () => {
  it('新用户数据全部为空或 0', () => {
    const x = defaultData();
    expect(x.version).toBe(STORE_VERSION);
    expect([x.favorites, x.subscriptions, x.compares, x.couponFavs, x.priceWatch, x.checklists, x.bookmarks, x.learning, x.riskWatch, x.history].every((a) => a.length === 0)).toBe(true);
    expect(x.budget.monthlyFen).toBeNull();
  });
  it('损坏、空、他站或更高版本的存储回到默认值而不抛错', () => {
    for (const bad of [null, '', '{', '[]', '"x"', JSON.stringify({ app: 'other', version: 1 }), JSON.stringify({ app: APP_ID, version: 99 })]) expect(parseStored(bad).favorites).toEqual([]);
  });
  it('缺失字段补默认值，已有数据保留', () => {
    const x = parseStored(JSON.stringify({ app: APP_ID, version: 1, favorites: [{ brandId: 'flycat', category: 'a', note: '', addedAt: '2026-12-02' }], settings: { compact: true } }));
    expect(x.favorites).toHaveLength(1);
    expect(x.settings.compact).toBe(true);
    expect(x.settings.historyEnabled).toBe(true);
    expect(x.learning).toEqual([]);
  });
  it('导出再导入保持一致', () => {
    const x = defaultData();
    x.favorites.push({ brandId: 'lingdong', category: '主用候选', note: '观察', addedAt: '2026-12-02' });
    x.subscriptions.push(sub());
    const res = validateImport(exportJSON(x));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.favorites).toEqual(x.favorites);
      expect(res.data.subscriptions).toEqual(x.subscriptions);
    }
  });
  it('导入校验拒绝错误结构与版本', () => {
    const bad = (t: string) => expect(validateImport(t).ok, t).toBe(false);
    bad('not json');
    bad('[]');
    bad(JSON.stringify({ version: 1 }));
    bad(JSON.stringify({ app: APP_ID }));
    bad(JSON.stringify({ app: APP_ID, version: 0 }));
    bad(JSON.stringify({ app: APP_ID, version: STORE_VERSION + 1 }));
    bad(JSON.stringify({ app: APP_ID, version: 1, favorites: {} }));
    bad(JSON.stringify({ app: APP_ID, version: 1, settings: [] }));
    bad(JSON.stringify({ app: APP_ID, version: 1, subscriptions: [{ id: 1 }] }));
    bad(JSON.stringify({ app: APP_ID, version: 1, subscriptions: [sub({ priceFen: 1.5 })] }));
  });
  it('拒绝含链接、令牌或密码的内容', () => {
    expect(containsSecretLike('https://example.com/sub?token=abc')).toBe(true);
    expect(containsSecretLike('vless://xxxx')).toBe(true);
    expect(containsSecretLike('密码：123456')).toBe(true);
    expect(containsSecretLike('等双十一活动再续费')).toBe(false);
    expect(validateImport(JSON.stringify({ app: APP_ID, version: 1, subscriptions: [sub({ note: 'https://x.y/sub' })] })).ok).toBe(false);
    expect(validateImport(JSON.stringify({ app: APP_ID, version: 1, favorites: [{ brandId: 'a', note: 'token=abc' }] })).ok).toBe(false);
  });
});

describe('到期计算', () => {
  it('剩余天数', () => {
    expect(daysLeft('2026-12-31', '2026-12-02')).toBe(29);
    expect(daysLeft('2026-12-02', '2026-12-02')).toBe(0);
    expect(daysLeft('2026-12-01', '2026-12-02')).toBe(-1);
    expect(daysLeft('2027-03-01', '2026-12-02')).toBe(89);
    expect(daysLeft('', '2026-12-02')).toBeNull();
    expect(daysLeft('2026-13-40', '2026-12-02')).toBeNull();
  });
  it('四种日期状态', () => {
    expect(subState(120)).toBe('active');
    expect(subState(31)).toBe('active');
    expect(subState(30)).toBe('due30');
    expect(subState(8)).toBe('due30');
    expect(subState(7)).toBe('due7');
    expect(subState(0)).toBe('due7');
    expect(subState(-1)).toBe('expired');
    expect(subState(null)).toBe('unknown');
  });
});

describe('预算', () => {
  it('年付按月折算、主备分开、一次性包单列、过期与归档不计', () => {
    const x = defaultData();
    x.budget = { monthlyFen: 5000, annualFen: 30000, monthlyGB: null, backupFen: 1000, cyclePref: 'any' };
    x.subscriptions = [
      sub({ id: 'a', priceFen: 2000, cycleMonths: 1 }),
      sub({ id: 'b', priceFen: 9900, cycleMonths: 12, role: 'backup', expiresAt: '2027-06-01' }),
      sub({ id: 'c', priceFen: 19900, cycleMonths: 0, expiresAt: '' }),
      sub({ id: 'd', priceFen: 5000, cycleMonths: 1, expiresAt: '2026-11-30' }),
      sub({ id: 'e', priceFen: 5000, cycleMonths: 1, archived: true }),
    ];
    const s = budgetSummary(x, '2026-12-02');
    expect(s).toMatchObject({ mainFen: 2000, backupFen: 825, monthlyEqFen: 2825, annualFen: 33900, oneTimeFen: 19900, activeCount: 3, remainMonthlyFen: 2175, remainAnnualFen: -3900, backupRemainFen: 175 });
  });
  it('未设置预算时剩余为 null 而不是 0', () => {
    const s = budgetSummary(defaultData(), '2026-12-02');
    expect(s.remainMonthlyFen).toBeNull();
    expect(s.monthlyEqFen).toBe(0);
  });
  it('参考套餐：月付与年付口径不混用，一次性总量不当月流量', () => {
    const r = budgetReferencePlans(d.plans, { monthlyFen: 2000, annualFen: 9000, monthlyGB: 50, backupFen: null, cyclePref: 'any' });
    expect(r.monthly.length).toBeGreaterThan(0);
    expect(r.monthly.every((p) => p.cycleMonths === 1 && p.priceFen <= 2000 && p.trafficScope === 'monthly' && p.trafficGB! >= 50)).toBe(true);
    expect(r.annual.every((p) => p.cycleMonths === 12 && p.priceFen <= 9000 && p.trafficGB! >= 50)).toBe(true);
    expect(r.annual.map((p) => p.id)).toContain('flycat-01-12m');
    expect([...r.monthly, ...r.annual].some((p) => p.billing === 'one-time' || p.priceStatus !== 'historical-listed')).toBe(false);
    expect(budgetReferencePlans(d.plans, { monthlyFen: 2000, annualFen: 9000, monthlyGB: null, backupFen: null, cyclePref: 'annual' }).monthly).toEqual([]);
  });
  it('周期差额仅对同时有月付与年付标价的套餐计算', () => {
    const x = cycleDifferences(d.plans).find((c) => c.brandId === 'lingdong' && c.name === '拂风')!;
    expect(x).toMatchObject({ monthlyFen: 2000, twelveMonthsFen: 24000, annualFen: 20400, diffFen: 3600 });
    expect(cycleDifferences(d.plans).some((c) => c.name === '穿云')).toBe(false);
  });
});

describe('需求匹配', () => {
  const base = defaultData().needs;
  it('不同需求返回不同结果', () => {
    const a = matchNeeds({ ...base, budgetFen: 2000, cyclePref: 'monthly' }, d.plans, facts, ctx).map((m) => m.plan.id);
    const b = matchNeeds({ ...base, budgetFen: 1000, cyclePref: 'annual', gb: 50 }, d.plans, facts, ctx).map((m) => m.plan.id);
    const c = matchNeeds({ ...base, client: 'clash' }, d.plans, facts, ctx).map((m) => m.plan.id);
    expect(a.length && b.length && c.length).toBeTruthy();
    expect(a).not.toEqual(b);
    expect(a).not.toEqual(c);
  });
  it('预算与流量为硬条件，年付按 12 个月预算合计比较并说明一次付清', () => {
    const r = matchNeeds({ ...base, budgetFen: 800, gb: 50, cyclePref: 'annual' }, d.plans, facts, ctx);
    expect(r.every((m) => m.plan.cycleMonths === 12 && m.plan.priceFen <= 9600 && m.plan.trafficGB! >= 50)).toBe(true);
    expect(r.map((m) => m.plan.id)).toContain('flycat-01-12m');
    expect(r[0]!.reasons.join('')).toContain('一次付清');
  });
  it('需要第三方客户端时，未确认/冲突/暂停的品牌不出现；灵动云只有破晓、凌霄', () => {
    const r = matchNeeds({ ...base, client: 'shadowrocket', cyclePref: 'monthly' }, d.plans, facts, ctx);
    const all = d.plans.filter((p) => p.cycleMonths === 1 && p.priceStatus === 'historical-listed' && !p.custom);
    expect(all.some((p) => p.brandId === 'twilight')).toBe(true);
    expect(r.some((m) => ['twilight', 'flycat', 'firefly'].includes(m.plan.brandId))).toBe(false);
    const full = d.plans.filter((p) => p.brandId === 'lingdong' && p.cycleMonths === 1).map((p) => p.name);
    expect(full).toContain('拂风');
    expect(r.every((m) => m.gaps.some((g) => g.includes('需向客服确认')))).toBe(true);
  });
  it('线路与地区按资料说法筛选，并标注资料缺口', () => {
    const r = matchNeeds({ ...base, line: 'BGP', region: '韩国' }, d.plans, facts, ctx);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((m) => /BGP/i.test(m.brand.lineText) && m.brand.regionText.includes('韩'))).toBe(true);
    expect(r[0]!.gaps.some((g) => g.includes('未经独立验证'))).toBe(true);
  });
  it('一次性流量包只在备用需求中出现，且不当作月流量', () => {
    expect(matchNeeds({ ...base, role: 'main' }, d.plans, facts, ctx).some((m) => m.plan.cycleMonths === null)).toBe(false);
    const r = matchNeeds({ ...base, role: 'backup', budgetFen: 1000, gb: 100 }, d.plans, facts, ctx).filter((m) => m.plan.cycleMonths === null);
    expect(r.length).toBeGreaterThan(0);
    expect(r[0]!.reasons.join('')).toContain('不是每月额度');
  });
  it('无匹配返回空', () => {
    expect(matchNeeds({ ...base, budgetFen: 100, gb: 5000 }, d.plans, facts, ctx)).toEqual([]);
  });
});

describe('消息：只由真实变化产生', () => {
  const c: NoticeContext = { today: '2026-12-02', dataHash: 'h1', dataDate: '2026-12-01', plans: d.plans, brandNames: { lingdong: '灵动云' }, couponCodes: { lingdong: 'ld888' }, riskCounts: { lingdong: 1 }, articles: [{ url: '/a/', title: 'A' }], changelog: [] };
  it('新用户没有任何消息（更新日志除外）', () => {
    const x = defaultData();
    x.notifications = { readIds: [], seenDataHash: 'h1', knownArticles: ['/a/'] };
    expect(buildNotifications(x, c)).toEqual([]);
  });
  it('到期提醒按状态生成，已归档不提醒', () => {
    const x = defaultData();
    x.subscriptions = [sub({ id: 'a', expiresAt: '2026-12-05' }), sub({ id: 'b', expiresAt: '2026-12-25' }), sub({ id: 'c', expiresAt: '2026-11-20' }), sub({ id: 'd', expiresAt: '2027-06-01' }), sub({ id: 'e', expiresAt: '2026-12-05', archived: true })];
    const ids = buildNotifications(x, c).map((n) => n.id);
    expect(ids.sort()).toEqual(['sub-a-due7', 'sub-b-due30', 'sub-c-expired']);
  });
  it('价格、优惠码、风险、资料库、新文章：无变化不提醒，有变化才提醒', () => {
    const x = defaultData();
    const p = d.plans.find((q) => q.id === 'lingdong-01-1m')!;
    x.favorites = [{ brandId: 'lingdong', category: '', note: '', addedAt: '' }];
    x.priceWatch = [{ planId: p.id, baselineFen: p.priceFen, baselineDate: '', addedAt: '' }];
    x.couponFavs = [{ brandId: 'lingdong', code: 'ld888' }];
    x.riskWatch = [{ brandId: 'lingdong', topics: [], seenCount: 1 }];
    x.notifications = { readIds: [], seenDataHash: 'h1', knownArticles: ['/a/'] };
    expect(buildNotifications(x, c)).toEqual([]);
    x.priceWatch[0]!.baselineFen = p.priceFen + 500;
    x.couponFavs[0]!.code = 'old';
    x.riskWatch[0]!.seenCount = 0;
    const types = buildNotifications(x, { ...c, dataHash: 'h2', articles: [...c.articles, { url: '/b/', title: 'B' }] }).map((n) => n.type).sort();
    expect(types).toEqual(['优惠码资料更新', '关注品牌资料更新', '品牌风险资料更新', '套餐价格更新', '新文章发布'].sort());
  });
});

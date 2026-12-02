import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import raw from '@/data/generated/brands.json';
import type { Dataset } from '@/lib/types';
import { matchPlans, comparePlans, hasThirdPartyBasis, findDuplicateIds, type MatchContext } from '@/lib/match';
import { COMPAT, subStatusByBrand, subPlansByBrand } from '@/data/compat';

const d = raw as unknown as Dataset;
const ctx: MatchContext = { subStatusByBrand, subPlansByBrand };
const source = readFileSync('data/source/brands-source.md', 'utf8');

const EXPECTED: [string, string, string][] = [
  ['lingdong', 'ld888', 'https://varnexa.lingdongaff.com/#/?code=cRtb57aR'],
  ['twilight', 'mm88', 'https://varnexa.twilightaff.com/#/?code=luS59IhK'],
  ['breezenet', 'weifeng90', 'https://edp01.breezenetaff.com/#/?code=F0crqQRA'],
  ['flycat', 'flycat888', 'https://flycat1.flycatvipaff.cc/#/?code=SK6P7LMM'],
  ['dalaoyun', 'dly88', 'https://a01vipaff.dalaoyunaff.com/#/?code=RNCroNb4'],
  ['flyv', 'fly20', 'https://varnexa.flyvaff.com/#/?code=1SNK0si6'],
  ['wavenet', 'lw888', 'https://varnexa.wavenetaff.com/#/?code=83nv1H9D'],
  ['invisible', 'yxr888', 'https://varnexa.invisibleaff.com/#/?code=sFTDwta2'],
  ['tiziyun', 'tzy888', 'https://tizi2.lingdongaff.com/#/?code=NSTRhs22'],
  ['worryfree', 'woyou666', 'https://wep01.worryfreeaff.com/#/?code=DZHPwBkv'],
  ['firefly', 'firefly', 'https://vip02.fireflyaff.com/#/?code=qISCW40b'],
  ['quanqiuyun', 'qq88', 'https://n3oplhjnm.quanqiugttt1.club/#/?code=0S8ZW2TQ'],
  ['v2yun', 'rabbit', 'https://fast.v2yunvipaff.com/#/?code=oRLBciX6'],
  ['u1s1', 'U1S1', 'https://pkdj7.vipaff.cc/#/?code=BTu09GMB'],
  ['sogo', 'SOGO10000', 'https://jbvfh.sogotztz2.sbs/#/?code=N5RI4FQU'],
  ['kuajie', 'kuajie', 'https://vip02.kuajieaff.com/#/?code=JwJ3erLP'],
  ['flashleap', 'shanyue', 'https://vip02.flashleapaff.com/#/?code=3davlewm'],
  ['civet', 'lingmao', 'https://vip02.civetaff.com/#/?code=hYsychWj'],
  ['lightspeed', 'AMM', 'https://mdlky.gsyaff.com/#/?code=F7n0RNQb'],
  ['stardream', 'nmw888', 'https://vip05.xdmaffvip.com/#/?code=8OfXD5OF'],
];

describe('品牌数据', () => {
  it('20 个唯一品牌 ID，顺序 1–20，前 12 固定且灵动云第一', () => {
    expect(d.brands).toHaveLength(20);
    expect(findDuplicateIds(d.brands.map((b) => b.id))).toEqual([]);
    expect(d.brands.map((b) => b.editorOrder)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(d.brands.map((b) => b.id)).toEqual(EXPECTED.map((e) => e[0]));
    expect(d.brands.filter((b) => b.editorFixed).map((b) => b.editorOrder)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(d.brands[0]!.id).toBe('lingdong');
  });
  it('20 条推广链接与优惠码逐字一致（含大小写），且均出现在源文件中', () => {
    for (const [id, code, url] of EXPECTED) {
      const b = d.brands.find((x) => x.id === id)!;
      expect(b.affiliateUrl, id).toBe(url);
      expect(b.coupon.code, id).toBe(code);
      expect(source.includes(url), `${id} url in source`).toBe(true);
      expect(source.includes('`' + code + '`'), `${id} code in source`).toBe(true);
    }
    expect(new Set(d.brands.map((b) => b.affiliateUrl)).size).toBe(20);
  });
  it('19 家 8 折、星岛梦折扣未知；适用范围全部未确认', () => {
    expect(d.brands.filter((b) => b.coupon.discountRate === 0.8)).toHaveLength(19);
    expect(d.brands.find((b) => b.id === 'stardream')!.coupon.discountRate).toBeNull();
    expect(d.brands.every((b) => b.coupon.applicability === 'unconfirmed')).toBe(true);
  });
  it('梯子云链接标记为目的品牌待核实', () => {
    expect(d.brands.find((b) => b.id === 'tiziyun')!.affiliateStatus).toBe('destination-unverified');
    expect(d.brands.filter((b) => b.affiliateStatus === 'destination-unverified')).toHaveLength(1);
  });
  it('套餐 ID 无重复；价格为正整数分；一次性包是总量', () => {
    expect(findDuplicateIds(d.plans.map((p) => p.id))).toEqual([]);
    for (const p of d.plans) {
      expect(Number.isInteger(p.priceFen) && p.priceFen > 0, p.id).toBe(true);
      if (p.billing === 'one-time') {
        expect(p.cycleMonths, p.id).toBeNull();
        expect(p.trafficScope, p.id).toBe('total');
      }
    }
  });
  it('抽查源表数值', () => {
    const find = (id: string) => d.plans.find((p) => p.id === id)!;
    expect(find('lingdong-05-12m')).toMatchObject({ name: '穿云', priceFen: 9900, trafficGB: 70 });
    expect(find('lingdong-04-1m')).toMatchObject({ name: '凌霄', priceFen: 18000, trafficGB: 1500, trafficUnit: 'TB' });
    expect(find('dalaoyun-03-12m')).toMatchObject({ name: '财云福利版', priceFen: 18899 });
    expect(find('v2yun-03-1m')).toMatchObject({ priceFen: 1490, limited: true });
    expect(find('flycat-07-1m')).toMatchObject({ priceStatus: 'starting-from', priceFen: 55000 });
    expect(find('tiziyun-09-1m')).toMatchObject({ trafficGB: null, trafficScope: 'negotiated', priceStatus: 'starting-from' });
    expect(find('worryfree-08-once')).toMatchObject({ limited: false, trafficScope: 'total', trafficGB: 300 });
  });
  it('未知与 0 区分：未知流量为 null 而非 0', () => {
    expect(d.plans.some((p) => p.trafficGB === 0)).toBe(false);
    expect(d.plans.filter((p) => p.trafficGB === null).length).toBeGreaterThan(0);
  });
  it('证据均为第三方记录且带来源', () => {
    expect(d.evidence.length).toBeGreaterThan(0);
    for (const e of d.evidence) {
      expect(e.type).toBe('third-party-report');
      expect(e.sourceUrl, e.id).toMatch(/^https:\/\//);
    }
  });
});

describe('匹配与比较', () => {
  it('一次性包不会出现在月付筛选中', () => {
    const r = matchPlans(d.plans, { budgetFen: null, cycle: 'monthly', minGB: null, subscription: 'any' }, ctx);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.cycleMonths === 1 && p.billing === 'recurring')).toBe(true);
  });
  it('起价与流量未知的套餐不通过筛选', () => {
    const r = matchPlans(d.plans, { budgetFen: null, cycle: 'any', minGB: 1, subscription: 'any' }, ctx);
    expect(r.some((p) => p.priceStatus === 'starting-from')).toBe(false);
    expect(r.some((p) => p.trafficGB === null)).toBe(false);
  });
  it('预算与流量条件：≤¥100 年付且 ≥50GB', () => {
    const r = matchPlans(d.plans, { budgetFen: 10000, cycle: 'annual', minGB: 50, subscription: 'any' }, ctx);
    const ids = r.map((p) => p.id);
    expect(ids).toContain('flycat-01-12m');
    expect(ids).not.toContain('worryfree-01-12m'); // 40GB
    expect(r.every((p) => p.priceFen <= 10000 && p.trafficGB! >= 50)).toBe(true);
    expect([...r].sort((a, b) => a.priceFen - b.priceFen).map((p) => p.priceFen)).toEqual(r.map((p) => p.priceFen));
  });
  it('未知兼容不视为支持', () => {
    const r = matchPlans(d.plans, { budgetFen: null, cycle: 'any', minGB: null, subscription: 'third-party' }, ctx);
    const brandsIn = new Set(r.map((p) => p.brandId));
    for (const c of COMPAT.filter((x) => ['unconfirmed', 'conflict', 'historically-paused'].includes(x.status))) expect(brandsIn.has(c.brandId), c.brandId).toBe(false);
    // 灵动云仅破晓、凌霄
    expect(new Set(r.filter((p) => p.brandId === 'lingdong').map((p) => p.name))).toEqual(new Set(['破晓', '凌霄']));
    expect(hasThirdPartyBasis(d.plans.find((p) => p.id === 'lingdong-01-1m')!, ctx)).toBe(false);
  });
  it('无匹配返回空数组', () => {
    expect(matchPlans(d.plans, { budgetFen: 100, cycle: 'annual', minGB: 5000, subscription: 'any' }, ctx)).toEqual([]);
  });
  it('比较：数量与重复 ID 校验', () => {
    expect(comparePlans(d.plans, ['lingdong-01-1m']).ok).toBe(false);
    expect(comparePlans(d.plans, ['lingdong-01-1m', 'lingdong-01-1m']).ok).toBe(false);
    expect(comparePlans(d.plans, ['a', 'b']).ok).toBe(false);
    expect(comparePlans(d.plans, ['lingdong-01-1m', 'lingdong-02-1m', 'lingdong-03-1m', 'lingdong-04-1m', 'lingdong-05-12m']).ok).toBe(false);
    const ok = comparePlans(d.plans, ['lingdong-05-12m', 'lingdong-06-once']);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.rows[0]).toMatchObject({ payFen: 9900, perMonthFen: 825 });
      expect(ok.rows[1]!.perMonthFen).toBeNull();
    }
  });
  it('重复 ID 检测', () => {
    expect(findDuplicateIds(['a', 'b', 'a', 'c', 'b'])).toEqual(['a', 'b']);
  });
  it('兼容映射覆盖全部 20 家且无多余', () => {
    expect(COMPAT.map((c) => c.brandId).sort()).toEqual(d.brands.map((b) => b.id).sort());
  });
});

describe('SEO 关键词归属', () => {
  const md = readFileSync('data/source/seo-keywords.md', 'utf8');
  const groups: { url: string; words: string[] }[] = [];
  for (const block of md.split(/\n## /).slice(1)) {
    const url = /URL：`([^`]+)`/.exec(block)?.[1];
    const words = [...block.matchAll(/^- (.+)$/gm)].map((m) => m[1]!.trim());
    if (url) groups.push({ url, words });
  }
  it('60 个原词、22 个主 URL、唯一归属', () => {
    expect(groups).toHaveLength(22);
    expect(new Set(groups.map((g) => g.url)).size).toBe(22);
    const all = groups.flatMap((g) => g.words);
    expect(all).toHaveLength(60);
    expect(new Set(all).size).toBe(60);
  });
  it('22 个主 URL 均有对应页面（首页 + 21 篇正文），正文共 30 篇', () => {
    const files = readdirSync('src/content/articles').filter((f) => f.endsWith('.md'));
    expect(files).toHaveLength(30);
    const urls = new Set(files.map((f) => /^url:\s*"([^"]+)"/m.exec(readFileSync(`src/content/articles/${f}`, 'utf8'))?.[1]));
    expect(urls.size).toBe(30);
    for (const g of groups) if (g.url !== '/') expect(urls.has(g.url), g.url).toBe(true);
  });
});

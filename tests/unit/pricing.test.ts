import { describe, it, expect } from 'vitest';
import { yuanToFen, formatFen, annualPerMonthFen, monthlyEquivalentFen, applyDiscountFen, discountedPlanFen, perGBFen, costBreakdown } from '@/lib/pricing';
import { gbFromMbps, monthlyGB, tbToGB } from '@/lib/traffic';
import type { Coupon, Plan } from '@/lib/types';

const plan = (o: Partial<Plan> = {}): Plan => ({
  id: 'x-01-1m', brandId: 'x', packageIndex: 1, name: '测试档', cycleLabel: '月付', cycleMonths: 1, billing: 'recurring',
  trafficValue: 100, trafficUnit: 'GB', trafficScope: 'monthly', trafficGB: 100, trafficNote: null,
  priceFen: 2000, priceText: '20', currency: 'CNY', priceStatus: 'historical-listed', limited: false, custom: false, restrictions: [], sourceRefs: [], ...o,
});
const coupon = (o: Partial<Coupon> = {}): Coupon => ({ code: 'c', discountRate: 0.8, statusText: null, verificationSource: '', applicability: 'unconfirmed', historicalExclusions: [], note: null, ...o });

describe('价格分计算', () => {
  it('元转分不经过浮点', () => {
    expect(yuanToFen('19.99')).toBe(1999);
    expect(yuanToFen('79.9')).toBe(7990);
    expect(yuanToFen('142.5')).toBe(14250);
    expect(yuanToFen(99)).toBe(9900);
    expect(yuanToFen('0.1')! + yuanToFen('0.2')!).toBe(30);
  });
  it('拒绝无效输入', () => {
    for (const bad of ['', 'abc', '-5', '1.234', '1e3', '¥20', ' ', '12.'])
      expect(yuanToFen(bad), bad).toBeNull();
  });
  it('格式化', () => {
    expect(formatFen(9900)).toBe('¥99');
    expect(formatFen(825, { fixed: true })).toBe('¥8.25');
    expect(formatFen(7990)).toBe('¥79.90');
    expect(formatFen(700, { fixed: true })).toBe('¥7.00');
  });
});

describe('年付折月', () => {
  it('年付总价 ÷ 12，四舍五入到分', () => {
    expect(annualPerMonthFen(9900)).toBe(825);
    expect(annualPerMonthFen(10900)).toBe(908);
    expect(annualPerMonthFen(7900)).toBe(658);
    expect(annualPerMonthFen(7990)).toBe(666);
    expect(annualPerMonthFen(8900)).toBe(742);
  });
  it('一次性包没有月均', () => {
    expect(monthlyEquivalentFen(19900, null)).toBeNull();
    expect(monthlyEquivalentFen(5700, 3)).toBe(1900);
    expect(monthlyEquivalentFen(100, 0)).toBeNull();
  });
});

describe('优惠券', () => {
  it('折扣计算', () => {
    expect(applyDiscountFen(9900, 0.8)).toBe(7920);
    expect(applyDiscountFen(1999, 0.8)).toBe(1599);
  });
  it('折扣比例未知或非法 → null', () => {
    expect(applyDiscountFen(9900, null)).toBeNull();
    expect(applyDiscountFen(9900, 0)).toBeNull();
    expect(applyDiscountFen(9900, 1.2)).toBeNull();
    expect(applyDiscountFen(9900, NaN)).toBeNull();
  });
  it('适用范围未知 → 不给折后价（不按 8 折推算）', () => {
    expect(discountedPlanFen(plan(), coupon())).toBeNull();
  });
  it('折扣比例未知（星岛梦）→ null', () => {
    expect(discountedPlanFen(plan(), coupon({ discountRate: null, applicability: 'confirmed' }))).toBeNull();
  });
  it('仅在适用已确认时计算；历史排除档与起价不计算', () => {
    const c = coupon({ applicability: 'confirmed', historicalExclusions: ['穿云'] });
    expect(discountedPlanFen(plan(), c)).toBe(1600);
    expect(discountedPlanFen(plan({ name: '穿云' }), c)).toBeNull();
    expect(discountedPlanFen(plan({ priceStatus: 'starting-from' }), c)).toBeNull();
  });
});

describe('年付/优惠计算器', () => {
  it('未确认时不套用折扣', () => {
    expect(costBreakdown({ priceYuan: '99', cycleMonths: 12, discountRate: 0.8, discountConfirmed: false })).toEqual({ ok: true, listFen: 9900, payFen: 9900, perMonthFen: 825, discountApplied: false });
  });
  it('确认后套用', () => {
    expect(costBreakdown({ priceYuan: '99', cycleMonths: 12, discountRate: 0.8, discountConfirmed: true })).toEqual({ ok: true, listFen: 9900, payFen: 7920, perMonthFen: 660, discountApplied: true });
  });
  it('无效输入被拒绝', () => {
    expect(costBreakdown({ priceYuan: '', cycleMonths: 12, discountRate: 0.8, discountConfirmed: false }).ok).toBe(false);
    expect(costBreakdown({ priceYuan: '0', cycleMonths: 12, discountRate: 0.8, discountConfirmed: false }).ok).toBe(false);
    expect(costBreakdown({ priceYuan: '-1', cycleMonths: 12, discountRate: 0.8, discountConfirmed: false }).ok).toBe(false);
    expect(costBreakdown({ priceYuan: '99', cycleMonths: 0, discountRate: 0.8, discountConfirmed: false }).ok).toBe(false);
    expect(costBreakdown({ priceYuan: '99', cycleMonths: 12, discountRate: null, discountConfirmed: true }).ok).toBe(false);
    expect(costBreakdown({ priceYuan: '99', cycleMonths: 12, discountRate: 8, discountConfirmed: true }).ok).toBe(false);
  });
});

describe('流量单位', () => {
  it('GB = Mbps × 秒 ÷ 8000', () => {
    expect(gbFromMbps(8, 1000)).toBe(1);
    expect(gbFromMbps(5, 3600)).toBeCloseTo(2.25, 10);
    expect(monthlyGB(5, 2, 30)).toBeCloseTo(135, 10);
  });
  it('十进制 TB', () => {
    expect(tbToGB(1.5)).toBe(1500);
  });
  it('无效输入 → null', () => {
    expect(gbFromMbps(0, 10)).toBeNull();
    expect(gbFromMbps(-1, 10)).toBeNull();
    expect(gbFromMbps(NaN, 10)).toBeNull();
    expect(monthlyGB(5, 25, 30)).toBeNull();
    expect(monthlyGB(5, 2, 0)).toBeNull();
  });
  it('每 GB 标价：一次性包按总量，周期包按周期名义总额度，未知为 null', () => {
    expect(perGBFen(plan({ cycleMonths: null, billing: 'one-time', trafficScope: 'total', trafficGB: 150, priceFen: 19900 }))).toBeCloseTo(132.67, 2);
    expect(perGBFen(plan({ cycleMonths: 12, trafficGB: 70, priceFen: 9900 }))).toBeCloseTo(11.79, 2);
    expect(perGBFen(plan({ trafficGB: null }))).toBeNull();
  });
});

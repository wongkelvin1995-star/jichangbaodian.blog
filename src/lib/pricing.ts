// 价格计算：全部以「分」为整数单位，避免浮点误差。纯函数，供页面、工具脚本与单元测试共用。
import type { Coupon, Plan } from './types';

/** 元（字符串或数字）→ 分。无效、负数、超过两位小数返回 null。 */
export function yuanToFen(input: string | number): number | null {
  const s = String(input).trim();
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0') || 0);
}

/** 分 → "¥8.25" 形式；整数元不带小数。 */
export function formatFen(fen: number, opts: { symbol?: boolean; fixed?: boolean } = {}): string {
  const { symbol = true, fixed = false } = opts;
  const yuan = Math.trunc(fen / 100);
  const rest = Math.abs(fen % 100);
  const body = rest === 0 && !fixed ? String(yuan) : `${yuan}.${String(rest).padStart(2, '0')}`;
  return symbol ? `¥${body}` : body;
}

/** 周期总价折算到每月（四舍五入到分）。一次性包（cycleMonths=null）没有月均，返回 null。 */
export function monthlyEquivalentFen(totalFen: number, cycleMonths: number | null): number | null {
  if (cycleMonths === null || !Number.isInteger(cycleMonths) || cycleMonths <= 0) return null;
  return Math.round(totalFen / cycleMonths);
}

/** 年付折月 = 年付总价 ÷ 12。 */
export function annualPerMonthFen(annualFen: number): number {
  return Math.round(annualFen / 12);
}

/** 标价 × 折扣率（0 < rate ≤ 1），四舍五入到分。无效折扣返回 null。 */
export function applyDiscountFen(fen: number, rate: number | null): number | null {
  if (rate === null || !Number.isFinite(rate) || rate <= 0 || rate > 1) return null;
  return Math.round(fen * rate);
}

/**
 * 某套餐使用优惠码后的价格。
 * 只有「折扣比例已知」且「该套餐适用已确认」时才返回数值；否则返回 null（未知），绝不按 8 折推算。
 */
export function discountedPlanFen(plan: Plan, coupon: Coupon): number | null {
  if (coupon.discountRate === null) return null;
  if (coupon.applicability !== 'confirmed') return null;
  if (coupon.historicalExclusions.includes(plan.name)) return null;
  if (plan.priceStatus !== 'historical-listed') return null;
  return applyDiscountFen(plan.priceFen, coupon.discountRate);
}

/** 每 GB 标价（分/GB，保留两位小数的数值）。流量未知返回 null。一次性包按总量，周期包按整个周期的名义总额度。 */
export function perGBFen(plan: Plan): number | null {
  if (plan.trafficGB === null || plan.trafficGB <= 0) return null;
  const totalGB = plan.trafficScope === 'monthly' && plan.cycleMonths ? plan.trafficGB * plan.cycleMonths : plan.trafficGB;
  return Math.round((plan.priceFen / totalGB) * 100) / 100;
}

/** 可参与「最低价」筛选的价格：仅历史标价（非起价）。 */
export function isRankablePrice(plan: Plan): boolean {
  return plan.priceStatus === 'historical-listed';
}

/** 年付/优惠计算工具的核心：返回各项金额（分）。 */
export function costBreakdown(input: { priceYuan: string; cycleMonths: number; discountRate: number | null; discountConfirmed: boolean }):
  | { ok: true; listFen: number; payFen: number; perMonthFen: number; discountApplied: boolean }
  | { ok: false; error: string } {
  const listFen = yuanToFen(input.priceYuan);
  if (listFen === null || listFen === 0) return { ok: false, error: '请输入大于 0 的金额，最多两位小数，例如 99 或 79.9。' };
  if (!Number.isInteger(input.cycleMonths) || input.cycleMonths < 1 || input.cycleMonths > 36) return { ok: false, error: '周期须为 1–36 个月的整数。' };
  let payFen = listFen;
  let discountApplied = false;
  if (input.discountConfirmed) {
    const d = applyDiscountFen(listFen, input.discountRate);
    if (d === null) return { ok: false, error: '折扣须在 0.01–1 之间，例如 8 折填 0.8。' };
    payFen = d;
    discountApplied = true;
  }
  return { ok: true, listFen, payFen, perMonthFen: Math.round(payFen / input.cycleMonths), discountApplied };
}

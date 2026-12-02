// 智慧选购助手 / 套餐比较 / 兼容筛选的纯逻辑。未知一律不视为满足条件。
import type { Plan } from './types';
import { monthlyEquivalentFen, perGBFen } from './pricing';

export type CycleChoice = 'monthly' | 'annual' | 'one-time' | 'any';
export type SubNeed = 'any' | 'third-party';

export interface MatchCriteria {
  /** 单次付款预算上限（分）；null = 不限 */
  budgetFen: number | null;
  cycle: CycleChoice;
  /** 最低流量需求（GB）：周期包按月额度，一次性包按总量；null = 不限 */
  minGB: number | null;
  subscription: SubNeed;
}

/** 品牌级第三方订阅证据状态（见 src/data/compat.ts） */
export type SubStatus = 'by-request-some-plans' | 'public-tutorial' | 'public-record' | 'conflict' | 'historically-paused' | 'unconfirmed';

export interface MatchContext {
  subStatusByBrand: Record<string, SubStatus>;
  /** 可申请第三方订阅的套餐名（品牌 → 套餐名列表）；仅对 by-request-some-plans 有意义 */
  subPlansByBrand: Record<string, string[]>;
}

function cycleOk(plan: Plan, cycle: CycleChoice): boolean {
  if (cycle === 'any') return true;
  if (cycle === 'monthly') return plan.cycleMonths === 1;
  if (cycle === 'annual') return plan.cycleMonths === 12;
  return plan.cycleMonths === null;
}

/**
 * 有第三方订阅「公开依据」的套餐才通过 third-party 筛选：
 * - by-request-some-plans：仅列明的套餐；
 * - public-tutorial / public-record：有公开记载（仍需自行确认）；
 * - conflict / historically-paused / unconfirmed：视为未知 → 不通过。
 */
export function hasThirdPartyBasis(plan: Plan, ctx: MatchContext): boolean {
  const s = ctx.subStatusByBrand[plan.brandId] ?? 'unconfirmed';
  if (s === 'by-request-some-plans') return (ctx.subPlansByBrand[plan.brandId] ?? []).includes(plan.name);
  return s === 'public-tutorial' || s === 'public-record';
}

export function matchPlans(plans: Plan[], c: MatchCriteria, ctx: MatchContext): Plan[] {
  return plans
    .filter((p) => p.priceStatus === 'historical-listed') // 起价不参与筛选
    .filter((p) => cycleOk(p, c.cycle))
    .filter((p) => c.budgetFen === null || p.priceFen <= c.budgetFen)
    .filter((p) => c.minGB === null || (p.trafficGB !== null && p.trafficGB >= c.minGB)) // 流量未知 ≠ 满足
    .filter((p) => c.subscription === 'any' || hasThirdPartyBasis(p, ctx))
    .sort((a, b) => a.priceFen - b.priceFen || (b.trafficGB ?? 0) - (a.trafficGB ?? 0) || a.id.localeCompare(b.id));
}

export interface CompareRow {
  id: string;
  name: string;
  brandId: string;
  cycleLabel: string;
  payFen: number;
  perMonthFen: number | null;
  trafficText: string;
  perGBFen: number | null;
  priceStatus: Plan['priceStatus'];
}

export function trafficText(p: Plan): string {
  if (p.trafficValue === null) return p.trafficNote ?? '未确认';
  const base = `${p.trafficValue}${p.trafficUnit}${p.trafficScope === 'monthly' ? '/月' : p.trafficScope === 'total' ? ' 总量' : ''}`;
  return p.trafficNote ? `${base}（${p.trafficNote}）` : base;
}

/** 比较 2–4 个套餐；数量不合法或含重复 ID 时返回错误。 */
export function comparePlans(plans: Plan[], ids: string[]): { ok: true; rows: CompareRow[] } | { ok: false; error: string } {
  if (new Set(ids).size !== ids.length) return { ok: false, error: '同一个套餐被重复选择。' };
  if (ids.length < 2 || ids.length > 4) return { ok: false, error: '请选择 2–4 个套餐进行比较。' };
  const rows: CompareRow[] = [];
  for (const id of ids) {
    const p = plans.find((x) => x.id === id);
    if (!p) return { ok: false, error: `未找到套餐：${id}` };
    rows.push({
      id: p.id,
      name: p.name,
      brandId: p.brandId,
      cycleLabel: p.cycleLabel,
      payFen: p.priceFen,
      perMonthFen: monthlyEquivalentFen(p.priceFen, p.cycleMonths),
      trafficText: trafficText(p),
      perGBFen: perGBFen(p),
      priceStatus: p.priceStatus,
    });
  }
  return { ok: true, rows };
}

export function findDuplicateIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) (seen.has(id) ? dup : seen).add(id);
  return [...dup];
}

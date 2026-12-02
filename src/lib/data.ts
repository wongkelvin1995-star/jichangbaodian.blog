import raw from '@/data/generated/brands.json';
import type { Brand, Dataset, Evidence, Plan } from './types';
import { isRankablePrice } from './pricing';

export const dataset = raw as unknown as Dataset;
export const brands: Brand[] = dataset.brands;
export const plans: Plan[] = dataset.plans;
export const evidence: Evidence[] = dataset.evidence;
export const SOURCE_DATE = dataset.meta.sourceVerifiedDate ?? '2026-12-01';

export const brandById = (id: string): Brand => {
  const b = brands.find((x) => x.id === id);
  if (!b) throw new Error(`未知品牌 ID：${id}`);
  return b;
};
export const plansOf = (brandId: string): Plan[] => plans.filter((p) => p.brandId === brandId);
export const evidenceOf = (brandId: string): Evidence[] => evidence.filter((e) => e.brandId === brandId);

/** 某品牌某周期的最低历史标价套餐（不含起价）。无则 null。 */
export function lowestPlan(brandId: string, cycleMonths: number | null): Plan | null {
  const list = plansOf(brandId).filter((p) => p.cycleMonths === cycleMonths && isRankablePrice(p));
  if (!list.length) return null;
  return list.reduce((a, b) => (b.priceFen < a.priceFen ? b : a));
}

/** 同一套餐（品牌+packageIndex）的各周期价格归并成一行。 */
export interface PackageRow {
  brandId: string;
  name: string;
  first: Plan;
  byCycle: Map<number | null, Plan>;
}
export function packagesOf(brandId: string): PackageRow[] {
  const rows = new Map<number, PackageRow>();
  for (const p of plansOf(brandId)) {
    let r = rows.get(p.packageIndex);
    if (!r) {
      r = { brandId, name: p.name, first: p, byCycle: new Map() };
      rows.set(p.packageIndex, r);
    }
    r.byCycle.set(p.cycleMonths, p);
  }
  return [...rows.values()];
}

export const CYCLE_COLUMNS: { months: number | null; label: string }[] = [
  { months: 1, label: '月付' },
  { months: 3, label: '季付' },
  { months: 6, label: '半年' },
  { months: 12, label: '年付' },
  { months: 24, label: '两年' },
  { months: 36, label: '三年' },
  { months: null, label: '一次性' },
];

/** 把源资料文本中的 Markdown 链接、裸 URL、`code` 转成安全 HTML。 */
export function richText(text: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const link = (label: string, url: string) => `<a href="${esc(url)}" rel="nofollow noopener external" target="_blank">${esc(label)}</a>`;
  let out = '';
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s）)；，。]+)|`([^`]+)`/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    out += esc(text.slice(last, m.index));
    if (m[1] && m[2]) out += link(m[1], m[2]);
    else if (m[3]) out += link(new URL(m[3]).hostname, m[3]);
    else if (m[4]) out += `<code>${esc(m[4])}</code>`;
    last = (m.index ?? 0) + m[0].length;
  }
  return out + esc(text.slice(last));
}

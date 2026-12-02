// 个人宝典中心：导入校验与全部计算逻辑（纯函数，可单元测试）。数据模型与读取见 userCore.ts。
// 存储在浏览器 localStorage；不保存订阅链接、账号密码或令牌。
import type { Plan } from './types';
import { hasThirdPartyBasis, type MatchContext } from './match';
import { perGBFen } from './pricing';
import { APP_ID, STORE_VERSION, ARRAY_KEYS, OBJECT_KEYS, isObj, normalize, type UserData, type Budget, type Needs } from './userCore';

export * from './userCore';

/** 订阅链接、令牌、密码一类内容不允许写入备注。 */
export function containsSecretLike(text: string): boolean {
  return /https?:\/\/|:\/\/|token\s*=|password|passwd|密码[:：]|订阅链接[:：]/i.test(text);
}

/** 导入校验：结构、应用标识、版本、关键字段类型，以及是否夹带敏感内容。 */
export function validateImport(text: string): { ok: true; data: UserData } | { ok: false; error: string } {
  let j: unknown;
  try {
    j = JSON.parse(text);
  } catch {
    return { ok: false, error: '文件不是有效的 JSON。' };
  }
  if (!isObj(j)) return { ok: false, error: '文件结构不正确：顶层应为对象。' };
  if (j.app !== APP_ID) return { ok: false, error: '这不是机场宝典个人中心导出的备份文件。' };
  if (typeof j.version !== 'number' || !Number.isInteger(j.version) || j.version < 1) return { ok: false, error: '备份文件缺少有效的版本号。' };
  if (j.version > STORE_VERSION) return { ok: false, error: `备份来自更新的版本（v${j.version}），当前仅支持到 v${STORE_VERSION}。` };
  for (const k of ARRAY_KEYS) if (k in j && !Array.isArray(j[k])) return { ok: false, error: `字段 ${k} 应为数组。` };
  for (const k of OBJECT_KEYS) if (k in j && !isObj(j[k])) return { ok: false, error: `字段 ${k} 应为对象。` };
  const data = normalize(j);
  for (const s of data.subscriptions) {
    if (!isObj(s) || typeof s.id !== 'string' || typeof s.planName !== 'string' || !Number.isInteger(s.priceFen) || s.priceFen < 0 || !Number.isInteger(s.cycleMonths)) return { ok: false, error: '套餐记录中存在格式不正确的条目。' };
    if (containsSecretLike(`${s.note ?? ''} ${s.planName} ${s.brandName ?? ''}`)) return { ok: false, error: '备份的套餐记录中含有链接或密码类内容，已拒绝导入。' };
  }
  for (const f of data.favorites) if (!isObj(f) || typeof f.brandId !== 'string') return { ok: false, error: '收藏记录中存在格式不正确的条目。' };
  for (const f of data.favorites) if (containsSecretLike(String(f.note ?? ''))) return { ok: false, error: '备份的收藏备注中含有链接或密码类内容，已拒绝导入。' };
  return { ok: true, data };
}

export function exportJSON(data: UserData): string {
  return JSON.stringify({ ...data, app: APP_ID, version: STORE_VERSION, exportedAt: new Date().toISOString() }, null, 2);
}

// ---------- 日期 ----------
export const isDate = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
export function daysLeft(expiresAt: string, today: string): number | null {
  if (!isDate(expiresAt) || !isDate(today)) return null;
  return Math.round((Date.parse(`${expiresAt}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}
export type SubState = 'active' | 'due30' | 'due7' | 'expired' | 'unknown';
export function subState(days: number | null): SubState {
  if (days === null) return 'unknown';
  if (days < 0) return 'expired';
  if (days <= 7) return 'due7';
  if (days <= 30) return 'due30';
  return 'active';
}
export const SUB_STATE_LABEL: Record<SubState, string> = { active: '正常使用', due30: '30 天内到期', due7: '7 天内到期', expired: '已到期', unknown: '未填到期日' };

// ---------- 预算 ----------
export interface BudgetSummary {
  monthlyEqFen: number; annualFen: number; mainFen: number; backupFen: number; oneTimeFen: number; activeCount: number;
  remainMonthlyFen: number | null; remainAnnualFen: number | null; backupRemainFen: number | null;
}
/** 当前支出：仅统计未归档、未到期的周期套餐；一次性包单列，不折算成月付。 */
export function budgetSummary(data: UserData, today: string): BudgetSummary {
  let main = 0;
  let backup = 0;
  let oneTime = 0;
  let n = 0;
  for (const s of data.subscriptions) {
    if (s.archived) continue;
    const d = daysLeft(s.expiresAt, today);
    if (d !== null && d < 0) continue;
    n++;
    if (s.cycleMonths <= 0) {
      oneTime += s.priceFen;
      continue;
    }
    const m = Math.round(s.priceFen / s.cycleMonths);
    if (s.role === 'backup') backup += m;
    else main += m;
  }
  const monthly = main + backup;
  const b = data.budget;
  return {
    monthlyEqFen: monthly, annualFen: monthly * 12, mainFen: main, backupFen: backup, oneTimeFen: oneTime, activeCount: n,
    remainMonthlyFen: b.monthlyFen === null ? null : b.monthlyFen - monthly,
    remainAnnualFen: b.annualFen === null ? null : b.annualFen - monthly * 12,
    backupRemainFen: b.backupFen === null ? null : b.backupFen - backup,
  };
}

/** 符合预算的参考套餐：月付按月预算比较单月标价；年付按年度预算比较一次付清总额。两种口径不混用。 */
export function budgetReferencePlans(plans: Plan[], b: Budget): { monthly: Plan[]; annual: Plan[] } {
  const ok = (p: Plan) => p.priceStatus === 'historical-listed' && !p.custom && (b.monthlyGB === null || (p.trafficGB !== null && p.trafficScope === 'monthly' && p.trafficGB >= b.monthlyGB));
  const sort = (a: Plan, c: Plan) => a.priceFen - c.priceFen;
  const monthly = b.cyclePref === 'annual' || b.monthlyFen === null ? [] : plans.filter((p) => p.cycleMonths === 1 && ok(p) && p.priceFen <= b.monthlyFen!).sort(sort);
  const annual = b.cyclePref === 'monthly' || b.annualFen === null ? [] : plans.filter((p) => p.cycleMonths === 12 && ok(p) && p.priceFen <= b.annualFen!).sort(sort);
  return { monthly: monthly.slice(0, 12), annual: annual.slice(0, 12) };
}

/** 同一套餐不同付款周期的差额：12 个月按月付 与 一次年付 的差。仅当两种周期都有标价时返回。 */
export function cycleDifferences(plans: Plan[]): { brandId: string; name: string; monthlyFen: number; twelveMonthsFen: number; annualFen: number; diffFen: number }[] {
  const out = [];
  for (const m of plans.filter((p) => p.cycleMonths === 1 && p.priceStatus === 'historical-listed')) {
    const a = plans.find((p) => p.brandId === m.brandId && p.packageIndex === m.packageIndex && p.cycleMonths === 12 && p.priceStatus === 'historical-listed');
    if (a) out.push({ brandId: m.brandId, name: m.name, monthlyFen: m.priceFen, twelveMonthsFen: m.priceFen * 12, annualFen: a.priceFen, diffFen: m.priceFen * 12 - a.priceFen });
  }
  return out;
}

// ---------- 需求匹配 ----------
export interface BrandFacts { id: string; name: string; lineText: string; regionText: string }
export const REGION_TOKENS: Record<string, string[]> = { 香港: ['港'], 台湾: ['台'], 日本: ['日'], 新加坡: ['新'], 美国: ['美'], 韩国: ['韩'], 马来西亚: ['马'], 英国: ['英'], 德国: ['德'] };
export const LINE_TOKENS = ['IPLC', 'IEPL', 'BGP'];
export const hasLine = (b: BrandFacts, line: string) => line === 'any' || b.lineText.toUpperCase().includes(line);
export const hasRegion = (b: BrandFacts, region: string) => region === 'any' || (REGION_TOKENS[region] ?? [region]).some((t) => b.regionText.includes(t));

export interface NeedMatch { plan: Plan; brand: BrandFacts; reasons: string[]; gaps: string[] }
const yuan = (fen: number) => `¥${fen % 100 === 0 ? fen / 100 : (fen / 100).toFixed(2)}`;

/**
 * 规则匹配：预算、流量、周期、订阅方式、线路说法、地区说法均为硬条件；
 * 用途与主备角色影响候选范围和排序。未知信息不视为满足，并写入“资料缺口”。
 */
export function matchNeeds(needs: Needs, plans: Plan[], brands: BrandFacts[], ctx: MatchContext): NeedMatch[] {
  const thirdParty = needs.client !== 'official';
  const out: NeedMatch[] = [];
  for (const p of plans) {
    if (p.priceStatus !== 'historical-listed' || p.custom) continue;
    const brand = brands.find((b) => b.id === p.brandId);
    if (!brand) continue;
    const once = p.cycleMonths === null;
    if (once && needs.role !== 'backup') continue; // 一次性包只作为备用候选
    if (!once) {
      if (needs.cyclePref === 'monthly' && p.cycleMonths !== 1) continue;
      if (needs.cyclePref === 'annual' && p.cycleMonths !== 12) continue;
      if (needs.cyclePref === 'any' && p.cycleMonths !== 1 && p.cycleMonths !== 12) continue;
    }
    const reasons: string[] = [];
    const gaps: string[] = [];
    if (needs.budgetFen !== null) {
      if (once) {
        if (p.priceFen > needs.budgetFen * 12) continue;
        reasons.push(`一次性支付 ${yuan(p.priceFen)}，不超过 12 个月预算合计 ${yuan(needs.budgetFen * 12)}`);
      } else if (p.cycleMonths === 12) {
        if (p.priceFen > needs.budgetFen * 12) continue;
        reasons.push(`年付一次付清 ${yuan(p.priceFen)}，不超过 12 个月预算合计 ${yuan(needs.budgetFen * 12)}（折合 ${yuan(Math.round(p.priceFen / 12))}/月，非按月扣款）`);
      } else {
        if (p.priceFen > needs.budgetFen) continue;
        reasons.push(`月付标价 ${yuan(p.priceFen)}，不超过每月预算 ${yuan(needs.budgetFen)}`);
      }
    }
    if (needs.gb !== null) {
      if (p.trafficGB === null) continue;
      if (once) {
        reasons.push(`总量 ${p.trafficGB}GB（一次性流量包，不是每月额度）`);
      } else {
        if (p.trafficGB < needs.gb) continue;
        reasons.push(`每月额度 ${p.trafficGB}GB，不低于需求 ${needs.gb}GB`);
      }
    }
    if (thirdParty) {
      if (!hasThirdPartyBasis(p, ctx)) continue;
      const s = ctx.subStatusByBrand[p.brandId];
      reasons.push(s === 'by-request-some-plans' ? '该套餐在资料中列为可向客服申请第三方订阅' : '公开资料提及第三方客户端订阅');
      gaps.push('第三方订阅的实际开放状态需向客服确认');
    }
    if (needs.line !== 'any') {
      if (!hasLine(brand, needs.line)) continue;
      reasons.push(`线路说法包含 ${needs.line}`);
      gaps.push('线路为品牌说明或第三方记录，未经独立验证');
    }
    if (needs.region !== 'any') {
      if (!hasRegion(brand, needs.region)) continue;
      reasons.push(`地区说法包含${needs.region}`);
      gaps.push('节点地区为历史或宣传覆盖，不是实时在线清单');
    }
    if (needs.uses.includes('game')) gaps.push('延迟表现没有可比的实测数据，无法按游戏需求筛选');
    if (needs.uses.includes('video')) gaps.push('流媒体可用性资料未收录，不作承诺');
    if (p.limited) gaps.push('限时/活动档，在售与续费价未确认');
    if (needs.devices.includes('ios')) gaps.push('iOS 的安装与订阅方式需按品牌客服指引确认');
    if (reasons.length === 0) reasons.push('未设置筛选条件，按标价列出');
    out.push({ plan: p, brand, reasons, gaps: [...new Set(gaps)] });
  }
  // 影音需求：按每 GB 标价排序；其余按一次应付排序
  const byGB = needs.uses.includes('video');
  out.sort((a, b) => (byGB ? (perGBFen(a.plan) ?? 1e9) - (perGBFen(b.plan) ?? 1e9) : a.plan.priceFen - b.plan.priceFen) || a.plan.id.localeCompare(b.plan.id));
  return out.slice(0, 12);
}

// ---------- 消息 ----------
export interface Notice { id: string; type: string; title: string; body: string; href: string; date: string }
export interface NoticeContext {
  today: string; dataHash: string; dataDate: string;
  plans: Pick<Plan, 'id' | 'priceFen' | 'name' | 'brandId'>[];
  brandNames: Record<string, string>; couponCodes: Record<string, string>; riskCounts: Record<string, number>;
  articles: { url: string; title: string }[];
  changelog: { id: string; date: string; title: string; body: string; href: string }[];
}
/** 只在真实数据变化或真实到期时生成消息；在用户访问页面时即时计算，没有离线推送。 */
export function buildNotifications(data: UserData, c: NoticeContext): Notice[] {
  const out: Notice[] = [];
  for (const s of data.subscriptions) {
    if (s.archived) continue;
    const d = daysLeft(s.expiresAt, c.today);
    const st = subState(d);
    if (st === 'due30' || st === 'due7' || st === 'expired') {
      out.push({
        id: `sub-${s.id}-${st}`, type: '套餐到期提醒', date: c.today, href: '/user/subscriptions/',
        title: `${s.brandName} ${s.planName}：${SUB_STATE_LABEL[st]}`,
        body: st === 'expired' ? `已于 ${s.expiresAt} 到期（${-d!} 天前）。` : `将于 ${s.expiresAt} 到期，还有 ${d} 天。${s.renew ? '已标记计划续费。' : ''}`,
      });
    }
  }
  for (const w of data.priceWatch) {
    const p = c.plans.find((x) => x.id === w.planId);
    if (p && p.priceFen !== w.baselineFen) {
      const diff = p.priceFen - w.baselineFen;
      out.push({ id: `price-${w.planId}-${p.priceFen}`, type: '套餐价格更新', date: c.dataDate, href: '/user/price-watch/', title: `${c.brandNames[p.brandId] ?? p.brandId} ${p.name} 参考价变化`, body: `关注时为 ${yuan(w.baselineFen)}，当前资料库为 ${yuan(p.priceFen)}（${diff > 0 ? '+' : '−'}${yuan(Math.abs(diff))}）。` });
    }
  }
  for (const f of data.couponFavs) {
    const now = c.couponCodes[f.brandId];
    if (now && now !== f.code) out.push({ id: `coupon-${f.brandId}-${now}`, type: '优惠码资料更新', date: c.dataDate, href: '/user/coupons/', title: `${c.brandNames[f.brandId] ?? f.brandId} 优惠码资料有变化`, body: `收藏时为 ${f.code}，当前资料库为 ${now}。` });
  }
  for (const r of data.riskWatch) {
    const now = c.riskCounts[r.brandId] ?? 0;
    if (now !== r.seenCount) out.push({ id: `risk-${r.brandId}-${now}`, type: '品牌风险资料更新', date: c.dataDate, href: '/user/risk-watch/', title: `${c.brandNames[r.brandId] ?? r.brandId} 的风险与资料记录有变化`, body: `关注时收录 ${r.seenCount} 条，当前 ${now} 条。` });
  }
  const seen = data.notifications.seenDataHash;
  if (seen && seen !== c.dataHash && data.favorites.length > 0) {
    out.push({ id: `data-${c.dataHash.slice(0, 12)}`, type: '关注品牌资料更新', date: c.dataDate, href: '/user/favorites/', title: '品牌资料库已更新', body: `你收藏的 ${data.favorites.length} 家品牌所在的资料库已更新（资料核查日 ${c.dataDate}），请以品牌档案的最新内容为准。` });
  }
  const known = data.notifications.knownArticles;
  if (known) for (const a of c.articles) if (!known.includes(a.url)) out.push({ id: `article-${a.url}`, type: '新文章发布', date: c.today, href: a.url, title: `新文章：${a.title}`, body: '发布于你上次访问个人中心之后。' });
  for (const l of c.changelog) out.push({ id: `log-${l.id}`, type: '网站功能更新', date: l.date, href: l.href, title: l.title, body: l.body });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

export const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

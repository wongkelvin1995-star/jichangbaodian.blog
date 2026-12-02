// 个人中心的最小核心：数据模型、默认值与读取。全站公共脚本只依赖这一部分，
// 计算逻辑（预算、匹配、消息等）在 userStore.ts，仅个人中心页面加载。
export const STORE_KEY = 'jcbd-user-v1';
export const STORE_VERSION = 1;
export const APP_ID = 'jichangbaodian-user';

export interface Favorite { brandId: string; category: string; note: string; addedAt: string }
export interface Subscription {
  id: string; brandId: string | null; brandName: string; planName: string; priceFen: number;
  /** 付款周期月数；0 = 一次性流量包 */
  cycleMonths: number; purchasedAt: string; expiresAt: string; monthlyGB: number | null;
  renew: boolean; role: 'main' | 'backup'; note: string; archived: boolean;
}
export interface Budget { monthlyFen: number | null; annualFen: number | null; monthlyGB: number | null; backupFen: number | null; cyclePref: 'any' | 'monthly' | 'annual' }
export interface CompareScheme { id: string; name: string; brandIds: string[] }
export interface CouponFav { brandId: string; code: string }
export interface PriceWatch { planId: string; baselineFen: number; baselineDate: string; addedAt: string }
export interface Needs {
  budgetFen: number | null; gb: number | null; uses: string[]; devices: string[]; client: string;
  line: string; region: string; cyclePref: 'any' | 'monthly' | 'annual'; role: 'main' | 'backup';
}
export interface Checklist { id: string; name: string; brandId: string | null; checked: string[]; custom: { id: string; text: string }[] }
export interface Bookmark { url: string; category: string; addedAt: string }
export interface RiskWatch { brandId: string; topics: string[]; seenCount: number }
export interface HistoryItem { url: string; title: string; type: string; at: string }
export interface UserData {
  app: typeof APP_ID; version: number;
  profile: { nickname: string; avatar: number };
  settings: { devices: string[]; clients: string[]; defaultBudgetFen: number | null; priceSort: 'price' | 'editor'; compact: boolean; historyEnabled: boolean; rememberNeeds: boolean };
  favorites: Favorite[]; subscriptions: Subscription[]; budget: Budget; compares: CompareScheme[];
  couponFavs: CouponFav[]; priceWatch: PriceWatch[]; needs: Needs; checklists: Checklist[];
  bookmarks: Bookmark[]; learning: string[]; riskWatch: RiskWatch[]; history: HistoryItem[];
  notifications: { readIds: string[]; seenDataHash: string | null; knownArticles: string[] | null };
}

export function defaultData(): UserData {
  return {
    app: APP_ID, version: STORE_VERSION,
    profile: { nickname: '', avatar: 0 },
    settings: { devices: [], clients: [], defaultBudgetFen: null, priceSort: 'price', compact: false, historyEnabled: true, rememberNeeds: true },
    favorites: [], subscriptions: [],
    budget: { monthlyFen: null, annualFen: null, monthlyGB: null, backupFen: null, cyclePref: 'any' },
    compares: [], couponFavs: [], priceWatch: [],
    needs: { budgetFen: null, gb: null, uses: [], devices: [], client: 'official', line: 'any', region: 'any', cyclePref: 'any', role: 'main' },
    checklists: [], bookmarks: [], learning: [], riskWatch: [], history: [],
    notifications: { readIds: [], seenDataHash: null, knownArticles: null },
  };
}

export const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const ARRAY_KEYS = ['favorites', 'subscriptions', 'compares', 'couponFavs', 'priceWatch', 'checklists', 'bookmarks', 'learning', 'riskWatch', 'history'] as const;
export const OBJECT_KEYS = ['profile', 'settings', 'budget', 'needs', 'notifications'] as const;

/** 把任意已解析对象合并到默认结构上（缺字段补默认值，类型不符的字段丢弃）。 */
export function normalize(input: Record<string, unknown>): UserData {
  const base = defaultData();
  const out = base as unknown as Record<string, unknown>;
  for (const k of ARRAY_KEYS) if (Array.isArray(input[k])) out[k] = input[k];
  for (const k of OBJECT_KEYS) if (isObj(input[k])) out[k] = { ...(out[k] as object), ...(input[k] as object) };
  base.version = STORE_VERSION;
  return base;
}

/** 读取 localStorage 原文；损坏或版本过新时回到默认数据，不抛错。 */
export function parseStored(raw: string | null): UserData {
  if (!raw) return defaultData();
  try {
    const j: unknown = JSON.parse(raw);
    if (!isObj(j) || j.app !== APP_ID || typeof j.version !== 'number' || j.version > STORE_VERSION) return defaultData();
    return normalize(j);
  } catch {
    return defaultData();
  }
}

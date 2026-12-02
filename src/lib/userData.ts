// 个人中心的构建期数据包：全部取自现有品牌资料库与文章集合，不另建价格或优惠码数据库。
import { getCollection } from 'astro:content';
import { brands, plans, evidence, dataset, lowestPlan } from './data';
import { COMPAT, SUB_STATUS_LABEL, subStatusByBrand, subPlansByBrand } from '@/data/compat';

export const USER_PAGES = [
  { slug: '', key: 'home', title: '个人宝典首页', desc: '收藏、套餐、预算与学习进度的总览。' },
  { slug: 'favorites', key: 'favorites', title: '我的机场收藏', desc: '收藏的品牌、分类与备注。' },
  { slug: 'subscriptions', key: 'subscriptions', title: '我的套餐管理', desc: '手动记录已购套餐与到期日。' },
  { slug: 'budget', key: 'budget', title: '个人预算规划', desc: '按预算计算支出并对照参考套餐。' },
  { slug: 'compare', key: 'compare', title: '我的机场对比', desc: '保存 2–5 家品牌的对比方案。' },
  { slug: 'coupons', key: 'coupons', title: '我的优惠宝典', desc: '优惠码资料与收藏。' },
  { slug: 'price-watch', key: 'price-watch', title: '价格关注中心', desc: '关注套餐的资料库参考价。' },
  { slug: 'profile', key: 'profile', title: '个人需求档案', desc: '按需求规则匹配套餐。' },
  { slug: 'checklist', key: 'checklist', title: '机场选购清单', desc: '购买前逐项核对。' },
  { slug: 'bookmarks', key: 'bookmarks', title: '知识宝典收藏', desc: '收藏的文章与分类。' },
  { slug: 'learning', key: 'learning', title: '个人学习路线', desc: '六阶段学习进度。' },
  { slug: 'risk-watch', key: 'risk-watch', title: '风险关注中心', desc: '关注品牌的风险与资料记录。' },
  { slug: 'history', key: 'history', title: '历史浏览记录', desc: '本站页面的浏览记录。' },
  { slug: 'notifications', key: 'notifications', title: '消息与提醒', desc: '到期提醒与资料更新。' },
  { slug: 'settings', key: 'settings', title: '个人资料设置', desc: '昵称、偏好、备份与清空。' },
] as const;
export const userHref = (slug: string) => (slug ? `/user/${slug}/` : '/user/');

export const RISK_TOPICS = ['线路维护', '套餐价格调整', '订阅规则变化', '客户端政策变化', '服务公告', '历史网络异常', '品牌资料纠错', '已有风险记录'] as const;
export const BOOKMARK_CATEGORIES = ['机场入门知识', '机场选购攻略', '套餐价格知识', '网络线路知识', 'IEPL与IPLC知识', '节点延迟知识', '客户端教程', '设备兼容指南', '网络故障排查', '机场风险与避坑'] as const;

const CATEGORY_BY_URL: Record<string, (typeof BOOKMARK_CATEGORIES)[number]> = {
  '/guide/beginners/': '机场入门知识', '/guide/network/': '机场入门知识', '/guide/vpn/': '机场入门知识', '/knowledge/': '机场入门知识',
  '/guide/choose/': '机场选购攻略', '/guide/buy/': '机场选购攻略', '/recommend/': '机场选购攻略', '/rankings/': '机场选购攻略', '/annual/2026/': '机场选购攻略', '/articles/migration-checklist/': '机场选购攻略',
  '/prices/': '套餐价格知识', '/coupons/': '套餐价格知识', '/recommend/budget/': '套餐价格知识', '/articles/annual-vs-monthly/': '套餐价格知识', '/articles/discount-cost/': '套餐价格知识', '/articles/pay-as-you-go/': '套餐价格知识', '/articles/traffic-budget/': '套餐价格知识',
  '/recommend/premium/': '网络线路知识', '/guide/lines/': 'IEPL与IPLC知识',
  '/recommend/speed/': '节点延迟知识', '/recommend/stability/': '节点延迟知识', '/articles/read-speedtest/': '节点延迟知识',
  '/clients/clash/': '客户端教程', '/clients/shadowrocket/': '客户端教程', '/guide/subscription/': '客户端教程',
  '/articles/device-limits/': '设备兼容指南',
  '/guide/usage/': '网络故障排查', '/articles/support-checklist/': '网络故障排查',
  '/guide/safety/': '机场风险与避坑', '/articles/subscription-privacy/': '机场风险与避坑',
};
export const articleCategory = (url: string): string => CATEGORY_BY_URL[url] ?? '机场选购攻略';

export const LEARNING_STAGES = [
  { id: 's1', title: '第一阶段：认识机场与基础网络知识', urls: ['/guide/network/', '/guide/beginners/', '/knowledge/', '/guide/vpn/'] },
  { id: 's2', title: '第二阶段：理解套餐、流量及价格', urls: ['/prices/', '/articles/annual-vs-monthly/', '/articles/traffic-budget/', '/articles/pay-as-you-go/', '/articles/discount-cost/', '/coupons/'] },
  { id: 's3', title: '第三阶段：了解 IEPL、IPLC、BGP 及线路差异', urls: ['/guide/lines/', '/recommend/premium/'] },
  { id: 's4', title: '第四阶段：了解客户端及设备兼容', urls: ['/guide/subscription/', '/clients/clash/', '/clients/shadowrocket/', '/articles/device-limits/'] },
  { id: 's5', title: '第五阶段：学习节点延迟、测速及稳定性判断', urls: ['/recommend/speed/', '/recommend/stability/', '/articles/read-speedtest/'] },
  { id: 's6', title: '第六阶段：机场选购、风险识别及长期使用管理', urls: ['/guide/choose/', '/guide/buy/', '/guide/safety/', '/guide/usage/', '/articles/subscription-privacy/', '/articles/support-checklist/', '/articles/migration-checklist/'] },
];

/** 网站更新记录：只写真实发生过的变更。 */
export const CHANGELOG = [
  { id: '2026-12-02-user-center', date: '2026-12-02', title: '个人宝典中心上线', body: '新增收藏、套餐管理、预算、对比、需求匹配等 15 个个人功能。数据只保存在当前浏览器。', href: '/user/' },
  { id: '2026-12-02-tables', date: '2026-12-02', title: '全站表格取消横向滚动', body: '窄屏下表格改为逐行卡片显示，并调整了整体界面。', href: '/prices/' },
  { id: '2026-12-01-launch', date: '2026-12-01', title: '机场宝典资料库建立', body: '收录 20 家品牌档案、套餐价格表与第三方测试记录。', href: '/brands/' },
];

const net = (id: string, label: RegExp) => brands.find((b) => b.id === id)!.network.find((n) => label.test(n.label ?? ''))?.text ?? '';

/** 风险与资料记录：逐条来自源资料中的冲突说明、订阅公告、测试异常计数与链接警示。 */
function buildRisks() {
  const out: { brandId: string; topic: (typeof RISK_TOPICS)[number]; text: string; basis: string }[] = [];
  for (const b of brands) {
    for (const n of b.priceNotes) if (!/^主/.test(n) && /另有|历史|旧|限时|冲突|不同/.test(n)) out.push({ brandId: b.id, topic: '套餐价格调整', text: n, basis: '源资料·套餐注意事项' });
    const c = COMPAT.find((x) => x.brandId === b.id)!;
    if (c.status === 'historically-paused' || c.status === 'conflict') out.push({ brandId: b.id, topic: '订阅规则变化', text: c.quote, basis: '源资料·客户端与订阅' });
    if (/官方客户端/.test(c.quote) && /申请|两种说法/.test(c.quote)) out.push({ brandId: b.id, topic: '客户端政策变化', text: c.quote, basis: '源资料·客户端与订阅' });
    for (const e of evidence.filter((x) => x.brandId === b.id)) {
      const m = /超时 (\d+) 条|(\d+) 个异常/.exec(e.conditions);
      if (m && Number(m[1] ?? m[2]) > 0) out.push({ brandId: b.id, topic: '历史网络异常', text: `${e.conditions}（单次第三方历史测试中的超时/异常计数，不代表当前状态）`, basis: '第三方历史测试记录' });
      if (/疑点/.test(e.conditions)) out.push({ brandId: b.id, topic: '品牌资料纠错', text: e.conditions, basis: '源资料·测试证据' });
    }
    if (b.affiliateStatus === 'destination-unverified') out.push({ brandId: b.id, topic: '已有风险记录', text: b.priceNotes.find((n) => /指定入口/.test(n)) ?? '指定入口的目的品牌未确认。', basis: '源资料·链接警示' });
    const refund = b.network.find((n) => /不支持退款/.test(n.text));
    if (refund) out.push({ brandId: b.id, topic: '已有风险记录', text: refund.text, basis: '源资料·网络与服务' });
  }
  return out;
}

export async function buildUserPayload() {
  const articles = (await getCollection('articles')).map((a) => ({ url: a.data.url, title: a.data.title, summary: a.data.summary, category: articleCategory(a.data.url), updated: a.data.updated }));
  const risks = buildRisks();
  return {
    dataHash: dataset.meta.sourceSha256,
    dataDate: dataset.meta.sourceVerifiedDate ?? '',
    counts: { brands: brands.length, plans: plans.length, evidence: evidence.length, articles: articles.length },
    brands: brands.map((b) => {
      const c = COMPAT.find((x) => x.brandId === b.id)!;
      return {
        id: b.id, name: b.name, shortName: b.shortName, order: b.editorOrder, fixed: b.editorFixed, positioning: b.positioning ?? '',
        coupon: { code: b.coupon.code, rate: b.coupon.discountRate, note: b.coupon.note ?? '', exclusions: b.coupon.historicalExclusions },
        affiliateUrl: b.affiliateStatus === 'destination-unverified' ? null : b.affiliateUrl,
        lineText: net(b.id, /线路/), regionText: net(b.id, /地区|节点/), protoText: net(b.id, /协议/), deviceText: net(b.id, /设备/),
        subLabel: SUB_STATUS_LABEL[c.status], subQuote: c.quote, subPlans: c.plans,
        minMonthlyFen: lowestPlan(b.id, 1)?.priceFen ?? null, minAnnualFen: lowestPlan(b.id, 12)?.priceFen ?? null,
        minMonthlyId: lowestPlan(b.id, 1)?.id ?? null, minAnnualId: lowestPlan(b.id, 12)?.id ?? null,
        scenarios: b.scenarios, priceNotes: b.priceNotes.filter((n) => !/^主/.test(n)),
      };
    }),
    plans,
    ctx: { subStatusByBrand, subPlansByBrand },
    evidence: evidence.map((e) => ({ brandId: e.brandId, observedAt: e.observedAt, conditions: e.conditions, sourceUrl: e.sourceUrl })),
    risks,
    riskTopics: RISK_TOPICS,
    articles,
    stages: LEARNING_STAGES,
    changelog: CHANGELOG,
    bookmarkCategories: BOOKMARK_CATEGORIES,
    pages: USER_PAGES.map((p) => ({ key: p.key, title: p.title, desc: p.desc, href: userHref(p.slug) })),
  };
}
export type UserPayload = Awaited<ReturnType<typeof buildUserPayload>>;

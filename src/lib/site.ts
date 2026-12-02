// 站点常量、导航、栏目与面包屑。
export const SITE = {
  name: '机场宝典',
  url: 'https://jichangbaodian.blog',
  lang: 'zh-CN',
  author: '机场宝典编辑部',
  homeTitle: '机场宝典｜机场推荐、套餐对比与选购指南',
  homeH1: '机场宝典 · 一站式机场选购与实用知识指南',
  homeDescription: '机场宝典整理20家机场品牌资料、套餐价格、优惠码与订阅权限，提供预算匹配、购买风险检查及网络知识，帮助读者依据实际需求选择。',
  dataDate: '2026-12-01',
  telegram: 'https://t.me/+vaDF0_RAvJ9hN2Y1',
} as const;

export const abs = (path: string): string => new URL(path, SITE.url).href;

export interface NavItem {
  href: string;
  label: string;
  children?: NavItem[];
}

export const NAV: NavItem[] = [
  {
    href: '/recommend/',
    label: '机场推荐',
    children: [
      { href: '/recommend/', label: '按需求推荐' },
      { href: '/recommend/budget/', label: '便宜机场' },
      { href: '/recommend/stability/', label: '稳定性评估' },
      { href: '/recommend/speed/', label: '高速与性能' },
      { href: '/recommend/premium/', label: '高端套餐' },
      { href: '/rankings/', label: '机场排行榜' },
    ],
  },
  {
    href: '/prices/',
    label: '套餐价格',
    children: [
      { href: '/prices/', label: '套餐价格表' },
      { href: '/coupons/', label: '优惠码中心' },
      { href: '/annual/2026/', label: '2026 年度资料' },
    ],
  },
  { href: '/brands/', label: '品牌数据库' },
  {
    href: '/guide/',
    label: '选购指南',
    children: [
      { href: '/guide/choose/', label: '机场怎么选' },
      { href: '/guide/beginners/', label: '新手路线' },
      { href: '/guide/buy/', label: '购买检查' },
      { href: '/guide/safety/', label: '避坑与风险' },
      { href: '/guide/usage/', label: '使用与维护' },
      { href: '/guide/subscription/', label: '订阅与设备' },
      { href: '/guide/lines/', label: '专线知识' },
      { href: '/guide/network/', label: '网络服务基础' },
      { href: '/guide/vpn/', label: '机场与 VPN' },
      { href: '/knowledge/', label: '知识宝典' },
    ],
  },
  {
    href: '/clients/',
    label: '客户端',
    children: [
      { href: '/clients/clash/', label: 'Clash 兼容性' },
      { href: '/clients/shadowrocket/', label: '小火箭与苹果设备' },
      { href: '/tools/compatibility/', label: '订阅兼容筛选' },
    ],
  },
  {
    href: '/tools/',
    label: '工具',
    children: [
      { href: '/tools/match/', label: '智慧选购助手' },
      { href: '/tools/compare/', label: '套餐比较' },
      { href: '/tools/cost/', label: '年付/优惠计算' },
      { href: '/tools/traffic/', label: '流量估算' },
      { href: '/tools/compatibility/', label: '订阅兼容筛选' },
      { href: '/tools/checklist/', label: '购买风险清单' },
      { href: '/evidence/', label: '证据查阅' },
      { href: '/search/', label: '全站搜索' },
    ],
  },
  { href: '/articles/', label: '文章' },
  { href: '/user/', label: '个人中心' },
];

export const TOOLS = [
  { href: '/search/', name: '全站搜索', desc: '检索品牌、套餐与文章；索引在构建时生成。' },
  { href: '/tools/match/', name: '智慧选购助手', desc: '按预算、周期、流量、订阅需求过滤真实套餐。' },
  { href: '/tools/compare/', name: '套餐比较', desc: '选 2–4 个套餐，统一看应付、折月与每 GB 标价。' },
  { href: '/tools/cost/', name: '年付/优惠计算', desc: '以分为单位计算折月与已确认折扣后的应付。' },
  { href: '/tools/traffic/', name: '流量估算', desc: '由码率和时长估算每月 GB，十进制单位。' },
  { href: '/tools/compatibility/', name: '订阅兼容筛选', desc: '按证据状态查看各品牌第三方订阅说法。' },
  { href: '/tools/checklist/', name: '购买风险清单', desc: '付款前逐项勾选，状态仅存本机。' },
  { href: '/evidence/', name: '证据查阅', desc: '第三方历史测试的条件、来源与局限。' },
] as const;

const SECTION_LABEL: Record<string, { label: string; href: string }> = {
  guide: { label: '选购指南', href: '/guide/' },
  recommend: { label: '机场推荐', href: '/recommend/' },
  clients: { label: '客户端', href: '/clients/' },
  articles: { label: '文章', href: '/articles/' },
  tools: { label: '工具', href: '/tools/' },
  brands: { label: '品牌数据库', href: '/brands/' },
};

export interface Crumb {
  name: string;
  href: string;
}
/** 由 URL 生成面包屑：首页 → 栏目（若存在且不是自身）→ 当前页。 */
export function breadcrumbs(path: string, title: string): Crumb[] {
  const crumbs: Crumb[] = [{ name: '首页', href: '/' }];
  const seg = path.split('/').filter(Boolean);
  const sec = seg[0] ? SECTION_LABEL[seg[0]] : undefined;
  if (sec && sec.href !== path) crumbs.push({ name: sec.label, href: sec.href });
  if (path !== '/') crumbs.push({ name: title, href: path });
  return crumbs;
}

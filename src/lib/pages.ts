// 全站公开页面登记：供 sitemap、搜索索引、相关链接标题解析共用。
import { getCollection } from 'astro:content';
import { brands } from './data';
import { TOOLS, SITE } from './site';

export interface PageInfo {
  url: string;
  title: string;
  description: string;
  type: '首页' | '指南' | '文章' | '品牌' | '工具' | '栏目';
  lastmod: string;
  index: boolean;
}

export const STATIC_PAGES: PageInfo[] = [
  { url: '/', title: SITE.homeTitle, description: SITE.homeDescription, type: '首页', lastmod: '2026-12-01', index: true },
  { url: '/brands/', title: '机场品牌数据库｜20 家品牌资料与核验状态', description: '按编辑展示顺序收录 20 家机场品牌的套餐标价、优惠码、线路说法、订阅规则与第三方测试记录，并标注每类信息的核验状态与来源。', type: '栏目', lastmod: '2026-12-01', index: true },
  { url: '/guide/', title: '机场选购指南目录｜从预算到风险的阅读路线', description: '机场宝典选购指南目录：按“先定预算和流量、再核对设备与订阅、最后检查退款与风险”的顺序组织十篇指南，附新手阅读路线。', type: '栏目', lastmod: '2026-12-01', index: true },
  { url: '/clients/', title: '客户端中心｜按套餐权限核对 Clash 与小火箭', description: '客户端中心汇总各品牌官方客户端平台与第三方订阅的公开资料状态，说明为什么兼容性要按套餐权限而不是品牌名判断。', type: '栏目', lastmod: '2026-12-01', index: true },
  { url: '/articles/', title: '机场宝典文章｜价格阅读、流量估算与风险检查', description: '机场宝典原创专题文章目录：年付折月、流量估算、不限时流量包、测速截图阅读、设备限制、订阅隐私与迁移检查等具体问题。', type: '栏目', lastmod: '2026-12-01', index: true },
  { url: '/tools/', title: '机场选购工具中心｜匹配、比较、计算与清单', description: '八个可直接使用的选购工具：智慧选购助手、套餐比较、年付与优惠计算、流量估算、订阅兼容筛选、购买风险清单、证据查阅与全站搜索。', type: '栏目', lastmod: '2026-12-01', index: true },
  { url: '/tools/match/', title: '智慧选购助手｜按预算、周期与流量筛选真实套餐', description: '输入单次付款预算、付款周期、流量需求和订阅要求，从 20 家品牌的历史标价套餐中筛出匹配项；未知信息不视为支持，结果按标价排序。', type: '工具', lastmod: '2026-12-01', index: true },
  { url: '/tools/compare/', title: '机场套餐比较工具｜统一应付、折月与每 GB 标价', description: '任选 2–4 个真实套餐并排比较：一次应付金额、折合每月、流量口径与每 GB 标价，周期包与一次性流量包分开标注。', type: '工具', lastmod: '2026-12-01', index: true },
  { url: '/tools/cost/', title: '年付折月与优惠计算器｜以分为单位精确计算', description: '输入结算页标价、周期和已确认适用的折扣，计算一次应付与折合每月金额；未确认适用的优惠码不会被套用，无效输入会被拒绝。', type: '工具', lastmod: '2026-12-01', index: true },
  { url: '/tools/traffic/', title: '流量估算工具｜由码率和时长估算每月 GB', description: '按 GB = Mbps × 秒 ÷ 8000 的十进制公式，由平均码率、每天使用时长和天数估算月流量，并对照常见套餐档位；估算不等于实际用量。', type: '工具', lastmod: '2026-12-01', index: true },
  { url: '/tools/compatibility/', title: '订阅兼容筛选｜按证据状态查看第三方订阅说法', description: '按“可向客服申请、公开教程提及、资料冲突、曾暂停、未确认”等证据状态筛选 20 家品牌的第三方订阅资料；官方客户端不等于第三方支持。', type: '工具', lastmod: '2026-12-01', index: true },
  { url: '/tools/checklist/', title: '机场购买风险清单｜付款前逐项勾选', description: '付款前的十二项核对清单：价格与周期、退款与续费、流量有效期、设备与订阅权限、资料来源。勾选状态仅保存在本机浏览器。', type: '工具', lastmod: '2026-12-01', index: true },
  { url: '/evidence/', title: '证据查阅｜第三方测试记录的条件、来源与局限', description: '列出资料库中全部第三方历史测试记录的日期、工具、地点、样本与来源链接，说明为何不可横向比较，以及本站导入自有实测的方法要求。', type: '工具', lastmod: '2026-12-01', index: true },
  { url: '/about/', title: '关于机场宝典｜编辑方法、资料来源与商业披露', description: '机场宝典的定位、编辑排序与客观排序的区别、资料来源与核查口径、推广链接商业披露，以及纠错与联系方法。', type: '栏目', lastmod: '2026-12-01', index: true },
  { url: '/search/', title: '全站搜索｜机场宝典', description: '检索机场宝典的品牌资料、套餐与文章。', type: '工具', lastmod: '2026-12-01', index: false },
];

export async function allPages(): Promise<PageInfo[]> {
  const articles = await getCollection('articles');
  const articlePages: PageInfo[] = articles.map((a) => ({
    url: a.data.url,
    title: a.data.title,
    description: a.data.description,
    type: a.data.url.startsWith('/articles/') ? '文章' : '指南',
    lastmod: a.data.updated,
    index: true,
  }));
  const brandPages: PageInfo[] = brands.map((b) => ({
    url: `/brands/${b.id}/`,
    title: `${b.name}资料档案`,
    description: `${b.name}：${b.positioning ?? ''}`,
    type: '品牌',
    lastmod: '2026-12-01',
    index: true,
  }));
  return [...STATIC_PAGES, ...articlePages, ...brandPages];
}

export const staticPage = (url: string): PageInfo => {
  const p = STATIC_PAGES.find((x) => x.url === url);
  if (!p) throw new Error(`未登记页面：${url}`);
  return p;
};

export const toolList = TOOLS;

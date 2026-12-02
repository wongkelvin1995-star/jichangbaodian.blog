// 订阅兼容性：由源资料各品牌「03 网络与服务 · 客户端与订阅/客户端」一行人工映射而来。
// 状态只描述「公开资料怎么说」，不代表本站验证过可用。quote 为源资料原文摘录。
import type { SubStatus } from '@/lib/match';

export interface CompatEntry {
  brandId: string;
  status: SubStatus;
  /** 可申请第三方订阅的具体套餐（仅当源资料列明） */
  plans: string[];
  /** 源资料提及的官方/品牌客户端平台 */
  officialPlatforms: string[];
  /** 源资料提及的 iOS 方式 */
  ios: string | null;
  quote: string;
}

export const SUB_STATUS_LABEL: Record<SubStatus, string> = {
  'by-request-some-plans': '部分套餐可向客服申请',
  'public-tutorial': '公开教程提及，须自行确认',
  'public-record': '公开记录提及，须自行确认',
  conflict: '资料冲突',
  'historically-paused': '历史公告曾暂停',
  unconfirmed: '未确认',
};

export const COMPAT: CompatEntry[] = [
  { brandId: 'lingdong', status: 'by-request-some-plans', plans: ['破晓', '凌霄'], officialPlatforms: ['Windows', 'macOS', 'Android'], ios: 'Nextin，以客服指引为准', quote: 'Windows/macOS/Android 官方客户端；iOS Nextin 以客服指引为准；第三方订阅仅破晓、凌霄联系客户服务申请，其他档使用官方客户端。' },
  { brandId: 'twilight', status: 'unconfirmed', plans: [], officialPlatforms: [], ios: null, quote: '公开资料未确认通用订阅规则及各平台专属下载；从账户中心或客服确认。' },
  { brandId: 'breezenet', status: 'public-tutorial', plans: [], officialPlatforms: [], ios: '公开教程提及 Shadowrocket', quote: '公开教程列出 Clash Verge Rev、v2rayN、Shadowrocket 等兼容客户端；实际订阅格式与开放状态须确认。' },
  { brandId: 'flycat', status: 'historically-paused', plans: [], officialPlatforms: ['Windows', 'macOS', 'Android', 'iOS'], ios: '按官方知识库安装', quote: '公开公告曾暂停第三方订阅；Windows/macOS/Android/iOS 按官方知识库安装。' },
  { brandId: 'dalaoyun', status: 'conflict', plans: [], officialPlatforms: ['Windows', 'macOS', 'Android'], ios: 'Nextin（历史识别码 dly）', quote: 'Windows/macOS/Android 专属客户端；iOS Nextin（历史识别码 dly）；公开报告曾支持第三方订阅，当前以客服为准。' },
  { brandId: 'flyv', status: 'unconfirmed', plans: [], officialPlatforms: ['Windows', 'macOS', 'Android', 'iOS'], ios: '品牌资料列有 iOS 教程', quote: '品牌资料列 Windows/macOS/Android/iOS 教程，主推官方客户端；通用订阅未确认。' },
  { brandId: 'wavenet', status: 'unconfirmed', plans: [], officialPlatforms: ['Windows', 'macOS'], ios: '资料提 Nextin', quote: 'Windows/macOS 客户端；Android 资料提 v2rayNG、iOS 提 Nextin；通用订阅未确认。' },
  { brandId: 'invisible', status: 'unconfirmed', plans: [], officialPlatforms: ['四平台客户端（历史后台）'], ios: '历史后台提供客户端', quote: '历史后台提供四平台客户端；未确认 Clash/Shadowrocket 通用订阅。' },
  { brandId: 'tiziyun', status: 'unconfirmed', plans: [], officialPlatforms: [], ios: null, quote: '各平台安装及第三方订阅开放状态需向品牌客服核实。' },
  { brandId: 'worryfree', status: 'conflict', plans: [], officialPlatforms: [], ios: '公开教程提及 Shadowrocket', quote: '公开教程有 Clash Verge Rev、v2rayN、Shadowrocket 等；其他来源称未开放订阅，实际以账户为准。' },
  { brandId: 'firefly', status: 'conflict', plans: [], officialPlatforms: [], ios: null, quote: '四平台专属下载未核实；订阅开放资料冲突，以账户及客服为准。' },
  { brandId: 'quanqiuyun', status: 'conflict', plans: [], officialPlatforms: [], ios: null, quote: '公开教程有兼容 VLESS 客户端、亦有专属客户端说法；按套餐确认订阅。' },
  { brandId: 'v2yun', status: 'public-record', plans: [], officialPlatforms: [], ios: null, quote: '公开资料称提供兼容客户端；实际订阅格式与当前政策以后台为准。' },
  { brandId: 'u1s1', status: 'public-tutorial', plans: [], officialPlatforms: [], ios: '公开教程提及 Shadowrocket', quote: '公开教程列 Clash Verge Rev、v2rayN、Shadowrocket 等；须取得兼容订阅。' },
  { brandId: 'sogo', status: 'unconfirmed', plans: [], officialPlatforms: [], ios: null, quote: '平台客户端及通用订阅权限需向客服确认。' },
  { brandId: 'kuajie', status: 'public-tutorial', plans: [], officialPlatforms: [], ios: '公开教程提及 Shadowrocket', quote: '公开教程列 Clash Verge Rev、v2rayN、Shadowrocket 等；依账户开放订阅。' },
  { brandId: 'flashleap', status: 'conflict', plans: [], officialPlatforms: ['四平台官方客户端'], ios: '官方客户端', quote: '四平台官方客户端；Clash 有客服申请与仅官方客户端两种说法，以客服为准。' },
  { brandId: 'civet', status: 'historically-paused', plans: [], officialPlatforms: ['Windows', 'macOS', 'Android', 'iOS'], ios: '统一客户端', quote: 'Windows/macOS/Android/iOS 统一客户端；历史公告曾暂停通用订阅，需确认最新规则。' },
  { brandId: 'lightspeed', status: 'public-record', plans: [], officialPlatforms: ['自研客户端'], ios: '公开记录提及 Shadowrocket 订阅导入', quote: '公开记录自研客户端、Clash、Shadowrocket 订阅导入；具体系统、设备限制、支付方式及售后以客服/结算页面为准。部分档案称不支持退款。' },
  { brandId: 'stardream', status: 'public-record', plans: [], officialPlatforms: [], ios: '公开记录提及 Shadowrocket', quote: '公开记录支持通用订阅、Clash/Shadowrocket 等，复制入口可能需向客服获取；设备不限为公开宣传，实际限制、支付、试用、退款请核对购买页面。' },
];

export const subStatusByBrand: Record<string, SubStatus> = Object.fromEntries(COMPAT.map((c) => [c.brandId, c.status]));
export const subPlansByBrand: Record<string, string[]> = Object.fromEntries(COMPAT.map((c) => [c.brandId, c.plans]));

// 数据模型。null 表示「未知 / 源资料未确认」，与 0 严格区分。
export type TrafficScope = 'monthly' | 'total' | 'negotiated' | 'unknown';
export type PriceStatus = 'historical-listed' | 'starting-from';
export type AffiliateStatus = 'user-provided-unverified' | 'destination-unverified';

export interface LabeledText {
  label: string | null;
  text: string;
}
export interface SourceRef {
  label: string;
  url: string;
}
export interface Coupon {
  code: string;
  /** 0.8 = 8 折（用户确认）；null = 折扣比例未确认 */
  discountRate: number | null;
  statusText: string | null;
  verificationSource: string;
  /** 具体适用套餐是否已确认。当前全部为 unconfirmed。 */
  applicability: 'confirmed' | 'unconfirmed';
  historicalExclusions: string[];
  note: string | null;
}
export interface Brand {
  id: string;
  name: string;
  shortName: string;
  aliases: string[];
  editorOrder: number;
  editorFixed: boolean;
  positioning: string | null;
  affiliateUrl: string;
  affiliateStatus: AffiliateStatus;
  officialNote: string | null;
  verifiedLine: string | null;
  coupon: Coupon;
  indexSummary: { minMonthlyText: string; minAnnualText: string; annualPerMonthText: string } | null;
  lowestNotes: string[];
  priceNotes: string[];
  network: LabeledText[];
  ownEvidenceNote: string | null;
  scenarios: string[];
  sourceNotes: string[];
  sourceRefs: SourceRef[];
}
export interface Plan {
  id: string;
  brandId: string;
  packageIndex: number;
  name: string;
  cycleLabel: string;
  /** null = 一次性（不限时/按量包） */
  cycleMonths: number | null;
  billing: 'recurring' | 'one-time';
  trafficValue: number | null;
  trafficUnit: 'GB' | 'TB' | null;
  trafficScope: TrafficScope;
  /** 十进制 GB（1TB = 1000GB）；null = 客服约定/未知 */
  trafficGB: number | null;
  trafficNote: string | null;
  priceFen: number;
  priceText: string;
  currency: 'CNY';
  priceStatus: PriceStatus;
  limited: boolean;
  custom: boolean;
  restrictions: string[];
  sourceRefs: string[];
}
export interface Evidence {
  id: string;
  brandId: string;
  type: 'third-party-report';
  sourceUrl: string | null;
  observedAt: string | null;
  conditions: string;
  scope: string;
  confidence: 'unverified-third-party';
  limitations: string;
}
export interface Dataset {
  meta: {
    sourceFile: string;
    sourceSha256: string;
    sourceVerifiedDate: string | null;
    brandCount: number;
    planCount: number;
    evidenceCount: number;
    specRowsChecked: number;
  };
  brands: Brand[];
  plans: Plan[];
  evidence: Evidence[];
}

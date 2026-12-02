// 流量估算：十进制单位。GB = Mbps × 秒 ÷ 8000。
export function gbFromMbps(mbps: number, seconds: number): number | null {
  if (!Number.isFinite(mbps) || !Number.isFinite(seconds) || mbps <= 0 || seconds <= 0) return null;
  return (mbps * seconds) / 8000;
}

/** 每天 hoursPerDay 小时、持续 days 天、平均码率 mbps → GB。 */
export function monthlyGB(mbps: number, hoursPerDay: number, days = 30): number | null {
  if (!Number.isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) return null;
  if (!Number.isInteger(days) || days < 1 || days > 366) return null;
  return gbFromMbps(mbps, hoursPerDay * 3600 * days);
}

export function tbToGB(tb: number): number {
  return tb * 1000;
}

export function formatGB(gb: number): string {
  if (gb >= 1000) return `${Math.round((gb / 1000) * 100) / 100}TB`;
  return `${Math.round(gb * 10) / 10}GB`;
}

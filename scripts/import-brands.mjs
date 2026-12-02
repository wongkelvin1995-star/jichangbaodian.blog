// 解析 data/source/brands-source.md（源文件副本，只读）→ src/data/generated/brands.json
// 并与品牌索引表、执行指令第 7 节品牌表逐项交叉校验。任何不一致都以非零退出码失败。
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'data/source/brands-source.md');
const SPEC = join(root, 'jichangbaodian.blog_Codex全站开发与BingSEO执行指令.md');
const OUT_DIR = join(root, 'src/data/generated');

const raw = readFileSync(SRC, 'utf8');
const lines = raw.split(/\r?\n/);
const errors = [];
const fail = (m) => errors.push(m);

/** 元字符串 → 分（整数），不经过浮点乘法。 */
export function yuanToFen(s) {
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(s).trim());
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0') || 0);
}
const cells = (line) => line.split('|').slice(1, -1).map((c) => c.trim());
const firstUrl = (s) => {
  const m = /https?:\/\/[^\s）)；，。]+/.exec(s);
  return m ? m[0].replace(/[.,;]+$/, '') : null;
};
const allUrls = (s) => [...s.matchAll(/https?:\/\/[^\s）)；，。]+/g)].map((m) => m[0].replace(/[.,;]+$/, ''));

// ---------- 01 品牌索引 ----------
const index = [];
for (const l of lines) {
  if (!/^\|\s*\d{2}\s*\|/.test(l)) continue;
  const c = cells(l);
  if (c.length !== 8) continue;
  const id = /品牌资料\/([a-z0-9]+)\.md/.exec(c[7])?.[1];
  index.push({
    order: Number(c[0]),
    name: c[1],
    minMonthlyText: c[2],
    minAnnualText: c[3],
    annualPerMonthText: c[4],
    couponCell: c[5],
    couponCode: /`([^`]+)`/.exec(c[5])?.[1] ?? null,
    discountRate: /8\s*折/.test(c[5]) && /用户已核实/.test(c[5]) ? 0.8 : null,
    affiliateUrl: c[6],
    id,
  });
}
if (index.length !== 20) fail(`索引表应有 20 行，实际 ${index.length}`);

// ---------- 品牌章节 ----------
const starts = [];
lines.forEach((l, i) => {
  const m = /^# (.+)｜核心资料\s*$/.exec(l);
  if (m) starts.push({ i, heading: m[1].trim() });
});
if (starts.length !== 20) fail(`品牌章节应有 20 个，实际 ${starts.length}`);

const CYCLES = { 月付: 1, 季付: 3, 半年: 6, 年付: 12, 两年: 24, 三年: 36, 一次性: null };

function parseTraffic(s) {
  const m = /^([\d.]+)\s*(GB|TB)\s*(起)?\s*(\/月|总量)?\s*(?:（(.+)）)?$/.exec(s.replace(/\s+/g, ' ').trim());
  if (!m) return { trafficValue: null, trafficUnit: null, trafficScope: 'negotiated', trafficGB: null, trafficNote: s };
  const value = Number(m[1]);
  const unit = m[2];
  const scope = m[4] === '总量' ? 'total' : m[4] === '/月' ? 'monthly' : 'unknown';
  const notes = [];
  if (m[3]) notes.push('起（下限，非确定值）');
  if (m[5]) notes.push(m[5]);
  return {
    trafficValue: value,
    trafficUnit: unit,
    trafficScope: scope,
    trafficGB: unit === 'TB' ? Math.round(value * 1000) : value, // 十进制：1TB = 1000GB
    trafficNote: notes.length ? notes.join('；') : null,
  };
}

function bullets(sectionLines) {
  return sectionLines
    .filter((l) => l.startsWith('- '))
    .map((l) => {
      const text = l.slice(2).trim();
      const m = /^([^：:。，,（([`]{1,14})：(.+)$/.exec(text);
      return m ? { label: m[1].trim(), text: m[2].trim() } : { label: null, text };
    });
}

const brands = [];
const plans = [];
const evidence = [];

starts.forEach((st, n) => {
  const end = n + 1 < starts.length ? starts[n + 1].i : lines.length;
  const body = lines.slice(st.i + 1, end);
  const sections = {};
  let cur = 'head';
  sections[cur] = [];
  for (const l of body) {
    const m = /^## (\d{2}) /.exec(l);
    if (m) {
      cur = m[1];
      sections[cur] = [];
    } else if (l.trim() !== '---') sections[cur].push(l);
  }
  const s01 = sections['01'].join('\n');
  const id = /ID：([a-z0-9]+)/.exec(s01)?.[1];
  const order = Number(/编辑展示顺序：(\d+)/.exec(s01)?.[1]);
  const shortName = /品牌：([^；\n]+)/.exec(s01)?.[1]?.trim();
  const aliases = [];
  const alias = /别名：([^；\n]+)/.exec(s01)?.[1]?.trim();
  if (alias && alias !== '—') aliases.push(...alias.split('/').map((a) => a.trim()));
  const en = /英文：([^；\n]+)/.exec(s01)?.[1]?.trim();
  if (en) aliases.unshift(en);
  const positioning = /定位：(.+)/.exec(s01)?.[1]?.trim() ?? null;
  const affiliateUrl = /指定推广链接：(https:\/\/[^\s（]+)/.exec(s01)?.[1] ?? null;
  const officialNote = /官网：(.+)/.exec(s01)?.[1]?.trim() ?? null;
  const verifiedLine = sections.head.find((l) => l.startsWith('核实日期：'))?.trim() ?? null;

  // 02 套餐与优惠
  const s02 = sections['02'];
  const b02 = bullets(s02);
  const couponBullet = b02.find((b) => b.label === '优惠码');
  const couponCode = couponBullet ? /`([^`]+)`/.exec(couponBullet.text)?.[1] : null;
  const exclusions = /历史记录：(.+?)不适用/.exec(couponBullet?.text ?? '')?.[1]?.split('、').map((x) => x.trim()) ?? [];
  const priceNotes = b02.filter((b) => b.label !== '优惠码' && !/^最低已记录/.test(b.label ?? '')).map((b) => (b.label ? `${b.label}：${b.text}` : b.text));
  const lowestNotes = b02.filter((b) => /^最低已记录|^主要参考档|^主参考档/.test(b.label ?? '')).map((b) => `${b.label}：${b.text}`);

  const sevenUrls = bullets(sections['07']).flatMap((b) => allUrls(b.text).map((url) => ({ label: b.label ?? b.text.replace(/\[|\]\(.*?\)|https?:\/\/\S+/g, '').replace(/[：:（(].*$/, '').trim(), url })));
  const mainSource = sevenUrls[0]?.url ?? null;

  const tableLines = s02.filter((l) => l.startsWith('|'));
  const header = cells(tableLines[0] ?? '').map((h) => h.replace(/（.*?）/g, ''));
  const rows = tableLines.slice(2).map(cells);
  rows.forEach((r, ri) => {
    const pkgName = r[0];
    const t = parseTraffic(r[1]);
    header.forEach((h, ci) => {
      if (!(h in CYCLES)) return;
      const cell = r[ci];
      if (!cell || cell === '—') return;
      const pm = /^([\d.]+)(\+)?$/.exec(cell);
      const fen = pm ? yuanToFen(pm[1]) : null;
      if (fen === null) {
        fail(`${id} 套餐「${pkgName}」${h} 价格无法解析：${cell}`);
        return;
      }
      const cycleMonths = CYCLES[h];
      plans.push({
        id: `${id}-${String(ri + 1).padStart(2, '0')}-${cycleMonths === null ? 'once' : `${cycleMonths}m`}`,
        brandId: id,
        packageIndex: ri + 1,
        name: pkgName,
        cycleLabel: h,
        cycleMonths,
        billing: cycleMonths === null ? 'one-time' : 'recurring',
        ...t,
        priceFen: fen,
        priceText: cell,
        currency: 'CNY',
        priceStatus: pm[2] ? 'starting-from' : 'historical-listed',
        limited: /(?<!不)限时|活动|节假日/.test(pkgName),
        custom: /定制|独享/.test(pkgName),
        restrictions: [],
        sourceRefs: mainSource ? [mainSource] : [],
      });
    });
  });

  // 04 测试证据
  const b04 = bullets(sections['04']);
  const ownNote = b04.find((b) => /^自有原始测速截图/.test(b.label ?? b.text));
  b04
    .filter((b) => b !== ownNote)
    .forEach((b, ei) => {
      const text = b.label ? `${b.label}：${b.text}` : b.text;
      const cleaned = text.replace(/\s*来源：\s*https?:\/\/\S+/, '').trim();
      let url = firstUrl(text);
      if (!url) url = sevenUrls.find((u) => /测/.test(u.label))?.url ?? null;
      evidence.push({
        id: `${id}-ev${ei + 1}`,
        brandId: id,
        type: 'third-party-report',
        sourceUrl: url,
        observedAt: /(\d{4}-\d{2}-\d{2})/.exec(text)?.[1] ?? null,
        conditions: cleaned,
        scope: '单次历史测试；非实时、非长期、非跨品牌同条件',
        confidence: 'unverified-third-party',
        limitations: '第三方公开报告的文字摘要；本站未取得原始截图，未复测；不可与其他品牌不同条件的记录比较或排名。',
      });
    });

  const section = (k) => bullets(sections[k] ?? []);
  const ix = index.find((x) => x.id === id);
  brands.push({
    id,
    name: st.heading,
    shortName: shortName ?? st.heading,
    aliases,
    editorOrder: order,
    editorFixed: order <= 12,
    positioning,
    affiliateUrl,
    affiliateStatus: id === 'tiziyun' ? 'destination-unverified' : 'user-provided-unverified',
    officialNote,
    verifiedLine,
    coupon: {
      code: couponCode,
      discountRate: ix?.discountRate ?? null,
      statusText: ix?.couponCell.replace(/`[^`]+`\s*·\s*/, '') ?? null,
      verificationSource: ix?.discountRate ? '用户确认（助手未独立验券）' : '用户指定优惠码；折扣比例未确认',
      applicability: 'unconfirmed',
      historicalExclusions: exclusions,
      note: couponBullet?.text.replace(/`[^`]+`；?\s*/, '') ?? null,
    },
    indexSummary: ix ? { minMonthlyText: ix.minMonthlyText, minAnnualText: ix.minAnnualText, annualPerMonthText: ix.annualPerMonthText } : null,
    lowestNotes,
    priceNotes,
    network: section('03'),
    ownEvidenceNote: ownNote ? `${ownNote.label ?? ''}${ownNote.label ? '：' : ''}${ownNote.text}` : null,
    scenarios: section('05').map((b) => (b.label ? `${b.label}：${b.text}` : b.text)),
    sourceNotes: section('07').map((b) => (b.label ? `${b.label}：${b.text}` : b.text)),
    sourceRefs: sevenUrls,
  });
});

// ---------- 校验 ----------
const ids = brands.map((b) => b.id);
if (new Set(ids).size !== 20) fail('品牌 ID 不唯一或不足 20');
if (new Set(plans.map((p) => p.id)).size !== plans.length) fail('套餐 ID 存在重复');
const firstYuan = (s) => yuanToFen(/¥\s*([\d.]+)/.exec(s)?.[1] ?? '');
for (const ix of index) {
  const b = brands.find((x) => x.id === ix.id);
  if (!b) {
    fail(`索引品牌 ${ix.name} 无对应章节`);
    continue;
  }
  if (b.name !== ix.name) fail(`${ix.id} 名称不一致：${b.name} / ${ix.name}`);
  if (b.editorOrder !== ix.order) fail(`${ix.id} 顺序不一致`);
  if (b.affiliateUrl !== ix.affiliateUrl) fail(`${ix.id} 推广链接与索引不一致`);
  if (b.coupon.code !== ix.couponCode) fail(`${ix.id} 优惠码与索引不一致`);
  const own = plans.filter((p) => p.brandId === b.id && p.priceStatus === 'historical-listed');
  const minM = Math.min(...own.filter((p) => p.cycleMonths === 1).map((p) => p.priceFen));
  const minA = Math.min(...own.filter((p) => p.cycleMonths === 12).map((p) => p.priceFen));
  if (minM !== firstYuan(ix.minMonthlyText)) fail(`${ix.id} 最低月付与索引不一致：表 ${minM} / 索引 ${ix.minMonthlyText}`);
  if (minA !== firstYuan(ix.minAnnualText)) fail(`${ix.id} 最低年付与索引不一致：表 ${minA} / 索引 ${ix.minAnnualText}`);
  // 年付折月 = 年付 / 12（四舍五入到分）
  const perMonth = Math.round(minA / 12);
  if (perMonth !== firstYuan(ix.annualPerMonthText)) fail(`${ix.id} 年付折月与索引不一致：算得 ${perMonth} / 索引 ${ix.annualPerMonthText}`);
}
brands.sort((a, b) => a.editorOrder - b.editorOrder);
brands.forEach((b, i) => {
  if (b.editorOrder !== i + 1) fail(`编辑顺序不连续：${b.id}`);
});
if (brands[0]?.id !== 'lingdong') fail('灵动云必须为编辑顺序第一');
if (brands.filter((b) => b.coupon.discountRate === 0.8).length !== 19) fail('8 折品牌应为 19 家');
if (brands.find((b) => b.id === 'stardream')?.coupon.discountRate !== null) fail('星岛梦折扣必须为未知(null)');

// 与执行指令第 7 节品牌表交叉校验（顺序、优惠码、链接大小写、品牌 URL）
let specChecked = 0;
if (existsSync(SPEC)) {
  for (const l of readFileSync(SPEC, 'utf8').split(/\r?\n/)) {
    if (!/^\|\s*\d{2}\s*\|/.test(l)) continue;
    const c = cells(l);
    if (c.length !== 5) continue;
    const bid = /\/brands\/([a-z0-9]+)\//.exec(c[4])?.[1];
    const b = brands.find((x) => x.id === bid);
    if (!b) {
      fail(`执行指令品牌 ${c[1]} 的 URL ID ${bid} 无对应数据`);
      continue;
    }
    if (b.editorOrder !== Number(c[0])) fail(`${bid} 顺序与执行指令不一致`);
    if (b.affiliateUrl !== c[3]) fail(`${bid} 推广链接与执行指令不一致`);
    if (b.coupon.code !== /`([^`]+)`/.exec(c[2])?.[1]) fail(`${bid} 优惠码与执行指令不一致`);
    specChecked++;
  }
  if (specChecked !== 20) fail(`执行指令品牌表应校验 20 行，实际 ${specChecked}`);
}

const out = {
  meta: {
    sourceFile: 'data/source/brands-source.md',
    sourceSha256: createHash('sha256').update(readFileSync(SRC)).digest('hex'),
    sourceVerifiedDate: /核实日期：(\d{4}-\d{2}-\d{2})/.exec(raw)?.[1] ?? null,
    brandCount: brands.length,
    planCount: plans.length,
    evidenceCount: evidence.length,
    specRowsChecked: specChecked,
  },
  brands,
  plans,
  evidence,
};

if (errors.length) {
  console.error(`数据导入校验失败（${errors.length} 项）：\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'brands.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(`import-brands: ${brands.length} 品牌 / ${plans.length} 套餐价格点 / ${evidence.length} 条第三方记录；索引校验 20 行，执行指令校验 ${specChecked} 行，全部一致。`);

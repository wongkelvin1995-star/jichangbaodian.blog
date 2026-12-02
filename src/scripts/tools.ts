// 工具页前端逻辑。所有计算调用 src/lib 中的纯函数（与单元测试同一份代码）。
// 不收集订阅 URL、账号、IP 或密钥；清单状态仅写入 localStorage。
import type { Plan } from '@/lib/types';
import { yuanToFen, formatFen, monthlyEquivalentFen, costBreakdown } from '@/lib/pricing';
import { matchPlans, comparePlans, trafficText, type CycleChoice, type MatchContext, type SubNeed } from '@/lib/match';
import { monthlyGB, formatGB } from '@/lib/traffic';

interface ToolData {
  plans: Plan[];
  brandNames: Record<string, string>;
  ctx: MatchContext;
}
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}
function readData(): ToolData | null {
  const node = $('tool-data');
  return node ? (JSON.parse(node.textContent ?? 'null') as ToolData | null) : null;
}
function table(headers: string[], rows: (string | Node)[][], caption: string): HTMLElement {
  const wrap = h('div', undefined, { class: 'table-wrap' });
  // 与 scripts/postbuild-tables.mjs 相同的约定：按列数决定堆叠阈值，单元格带 data-label
  const t = h('table', undefined, { class: headers.length >= 7 ? 't-wide' : headers.length >= 5 ? 't-mid' : 't-s' });
  t.append(h('caption', caption));
  const tr = h('tr');
  headers.forEach((x) => tr.append(h('th', x, { scope: 'col' })));
  const thead = h('thead');
  thead.append(tr);
  const tbody = h('tbody');
  for (const r of rows) {
    const row = h('tr');
    r.forEach((c, i) => {
      const cell = h(i === 0 ? 'th' : 'td');
      if (i === 0) {
        cell.setAttribute('scope', 'row');
        cell.setAttribute('data-rh', '');
      }
      cell.setAttribute('data-label', headers[i] ?? '');
      cell.append(c);
      row.append(cell);
    });
    tbody.append(row);
  }
  t.append(thead, tbody);
  wrap.append(t);
  return wrap;
}
const brandLink = (d: ToolData, id: string) => h('a', d.brandNames[id] ?? id, { href: `/brands/${id}/` });
const perGB = (v: number | null) => (v === null ? '—' : `¥${(v / 100).toFixed(3)}`);
function showError(box: HTMLElement, msg: string) {
  box.replaceChildren(h('p', msg, { class: 'error', role: 'alert' }));
}

// ---------- 智慧选购助手 ----------
function initMatch(d: ToolData) {
  const form = $<HTMLFormElement>('match-form');
  const out = $('match-result');
  if (!form || !out) return;
  const run = () => {
    const fd = new FormData(form);
    const budgetRaw = String(fd.get('budget') ?? '').trim();
    const gbRaw = String(fd.get('gb') ?? '').trim();
    let budgetFen: number | null = null;
    if (budgetRaw !== '') {
      budgetFen = yuanToFen(budgetRaw);
      if (budgetFen === null || budgetFen === 0) return showError(out, '预算须为大于 0 的金额，最多两位小数；不限预算请留空。');
    }
    let minGB: number | null = null;
    if (gbRaw !== '') {
      minGB = Number(gbRaw);
      if (!Number.isFinite(minGB) || minGB <= 0 || minGB > 100000) return showError(out, '流量须为大于 0 的数字（GB）；不限请留空。');
    }
    const list = matchPlans(d.plans, { budgetFen, minGB, cycle: fd.get('cycle') as CycleChoice, subscription: fd.get('sub') as SubNeed }, d.ctx);
    if (list.length === 0) {
      out.replaceChildren(h('p', '没有匹配的套餐。可以放宽预算或流量条件；若选择了“需要第三方订阅”，注意资料未确认的品牌不会出现在结果中。', { class: 'result-count', role: 'status' }));
      return;
    }
    const shown = list.slice(0, 60);
    const rows = shown.map((p) => {
      const pm = monthlyEquivalentFen(p.priceFen, p.cycleMonths);
      return [brandLink(d, p.brandId), p.name + (p.limited ? '（限时/活动档）' : ''), p.cycleLabel, trafficText(p), formatFen(p.priceFen), pm === null ? '—（一次性）' : formatFen(pm, { fixed: true })];
    });
    out.replaceChildren(
      h('p', `匹配到 ${list.length} 个套餐价格点${list.length > shown.length ? `，显示标价最低的 ${shown.length} 个` : ''}（按一次应付标价升序，与编辑展示顺序无关）。`, { class: 'result-count', role: 'status' }),
      table(['品牌', '套餐', '周期', '流量', '一次应付', '折合每月'], rows, '匹配结果：历史公开档案标价，未叠加优惠码，非实时在售保证'),
    );
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
  });
  form.addEventListener('reset', () => setTimeout(() => out.replaceChildren(), 0));
  // 首页选择器 / 筛选矩阵通过查询参数带入条件（参数页 canonical 仍指向 /tools/match/）
  const qs = new URLSearchParams(location.search);
  if ([...qs.keys()].some((k) => ['budget', 'cycle', 'gb', 'sub'].includes(k))) {
    const setVal = (name: string, allowed?: string[]) => {
      const v = qs.get(name);
      const field = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
      if (v !== null && field && (!allowed || allowed.includes(v))) field.value = v;
    };
    setVal('budget');
    setVal('gb');
    setVal('cycle', ['any', 'monthly', 'annual', 'one-time']);
    setVal('sub', ['any', 'third-party']);
    run();
  }
}

// ---------- 套餐比较 ----------
function initCompare(d: ToolData) {
  const brandSel = $<HTMLSelectElement>('cmp-brand');
  const planSel = $<HTMLSelectElement>('cmp-plan');
  const add = $<HTMLButtonElement>('cmp-add');
  const clear = $<HTMLButtonElement>('cmp-clear');
  const chosenBox = $('cmp-chosen');
  const out = $('cmp-result');
  if (!brandSel || !planSel || !add || !clear || !chosenBox || !out) return;
  let chosen: string[] = [];
  const fillPlans = () => {
    planSel.replaceChildren(...d.plans.filter((p) => p.brandId === brandSel.value).map((p) => h('option', `${p.name} · ${p.cycleLabel} · ¥${p.priceText}`, { value: p.id })));
  };
  const render = () => {
    chosenBox.replaceChildren(
      ...chosen.map((id) => {
        const p = d.plans.find((x) => x.id === id)!;
        const li = h('li');
        const rm = h('button', '移除', { type: 'button', class: 'btn ghost', 'aria-label': `移除 ${d.brandNames[p.brandId]} ${p.name} ${p.cycleLabel}` });
        rm.style.cssText = 'padding:2px 10px;font-size:.82rem;margin-left:8px';
        rm.addEventListener('click', () => {
          chosen = chosen.filter((x) => x !== id);
          render();
        });
        li.append(`${d.brandNames[p.brandId]} · ${p.name} · ${p.cycleLabel}`, rm);
        return li;
      }),
    );
    if (chosen.length === 0) return out.replaceChildren(h('p', '尚未选择套餐。', { role: 'status', class: 'muted' }));
    const res = comparePlans(d.plans, chosen);
    if (!res.ok) return out.replaceChildren(h('p', chosen.length < 2 ? `已选 ${chosen.length} 个，再选至少 1 个即可比较。` : res.error, { role: 'status', class: chosen.length < 2 ? 'muted' : 'error' }));
    const rows = res.rows.map((r) => [
      `${d.brandNames[r.brandId]} · ${r.name}`,
      r.cycleLabel,
      r.trafficText,
      formatFen(r.payFen) + (r.priceStatus === 'starting-from' ? ' 起' : ''),
      r.perMonthFen === null ? '—（一次性）' : formatFen(r.perMonthFen, { fixed: true }),
      perGB(r.perGBFen),
    ]);
    out.replaceChildren(table(['套餐', '周期', '流量', '一次应付', '折合每月', '每 GB 标价'], rows, '套餐比较：周期包的每 GB 按整个周期名义总额度计算；一次性包按总量计算'));
  };
  brandSel.addEventListener('change', fillPlans);
  add.addEventListener('click', () => {
    const id = planSel.value;
    if (!id) return;
    if (chosen.includes(id)) return showError(out, '该套餐已在比较列表中。');
    if (chosen.length >= 4) return showError(out, '最多比较 4 个套餐，请先移除一个。');
    chosen.push(id);
    render();
  });
  clear.addEventListener('click', () => {
    chosen = [];
    render();
  });
  fillPlans();
  render();
}

// ---------- 年付 / 优惠计算 ----------
function initCost() {
  const form = $<HTMLFormElement>('cost-form');
  const out = $('cost-result');
  if (!form || !out) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const confirmed = fd.get('confirmed') === 'on';
    const rateRaw = String(fd.get('rate') ?? '').trim();
    const res = costBreakdown({ priceYuan: String(fd.get('price') ?? ''), cycleMonths: Number(fd.get('months')), discountRate: rateRaw === '' ? null : Number(rateRaw), discountConfirmed: confirmed });
    if (!res.ok) return showError(out, res.error);
    const dl = h('dl', undefined, { class: 'kv', role: 'status' });
    const add = (k: string, v: string) => dl.append(h('dt', k), h('dd', v));
    add('标价（本次一次支付）', formatFen(res.listFen, { fixed: true }));
    add('折扣', res.discountApplied ? `已按 ${rateRaw} 计算` : '未套用（未勾选“结算页已确认适用”）');
    add('实际应付', formatFen(res.payFen, { fixed: true }));
    add('折合每月', `${formatFen(res.perMonthFen, { fixed: true })}（仅为换算，不是按月扣款）`);
    out.replaceChildren(dl);
  });
  form.addEventListener('reset', () => setTimeout(() => out.replaceChildren(), 0));
}

// ---------- 流量估算 ----------
function initTraffic() {
  const form = $<HTMLFormElement>('traffic-form');
  const out = $('traffic-result');
  if (!form || !out) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const gb = monthlyGB(Number(fd.get('mbps')), Number(fd.get('hours')), Number(fd.get('days')));
    if (gb === null) return showError(out, '请输入有效数值：码率大于 0，每天时长 0–24 小时，天数为 1–366 的整数。');
    const tiers = [50, 100, 150, 300, 500, 1000];
    const fit = tiers.find((t) => t >= gb);
    out.replaceChildren(
      h('p', `估算用量约 ${formatGB(gb)}（${gb.toFixed(1)} GB）。`, { class: 'result-count', role: 'status' }),
      h('p', fit ? `对照常见档位，至少需要每月 ${fit}GB 一档；建议再留出两到三成余量。` : '已超过 1000GB，需要比较 1TB 以上的大流量档。'),
      h('p', '这是按恒定码率的估算，不等于实际用量：后台同步、系统更新和多设备会让真实数字更高。', { class: 'small muted' }),
    );
  });
  form.addEventListener('reset', () => setTimeout(() => out.replaceChildren(), 0));
}

// ---------- 订阅兼容筛选 ----------
function initCompat() {
  const form = $<HTMLFormElement>('compat-form');
  const out = $('compat-count');
  const rows = [...document.querySelectorAll<HTMLTableRowElement>('#compat-table tbody tr')];
  if (!form || !out || rows.length === 0) return;
  const apply = () => {
    const fd = new FormData(form);
    const status = String(fd.get('status'));
    const proto = String(fd.get('proto'));
    const ios = String(fd.get('ios'));
    const plan = String(fd.get('plan') ?? '').trim().toLowerCase();
    let n = 0;
    for (const r of rows) {
      const ok =
        (status === 'any' || (status === 'has-basis' ? r.dataset.basis === '1' : r.dataset.status === status)) &&
        (proto === 'any' || (r.dataset.proto ?? '').includes(proto)) &&
        (ios === 'any' || r.dataset.ios === '1') &&
        (plan === '' || (r.dataset.search ?? '').includes(plan));
      r.hidden = !ok;
      if (ok) n++;
    }
    out.textContent = n === 0 ? '没有符合条件的品牌。未确认的信息不会被当作支持，请放宽条件。' : `符合条件：${n} / ${rows.length} 家。`;
  };
  form.addEventListener('input', apply);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(apply, 0));
  apply();
}

// ---------- 购买风险清单 ----------
function initChecklist() {
  const boxes = [...document.querySelectorAll<HTMLInputElement>('#checklist input[type="checkbox"]')];
  const out = $('checklist-progress');
  const reset = $<HTMLButtonElement>('checklist-reset');
  if (boxes.length === 0 || !out) return;
  const KEY = 'jcbd-checklist-v1';
  let saved: string[];
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[];
  } catch {
    saved = [];
  }
  const update = () => {
    const done = boxes.filter((b) => b.checked);
    out.textContent = `已核对 ${done.length} / ${boxes.length} 项${done.length === boxes.length ? '，全部完成。' : '。'}`;
    try {
      localStorage.setItem(KEY, JSON.stringify(done.map((b) => b.name)));
    } catch {
      /* 存储不可用时仅在本次页面内生效 */
    }
  };
  for (const b of boxes) {
    b.checked = saved.includes(b.name);
    b.addEventListener('change', update);
  }
  reset?.addEventListener('click', () => {
    for (const b of boxes) b.checked = false;
    update();
  });
  update();
}

// ---------- 全站搜索 ----------
interface SearchDoc {
  u: string;
  t: string;
  d: string;
  k: string;
  y: string;
}
function initSearch() {
  const form = $<HTMLFormElement>('search-form');
  const input = $<HTMLInputElement>('search-q');
  const out = $('search-result');
  if (!form || !input || !out) return;
  let index: SearchDoc[] | null = null;
  const load = async () => {
    if (!index) {
      const res = await fetch('/search-index.json');
      if (!res.ok) throw new Error(String(res.status));
      index = (await res.json()) as SearchDoc[];
    }
    return index;
  };
  const run = async (q: string) => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return out.replaceChildren(h('p', '请输入关键词，例如品牌名、“年付”“优惠码”“订阅”。', { class: 'muted', role: 'status' }));
    let docs: SearchDoc[];
    try {
      docs = await load();
    } catch {
      return showError(out, '搜索索引加载失败，请稍后重试，或从站点地图浏览。');
    }
    const scored = docs
      .map((d) => {
        const title = d.t.toLowerCase();
        const body = `${d.d} ${d.k}`.toLowerCase();
        let s = 0;
        for (const t of terms) {
          if (title.includes(t)) s += 5;
          else if (body.includes(t)) s += 1;
          else return { d, s: 0 };
        }
        return { d, s };
      })
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s);
    if (scored.length === 0) return out.replaceChildren(h('p', `没有找到与“${q}”相关的内容。可以换一个更短的词，或查看品牌数据库与选购指南目录。`, { class: 'result-count', role: 'status' }));
    const ul = h('ul', undefined, { class: 'cards' });
    for (const { d } of scored.slice(0, 40)) {
      const li = h('li', undefined, { class: 'card' });
      const h3 = h('h3');
      h3.append(h('a', d.t, { href: d.u }));
      li.append(h3, h('p', d.d), h('p'));
      li.lastElementChild!.append(h('span', d.y, { class: 'tag gold' }));
      ul.append(li);
    }
    out.replaceChildren(h('p', `找到 ${scored.length} 条结果${scored.length > 40 ? '，显示前 40 条' : ''}。`, { class: 'result-count', role: 'status' }), ul);
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    history.replaceState(null, '', q ? `?q=${encodeURIComponent(q)}` : location.pathname);
    void run(q);
  });
  const initial = new URLSearchParams(location.search).get('q')?.trim() ?? '';
  if (initial) {
    input.value = initial;
    void run(initial);
  }
}

const data = readData();
if (data) {
  initMatch(data);
  initCompare(data);
}
initCost();
initTraffic();
initCompat();
initChecklist();
initSearch();
document.documentElement.dataset.toolsReady = '1';

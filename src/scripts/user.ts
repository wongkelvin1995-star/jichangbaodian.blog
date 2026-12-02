// 个人宝典中心前端：15 个模块。仅在 /user/ 页面加载。
// 公共资料来自 /user-data.json（与公开页面同一份数据库）；个人数据只读写本机 localStorage。
import type { UserPayload } from '@/lib/userData';
import type { Plan } from '@/lib/types';
import { yuanToFen, formatFen, annualPerMonthFen } from '@/lib/pricing';
import { trafficText } from '@/lib/match';
import {
  STORE_KEY, parseStored, defaultData, validateImport, exportJSON, containsSecretLike, daysLeft, subState, SUB_STATE_LABEL,
  budgetSummary, budgetReferencePlans, cycleDifferences, matchNeeds, buildNotifications, hasLine, hasRegion, REGION_TOKENS, LINE_TOKENS, uid, isDate,
  type UserData, type Subscription, type Notice,
} from '@/lib/userStore';

type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | boolean | undefined>;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}
const btn = (text: string, onClick: () => void, cls = 'uc-btn', attrs: Attrs = {}) => {
  const b = h('button', { type: 'button', class: cls, ...attrs }, text);
  b.addEventListener('click', onClick);
  return b;
};
const link = (text: string, href: string, cls = '') => h('a', { href, class: cls }, text);
const card = (title: string | null, ...kids: Child[]) => h('section', { class: 'uc-card' }, title ? h('h2', {}, title) : null, ...kids);
const empty = (text: string, ...kids: Child[]) => h('p', { class: 'uc-empty' }, text, ...kids);
const tag = (text: string, kind = '') => h('span', { class: `uc-tag ${kind}` }, text);
function table(headers: string[], rows: Child[][], caption?: string): HTMLElement {
  const t = h('table', { class: headers.length >= 7 ? 't-wide' : headers.length >= 5 ? 't-mid' : 't-s' });
  if (caption) t.append(h('caption', {}, caption));
  t.append(h('thead', {}, h('tr', {}, ...headers.map((x) => h('th', { scope: 'col' }, x)))));
  t.append(h('tbody', {}, ...rows.map((r) => h('tr', {}, ...r.map((c, i) => h(i === 0 ? 'th' : 'td', { 'data-label': headers[i] ?? '', scope: i === 0 ? 'row' : undefined, 'data-rh': i === 0 }, c ?? '—'))))));
  return h('div', { class: 'table-wrap' }, t);
}
function field(label: string, control: HTMLElement, hint?: string): HTMLElement {
  const id = control.id || `f-${uid()}`;
  control.id = id;
  return h('div', { class: 'uc-field' }, h('label', { for: id }, label), control, hint ? h('span', { class: 'uc-hint' }, hint) : null);
}
const input = (name: string, value = '', attrs: Attrs = {}) => h('input', { name, value, type: 'text', autocomplete: 'off', ...attrs });
function select(name: string, options: [string, string][], value = ''): HTMLSelectElement {
  const s = h('select', { name }, ...options.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
  if (options.some(([v]) => v === value)) s.value = value;
  return s;
}
function checks(name: string, options: [string, string][], values: string[]): HTMLElement {
  return h('fieldset', { class: 'uc-checks' }, ...options.map(([v, t]) => h('label', {}, h('input', { type: 'checkbox', name, value: v, checked: values.includes(v) }), ` ${t}`)));
}
const money = (fen: number | null) => (fen === null ? '—' : formatFen(fen, { fixed: fen % 100 !== 0 }));
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const optYuan = (v: FormDataEntryValue | null): number | null | 'bad' => {
  const s = String(v ?? '').trim();
  if (s === '') return null;
  const f = yuanToFen(s);
  return f === null ? 'bad' : f;
};
const optNum = (v: FormDataEntryValue | null): number | null | 'bad' => {
  const s = String(v ?? '').trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n <= 100000 ? n : 'bad';
};

const root = document.getElementById('uc-app')!;
const pageKey = document.querySelector<HTMLElement>('[data-user-page]')?.dataset.userPage ?? 'home';
let D: UserPayload;
let S: UserData;
let storageOk = true;
let flashMsg: { text: string; kind: string } | null = null;

function load(): UserData {
  try {
    return parseStored(localStorage.getItem(STORE_KEY));
  } catch {
    storageOk = false;
    return defaultData();
  }
}
function save(msg?: string, kind = 'ok') {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(S));
  } catch {
    storageOk = false;
  }
  if (msg) flashMsg = { text: msg, kind };
  document.dispatchEvent(new CustomEvent('jcbd:user-saved'));
  render();
}
const fail = (text: string) => {
  flashMsg = { text, kind: 'err' };
  render();
};
const brand = (id: string | null) => D.brands.find((b) => b.id === id);
const brandName = (id: string | null) => brand(id)?.name ?? '未知品牌';
const plansOf = (id: string) => D.plans.filter((p) => p.brandId === id);
const planLabel = (p: Plan) => `${p.name} · ${p.cycleLabel} · ¥${p.priceText}`;
const brandOptions = (): [string, string][] => D.brands.map((b) => [b.id, b.name]);
const AVATARS = ['#C9AA70', '#168D91', '#7C93C8', '#C87C8E', '#8FB573', '#D08A4E'];

function paintShell() {
  const name = S.profile.nickname.trim() || '未命名访客';
  for (const e of document.querySelectorAll('[data-uc-name]')) e.textContent = name;
  for (const e of document.querySelectorAll<HTMLElement>('[data-uc-avatar]')) {
    e.textContent = name.slice(0, 1);
    e.style.background = AVATARS[S.profile.avatar] ?? AVATARS[0]!;
  }
  document.querySelector('.uc')?.classList.toggle('compact', S.settings.compact);
}

// ============ 1. 个人宝典首页 ============
function pageHome(): Child[] {
  const t = today();
  const sum = budgetSummary(S, t);
  const active = S.subscriptions.filter((s) => !s.archived);
  const due = active.map((s) => ({ s, d: daysLeft(s.expiresAt, t) })).filter((x) => x.d !== null && x.d <= 30).sort((a, b) => a.d! - b.d!);
  const allUrls = D.stages.flatMap((s) => s.urls);
  const learned = allUrls.filter((u) => S.learning.includes(u)).length;
  const watched = new Set([...S.riskWatch.map((r) => r.brandId), ...S.priceWatch.map((w) => D.plans.find((p) => p.id === w.planId)?.brandId).filter(Boolean)]);
  const stat = (n: string, label: string, href: string) => h('a', { class: 'uc-stat', href }, h('b', {}, n), h('span', {}, label));
  return [
    h('div', { class: 'uc-stats' },
      stat(String(S.favorites.length), '收藏机场', '/user/favorites/'),
      stat(String(active.length), '已记录套餐', '/user/subscriptions/'),
      stat(sum.activeCount ? money(sum.monthlyEqFen) : '¥0', '每月网络支出（折算）', '/user/budget/'),
      stat(S.budget.annualFen === null ? '未设置' : money(S.budget.annualFen), '年度网络预算', '/user/budget/'),
      stat(String(watched.size), '已关注品牌', '/user/risk-watch/'),
      stat(String(S.bookmarks.length), '已收藏文章', '/user/bookmarks/'),
      stat(`${learned}/${allUrls.length}`, '知识学习进度', '/user/learning/'),
      stat(String(notices().filter((n) => !S.notifications.readIds.includes(n.id)).length), '未读消息', '/user/notifications/'),
    ),
    card('当前使用模式', h('p', {}, '免注册模式：数据只保存在当前浏览器，没有账号、没有云端同步。'), h('p', { class: 'uc-sub' }, `公共资料库：${D.counts.brands} 家品牌、${D.counts.plans} 个套餐价格点、${D.counts.evidence} 条第三方测试记录（资料核查日 ${D.dataDate}）。`)),
    card('即将到期套餐', due.length ? h('ul', { class: 'uc-list' }, ...due.map(({ s, d }) => h('li', {}, h('span', {}, `${s.brandName} · ${s.planName}`), tag(d! < 0 ? `已到期 ${-d!} 天` : `还有 ${d} 天`, d! <= 7 ? 'warn' : '')))) : empty('没有 30 天内到期的套餐。', ' ', link('去记录套餐', '/user/subscriptions/'))),
    card('最近浏览内容', S.history.length ? h('ul', { class: 'uc-list' }, ...S.history.slice(0, 5).map((x) => h('li', {}, link(x.title, x.url), tag(x.type)))) : empty(S.settings.historyEnabled ? '还没有浏览记录。浏览品牌档案或文章后会出现在这里。' : '浏览记录已在设置中关闭。')),
    card('最新网站更新', h('ul', { class: 'uc-list' }, ...D.changelog.map((c) => h('li', {}, h('span', {}, link(c.title, c.href), h('small', {}, ` ${c.body}`)), tag(c.date))))),
    card('全部功能', h('div', { class: 'uc-modules' }, ...D.pages.filter((p) => p.key !== 'home').map((p) => h('a', { href: p.href, class: 'uc-module' }, h('b', {}, p.title), h('span', {}, p.desc))))),
  ];
}

// ============ 2. 我的机场收藏 ============
const ui: Record<string, string> = {};
function pageFavorites(): Child[] {
  const cats = [...new Set(['未分类', '主用候选', '备用候选', '观望', ...S.favorites.map((f) => f.category)])];
  const fCat = ui.fCat ?? 'all';
  const fLine = ui.fLine ?? 'any';
  const fRegion = ui.fRegion ?? 'any';
  const sort = ui.fSort ?? (S.settings.priceSort === 'price' ? 'price' : 'editor');
  let list = S.favorites.map((f) => ({ f, b: brand(f.brandId) })).filter((x) => x.b).map((x) => ({ f: x.f, b: x.b! }));
  list = list.filter(({ f, b }) => (fCat === 'all' || f.category === fCat) && hasLine(b, fLine) && hasRegion(b, fRegion));
  list.sort((x, y) => (sort === 'price' ? (x.b.minMonthlyFen ?? 1e12) - (y.b.minMonthlyFen ?? 1e12) : sort === 'annual' ? (x.b.minAnnualFen ?? 1e12) - (y.b.minAnnualFen ?? 1e12) : x.b.order - y.b.order));
  const rest = D.brands.filter((b) => !S.favorites.some((f) => f.brandId === b.id));
  const addSel = select('add', rest.map((b) => [b.id, b.name]));
  const filter = (key: string, sel: HTMLSelectElement) => {
    sel.addEventListener('change', () => {
      ui[key] = sel.value;
      render();
    });
    return sel;
  };
  return [
    card('添加收藏', rest.length ? h('div', { class: 'uc-row' }, field('品牌', addSel), btn('收藏', () => {
      S.favorites.push({ brandId: addSel.value, category: '未分类', note: '', addedAt: today() });
      save(`已收藏 ${brandName(addSel.value)}。`);
    })) : empty('20 家品牌已全部收藏。'), h('p', { class: 'uc-sub' }, '也可以在首页品牌卡片、品牌档案和套餐价格表上直接点“收藏”。')),
    card(`已收藏 ${S.favorites.length} 家`,
      S.favorites.length ? h('div', { class: 'uc-row' },
        field('分类', filter('fCat', select('c', [['all', '全部'], ...cats.map((c): [string, string] => [c, c])], fCat))),
        field('线路类型', filter('fLine', select('l', [['any', '不限'], ...LINE_TOKENS.map((l): [string, string] => [l, `说法含 ${l}`])], fLine))),
        field('节点地区', filter('fRegion', select('r', [['any', '不限'], ...Object.keys(REGION_TOKENS).map((r): [string, string] => [r, r])], fRegion))),
        field('排序', filter('fSort', select('s', [['price', '最低月付标价'], ['annual', '最低年付标价'], ['editor', '编辑展示顺序']], sort))),
      ) : null,
      S.favorites.length === 0 ? empty('还没有收藏任何品牌。') : list.length === 0 ? empty('没有符合筛选条件的收藏。') : h('div', { class: 'uc-items' }, ...list.map(({ f, b }) => {
        const cat = select('cat', cats.map((c): [string, string] => [c, c]), f.category);
        cat.addEventListener('change', () => {
          f.category = cat.value;
          save();
        });
        const note = input('note', f.note, { maxlength: '120', placeholder: '例如：等年付活动再看' });
        note.addEventListener('change', () => {
          if (containsSecretLike(note.value)) return fail('备注中请勿填写链接、账号密码或令牌。');
          f.note = note.value.trim();
          save('备注已保存。');
        });
        return h('article', { class: 'uc-item' },
          h('h3', {}, link(b.name, `/brands/${b.id}/`), ' ', tag(f.category)),
          h('p', { class: 'uc-sub' }, b.positioning.split('；')[0] ?? ''),
          h('dl', { class: 'uc-kv' },
            h('dt', {}, '最低记录月付'), h('dd', {}, money(b.minMonthlyFen)),
            h('dt', {}, '最低记录年付'), h('dd', {}, b.minAnnualFen === null ? '—' : `${money(b.minAnnualFen)} 一次付清（折合 ${money(annualPerMonthFen(b.minAnnualFen))}/月）`),
            h('dt', {}, '线路说法'), h('dd', {}, b.lineText || '资料未确认'),
            h('dt', {}, '地区说法'), h('dd', {}, b.regionText || '资料未确认'),
            h('dt', {}, '优惠码'), h('dd', {}, h('code', {}, b.coupon.code), ' ', tag(b.coupon.rate ? '8 折 · 用户确认' : '折扣未确认', b.coupon.rate ? 'ok' : 'warn')),
          ),
          h('div', { class: 'uc-row' }, field('分类', cat), field('备注', note)),
          h('div', { class: 'uc-actions' },
            link('完整档案', `/brands/${b.id}/`, 'uc-btn ghost'),
            btn('加入对比', () => {
              let sc = S.compares.find((c) => c.name === '收藏夹对比');
              if (!sc) {
                sc = { id: uid(), name: '收藏夹对比', brandIds: [] };
                S.compares.push(sc);
              }
              if (sc.brandIds.includes(b.id)) return fail(`${b.name} 已在“收藏夹对比”方案中。`);
              if (sc.brandIds.length >= 5) return fail('“收藏夹对比”已有 5 家，请先在对比页移除一家。');
              sc.brandIds.push(b.id);
              save(`已把 ${b.name} 加入“收藏夹对比”（${sc.brandIds.length}/5）。`);
            }, 'uc-btn ghost'),
            btn('取消收藏', () => {
              S.favorites = S.favorites.filter((x) => x.brandId !== b.id);
              save(`已取消收藏 ${b.name}。`);
            }, 'uc-btn danger'),
          ),
        );
      })),
    ),
  ];
}

// ============ 3. 我的套餐管理 ============
const CYCLES: [string, string][] = [['1', '月付'], ['3', '季付'], ['6', '半年付'], ['12', '年付'], ['24', '两年付'], ['36', '三年付'], ['0', '一次性流量包']];
function pageSubscriptions(): Child[] {
  const t = today();
  const editing = S.subscriptions.find((s) => s.id === ui.editSub);
  const bSel = select('brandId', [...brandOptions(), ['', '其他（手动填写名称）']], editing ? editing.brandId ?? '' : D.brands[0]!.id);
  const form = h('form', { class: 'uc-form', novalidate: true },
    field('品牌', bSel),
    field('品牌名称（选“其他”时填写）', input('brandName', editing && !editing.brandId ? editing.brandName : '', { maxlength: '30' })),
    field('套餐名称', input('planName', editing?.planName ?? '', { maxlength: '40', required: true })),
    field('实际购买价格（元）', input('price', editing ? formatFen(editing.priceFen, { symbol: false }) : '', { inputmode: 'decimal' }), '填结算时实际支付的金额。'),
    field('付款周期', select('cycle', CYCLES, String(editing?.cycleMonths ?? 1))),
    field('购买日期', input('purchasedAt', editing?.purchasedAt ?? t, { type: 'date' })),
    field('到期日期', input('expiresAt', editing?.expiresAt ?? '', { type: 'date' }), '一次性流量包没有到期日可留空。'),
    field('每月流量（GB）', input('gb', editing?.monthlyGB ? String(editing.monthlyGB) : '', { inputmode: 'decimal' }), '一次性包请留空，不要把总量当月流量。'),
    field('用途', select('role', [['main', '主用'], ['backup', '备用']], editing?.role ?? 'main')),
    h('label', { class: 'uc-check' }, h('input', { type: 'checkbox', name: 'renew', checked: editing?.renew ?? false }), ' 计划续费'),
    field('个人使用备注', input('note', editing?.note ?? '', { maxlength: '120' }), '不要填写订阅链接、账号密码或令牌。'),
    h('div', { class: 'uc-actions' }, h('button', { type: 'submit', class: 'uc-btn' }, editing ? '保存修改' : '添加套餐记录'), editing ? btn('取消编辑', () => {
      delete ui.editSub;
      render();
    }, 'uc-btn ghost') : null),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const bid = String(fd.get('brandId'));
    const name = bid ? brandName(bid) : String(fd.get('brandName')).trim();
    const planName = String(fd.get('planName')).trim();
    const priceFen = yuanToFen(String(fd.get('price')));
    const gb = optNum(fd.get('gb'));
    const purchasedAt = String(fd.get('purchasedAt'));
    const expiresAt = String(fd.get('expiresAt'));
    const note = String(fd.get('note')).trim();
    if (!name) return fail('请选择品牌或填写品牌名称。');
    if (!planName) return fail('请填写套餐名称。');
    if (priceFen === null) return fail('价格须为不小于 0 的金额，最多两位小数。');
    if (gb === 'bad') return fail('每月流量须为大于 0 的数字，或留空。');
    if (!isDate(purchasedAt)) return fail('请填写有效的购买日期。');
    if (expiresAt && !isDate(expiresAt)) return fail('到期日期格式不正确。');
    if (expiresAt && expiresAt < purchasedAt) return fail('到期日期不能早于购买日期。');
    if (containsSecretLike(`${note} ${planName} ${name}`)) return fail('请勿在记录中填写链接、账号密码或令牌。');
    const rec: Subscription = { id: editing?.id ?? uid(), brandId: bid || null, brandName: name, planName, priceFen, cycleMonths: Number(fd.get('cycle')), purchasedAt, expiresAt, monthlyGB: gb, renew: fd.get('renew') === 'on', role: fd.get('role') === 'backup' ? 'backup' : 'main', note, archived: editing?.archived ?? false };
    if (editing) S.subscriptions = S.subscriptions.map((s) => (s.id === rec.id ? rec : s));
    else S.subscriptions.push(rec);
    delete ui.editSub;
    save(editing ? '套餐记录已更新。' : '套餐记录已添加。');
  });
  const row = (s: Subscription) => {
    const d = daysLeft(s.expiresAt, t);
    const st = subState(d);
    return h('article', { class: 'uc-item' },
      h('h3', {}, `${s.brandName} · ${s.planName} `, tag(s.archived ? '已归档' : SUB_STATE_LABEL[st], st === 'due7' || st === 'expired' ? 'warn' : st === 'active' ? 'ok' : ''), ' ', tag(s.role === 'backup' ? '备用' : '主用')),
      h('dl', { class: 'uc-kv' },
        h('dt', {}, '实际购买价格'), h('dd', {}, `${money(s.priceFen)} / ${CYCLES.find((c) => c[0] === String(s.cycleMonths))?.[1] ?? `${s.cycleMonths} 个月`}`),
        h('dt', {}, '购买 → 到期'), h('dd', {}, `${s.purchasedAt} → ${s.expiresAt || '未填'}`),
        h('dt', {}, '剩余使用天数'), h('dd', {}, d === null ? '未填到期日' : d < 0 ? `已到期 ${-d} 天` : `${d} 天`),
        h('dt', {}, '每月流量'), h('dd', {}, s.monthlyGB ? `${s.monthlyGB}GB` : '未填'),
        h('dt', {}, '计划续费'), h('dd', {}, s.renew ? '是' : '否'),
        s.note ? h('dt', {}, '备注') : null, s.note ? h('dd', {}, s.note) : null,
      ),
      h('div', { class: 'uc-actions' },
        btn('修改', () => {
          ui.editSub = s.id;
          render();
          document.querySelector('.uc-form')?.scrollIntoView({ block: 'start' });
        }, 'uc-btn ghost'),
        btn(s.archived ? '恢复' : '归档', () => {
          s.archived = !s.archived;
          save(s.archived ? '已归档到历史套餐。' : '已恢复为当前套餐。');
        }, 'uc-btn ghost'),
        btn('删除', () => {
          if (!confirm(`确定删除“${s.brandName} · ${s.planName}”这条记录吗？此操作无法撤销。`)) return;
          S.subscriptions = S.subscriptions.filter((x) => x.id !== s.id);
          save('记录已删除。');
        }, 'uc-btn danger'),
      ),
    );
  };
  const cur = S.subscriptions.filter((s) => !s.archived);
  const old = S.subscriptions.filter((s) => s.archived);
  return [
    card(editing ? '修改套餐记录' : '新增套餐记录', form),
    card(`当前套餐（${cur.length}）`, cur.length ? h('div', { class: 'uc-items' }, ...cur.map(row)) : empty('还没有记录任何套餐。')),
    card(`历史套餐归档（${old.length}）`, old.length ? h('div', { class: 'uc-items' }, ...old.map(row)) : empty('没有已归档的套餐。')),
    h('p', { class: 'uc-note' }, '这里的全部内容都是你手动填写的记录，剩余天数由到期日期推算。本站无法读取任何机场后台的实时剩余流量或账户状态。'),
  ];
}

// ============ 4. 个人预算规划 ============
function pageBudget(): Child[] {
  const b = S.budget;
  const v = (f: number | null) => (f === null ? '' : formatFen(f, { symbol: false }));
  const form = h('form', { class: 'uc-form', novalidate: true },
    field('每月网络预算（元）', input('monthly', v(b.monthlyFen ?? S.settings.defaultBudgetFen), { inputmode: 'decimal' })),
    field('年度网络预算（元）', input('annual', v(b.annualFen), { inputmode: 'decimal' })),
    field('每月预计使用流量（GB）', input('gb', b.monthlyGB ? String(b.monthlyGB) : '', { inputmode: 'decimal' })),
    field('备用机场预算（元/月）', input('backup', v(b.backupFen), { inputmode: 'decimal' })),
    field('偏好的付款周期', select('cycle', [['any', '不限'], ['monthly', '月付'], ['annual', '年付']], b.cyclePref)),
    h('div', { class: 'uc-actions' }, h('button', { type: 'submit', class: 'uc-btn' }, '保存并计算')),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const m = optYuan(fd.get('monthly'));
    const a = optYuan(fd.get('annual'));
    const bk = optYuan(fd.get('backup'));
    const gb = optNum(fd.get('gb'));
    if (m === 'bad' || a === 'bad' || bk === 'bad') return fail('金额须为不小于 0 的数字，最多两位小数；不填请留空。');
    if (gb === 'bad') return fail('流量须为大于 0 的数字，或留空。');
    S.budget = { monthlyFen: m, annualFen: a, backupFen: bk, monthlyGB: gb, cyclePref: fd.get('cycle') as 'any' | 'monthly' | 'annual' };
    save('预算已保存。');
  });
  const sum = budgetSummary(S, today());
  const ref = budgetReferencePlans(D.plans, b);
  const total = sum.mainFen + sum.backupFen;
  const pct = (n: number) => (total === 0 ? '—' : `${Math.round((n / total) * 100)}%`);
  const remain = (n: number | null) => (n === null ? '未设置预算' : n >= 0 ? `剩余 ${money(n)}` : `超出 ${money(-n)}`);
  const favIds = S.favorites.map((f) => f.brandId);
  const diffs = cycleDifferences(D.plans).filter((d) => (favIds.length ? favIds.includes(d.brandId) : true)).slice(0, 10);
  const planRows = (list: Plan[], annual: boolean) => list.map((p) => [link(brandName(p.brandId), `/brands/${p.brandId}/`), p.name + (p.limited ? '（限时档）' : ''), trafficText(p), annual ? `${money(p.priceFen)} 一次付清` : money(p.priceFen), annual ? `${money(annualPerMonthFen(p.priceFen))}（仅换算）` : '—']);
  return [
    card('预算设置', form),
    card('当前支出（来自你记录的套餐）',
      h('dl', { class: 'uc-kv' },
        h('dt', {}, '当前每月折算支出'), h('dd', {}, `${money(sum.monthlyEqFen)}（${sum.activeCount} 个有效套餐）`),
        h('dt', {}, '当前年度预计支出'), h('dd', {}, money(sum.annualFen)),
        h('dt', {}, '每月预算'), h('dd', {}, remain(sum.remainMonthlyFen)),
        h('dt', {}, '年度预算'), h('dd', {}, remain(sum.remainAnnualFen)),
        h('dt', {}, '主用 / 备用支出比例'), h('dd', {}, `主用 ${money(sum.mainFen)}（${pct(sum.mainFen)}） / 备用 ${money(sum.backupFen)}（${pct(sum.backupFen)}）`),
        h('dt', {}, '备用预算'), h('dd', {}, remain(sum.backupRemainFen)),
        h('dt', {}, '一次性流量包支出'), h('dd', {}, `${money(sum.oneTimeFen)}（单列，不折算为月付）`),
      ),
      h('p', { class: 'uc-sub' }, '折算支出 = 实际购买价格 ÷ 付款周期月数，只用于对照预算；年付、多年付实际是一次付清。已到期与已归档的套餐不计入。'),
    ),
    card('符合预算的参考套餐',
      ref.monthly.length ? table(['品牌', '套餐', '每月流量', '月付标价', '折合每月'], planRows(ref.monthly, false), '月付：单月标价不超过每月预算（历史公开档案标价，未叠加优惠码）') : empty(b.monthlyFen === null ? '填写每月预算后显示月付参考套餐。' : '没有符合每月预算与流量条件的月付套餐。'),
      ref.annual.length ? table(['品牌', '套餐', '每月流量', '年付总额', '折合每月'], planRows(ref.annual, true), '年付：一次付清的总额不超过年度预算。折合每月只是换算，不是月付价格') : empty(b.annualFen === null ? '填写年度预算后显示年付参考套餐。' : '没有符合年度预算与流量条件的年付套餐。'),
    ),
    card('不同付款周期的费用差异', diffs.length ? table(['品牌', '套餐', '月付 × 12', '年付一次付清', '差额'], diffs.map((d) => [link(brandName(d.brandId), `/brands/${d.brandId}/`), d.name, money(d.twelveMonthsFen), money(d.annualFen), d.diffFen >= 0 ? `年付少 ${money(d.diffFen)}` : `年付多 ${money(-d.diffFen)}`]), favIds.length ? '仅显示你收藏的品牌中同时有月付与年付标价的套餐' : '同时有月付与年付标价的套餐（前 10 条）') : empty('你收藏的品牌中没有同时列出月付与年付标价的套餐。'), h('p', { class: 'uc-sub' }, '差额是标价之差。年付需要预付全年费用并承担服务变化的风险，价格更低不等于更合适。')),
  ];
}

// ============ 5. 我的机场对比 ============
function pageCompare(): Child[] {
  const mkForm = (scheme?: { id: string; name: string; brandIds: string[] }) => {
    const form = h('form', { class: 'uc-form', novalidate: true },
      field('方案名称', input('name', scheme?.name ?? '', { maxlength: '30', placeholder: '例如：年付候选' })),
      h('div', { class: 'uc-field wide' }, h('span', { class: 'uc-label' }, '选择 2–5 家品牌'), checks('brands', brandOptions(), scheme?.brandIds ?? [])),
      h('div', { class: 'uc-actions' }, h('button', { type: 'submit', class: 'uc-btn' }, scheme ? '保存方案' : '创建对比方案'), scheme ? btn('取消', () => {
        delete ui.editCmp;
        render();
      }, 'uc-btn ghost') : null),
    );
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const ids = fd.getAll('brands').map(String);
      const name = String(fd.get('name')).trim() || `对比方案 ${S.compares.length + (scheme ? 0 : 1)}`;
      if (ids.length < 2 || ids.length > 5) return fail('每个方案需要选择 2 至 5 家品牌。');
      if (scheme) Object.assign(scheme, { name, brandIds: ids });
      else S.compares.push({ id: uid(), name, brandIds: ids });
      delete ui.editCmp;
      save(scheme ? '方案已保存。' : '对比方案已创建。');
    });
    return form;
  };
  const view = (sc: { id: string; name: string; brandIds: string[] }) => {
    const bs = sc.brandIds.map((id) => brand(id)).filter((b) => b !== undefined);
    const evOf = (id: string) => D.evidence.filter((e) => e.brandId === id);
    const riskOf = (id: string) => D.risks.filter((r) => r.brandId === id);
    const planName = (id: string | null) => {
      const p = D.plans.find((x) => x.id === id);
      return p ? `（${p.name}，${trafficText(p)}）` : '';
    };
    const rows: [string, (b: (typeof bs)[number]) => Child][] = [
      ['月付价格（最低记录）', (b) => (b.minMonthlyFen === null ? '—' : `${money(b.minMonthlyFen)}${planName(b.minMonthlyId)}`)],
      ['年付价格（最低记录）', (b) => (b.minAnnualFen === null ? '—' : `${money(b.minAnnualFen)} 一次付清${planName(b.minAnnualId)}`)],
      ['年付折月价格', (b) => (b.minAnnualFen === null ? '—' : `${money(annualPerMonthFen(b.minAnnualFen))}（仅换算）`)],
      ['套餐流量范围', (b) => {
        const g = plansOf(b.id).filter((p) => p.trafficScope === 'monthly' && p.trafficGB !== null).map((p) => p.trafficGB!);
        return g.length ? `每月 ${Math.min(...g)}–${Math.max(...g)}GB` : '—';
      }],
      ['线路类型', (b) => b.lineText || '资料未确认'],
      ['节点覆盖地区', (b) => b.regionText || '资料未确认'],
      ['设备兼容性', (b) => b.deviceText || '资料未确认'],
      ['第三方订阅规则', (b) => `${b.subLabel}：${b.subQuote}`],
      ['优惠码', (b) => `${b.coupon.code}（${b.coupon.rate ? '8 折，用户确认；适用套餐未确认' : '折扣比例未确认'}）`],
      ['历史测试数据', (b) => (evOf(b.id).length ? evOf(b.id).map((e) => e.conditions).join(' ') : '未收录')],
      ['品牌定位', (b) => b.positioning],
      ['风险及购买注意事项', (b) => (riskOf(b.id).length ? riskOf(b.id).map((r) => `【${r.topic}】${r.text}`).join(' ') : '尚未收录相关事件（不代表没有风险）')],
    ];
    const rename = input('rename', sc.name, { maxlength: '30', 'aria-label': '方案名称' });
    rename.addEventListener('change', () => {
      sc.name = rename.value.trim() || sc.name;
      save('方案已重命名。');
    });
    return card(null,
      h('div', { class: 'uc-row' }, field('方案名称（可直接修改）', rename)),
      table(['对比项', ...bs.map((b) => b.name)], rows.map(([label, fn]) => [label, ...bs.map((b) => fn(b))]), '数据来自公开资料库；列的先后与编辑展示顺序都不代表性能排名'),
      h('div', { class: 'uc-actions' },
        btn('编辑品牌', () => {
          ui.editCmp = sc.id;
          render();
        }, 'uc-btn ghost'),
        btn('删除方案', () => {
          if (!confirm(`确定删除对比方案“${sc.name}”吗？`)) return;
          S.compares = S.compares.filter((x) => x.id !== sc.id);
          save('方案已删除。');
        }, 'uc-btn danger'),
      ),
    );
  };
  const editing = S.compares.find((c) => c.id === ui.editCmp);
  return [
    card(editing ? `编辑方案：${editing.name}` : '新建对比方案', mkForm(editing)),
    S.compares.length === 0 ? card(null, empty('还没有保存任何对比方案。')) : null,
    ...S.compares.filter((c) => c.id !== ui.editCmp).map((sc) => (sc.brandIds.length >= 2 ? view(sc) : card(sc.name, empty(`这个方案目前只有 ${sc.brandIds.length} 家，至少需要 2 家才能对比。`), h('div', { class: 'uc-actions' }, btn('编辑品牌', () => {
      ui.editCmp = sc.id;
      render();
    }, 'uc-btn ghost'), btn('删除方案', () => {
      S.compares = S.compares.filter((x) => x.id !== sc.id);
      save('方案已删除。');
    }, 'uc-btn danger'))))),
  ];
}

// ============ 6. 我的优惠宝典 ============
function pageCoupons(): Child[] {
  const only = ui.cOnly === '1';
  const list = D.brands.filter((b) => !only || S.couponFavs.some((f) => f.brandId === b.id));
  const toggle = h('label', { class: 'uc-check' }, h('input', { type: 'checkbox', checked: only }), ' 只看已收藏');
  toggle.querySelector('input')!.addEventListener('change', (e) => {
    ui.cOnly = (e.target as HTMLInputElement).checked ? '1' : '0';
    render();
  });
  return [
    card(`优惠码资料（已收藏 ${S.couponFavs.length} 个）`, toggle,
      list.length === 0 ? empty('还没有收藏任何优惠码。') : h('div', { class: 'uc-items two' }, ...list.map((b) => {
        const fav = S.couponFavs.some((f) => f.brandId === b.id);
        return h('article', { class: 'uc-item' },
          h('h3', {}, b.name, ' ', tag(b.coupon.rate ? '8 折 · 用户确认' : '折扣比例未确认', b.coupon.rate ? 'ok' : 'warn')),
          h('p', { class: 'uc-code' }, h('code', {}, b.coupon.code)),
          h('dl', { class: 'uc-kv' },
            h('dt', {}, '已知折扣比例'), h('dd', {}, b.coupon.rate ? '8 折（站点所有者确认，本站未独立验券）' : '未确认（公开参考新人 9 折，未验券）'),
            h('dt', {}, '适用套餐说明'), h('dd', {}, b.coupon.exclusions.length ? `历史记录：${b.coupon.exclusions.join('、')}不适用；当前范围未复核` : '适用套餐、周期及叠加条件未确认，以结算页为准'),
            h('dt', {}, '历史价格参考'), h('dd', {}, `最低记录月付 ${money(b.minMonthlyFen)}；最低记录年付 ${money(b.minAnnualFen)}（均为未叠加优惠的标价）`),
            h('dt', {}, '资料更新时间'), h('dd', {}, D.dataDate),
          ),
          h('div', { class: 'uc-actions' },
            btn('复制优惠码', async () => {
              try {
                await navigator.clipboard.writeText(b.coupon.code);
                flashMsg = { text: `已复制 ${b.name} 的优惠码 ${b.coupon.code}。`, kind: 'ok' };
              } catch {
                flashMsg = { text: `浏览器未允许自动复制，请手动选择优惠码：${b.coupon.code}`, kind: 'err' };
              }
              render();
            }),
            btn(fav ? '★ 已收藏' : '☆ 收藏', () => {
              S.couponFavs = fav ? S.couponFavs.filter((f) => f.brandId !== b.id) : [...S.couponFavs, { brandId: b.id, code: b.coupon.code }];
              save(fav ? '已取消收藏。' : `已收藏 ${b.name} 的优惠码。`);
            }, 'uc-btn ghost', { 'aria-pressed': String(fav) }),
            link('品牌详情', `/brands/${b.id}/`, 'uc-btn ghost'),
            b.affiliateUrl ? h('a', { class: 'uc-btn ghost', href: b.affiliateUrl, target: '_blank', rel: 'sponsored nofollow noopener' }, `前往${b.shortName} ↗`) : tag('入口待核实', 'warn'),
          ),
        );
      })),
    ),
    h('p', { class: 'uc-note' }, '优惠码与公开品牌页读取同一份资料。本站没有任何优惠码的有效期或验券结果；“前往”为推广链接（rel="sponsored"），本站可能获得佣金。'),
  ];
}

// ============ 7. 价格关注中心 ============
function pagePriceWatch(): Child[] {
  const bSel = select('b', brandOptions(), ui.pwBrand ?? D.brands[0]!.id);
  const pSel = select('p', plansOf(bSel.value).map((p): [string, string] => [p.id, planLabel(p)]));
  bSel.addEventListener('change', () => {
    ui.pwBrand = bSel.value;
    render();
  });
  const rows = S.priceWatch.map((w) => {
    const p = D.plans.find((x) => x.id === w.planId);
    if (!p) return [`套餐 ${w.planId}`, '该套餐已不在当前资料库中', '—', '—', '—', '—', btn('移除', () => {
      S.priceWatch = S.priceWatch.filter((x) => x.planId !== w.planId);
      save();
    }, 'uc-btn danger')];
    const diff = p.priceFen - w.baselineFen;
    return [
      h('span', {}, link(brandName(p.brandId), `/brands/${p.brandId}/`), ` · ${p.name} · ${p.cycleLabel}`),
      `${money(p.priceFen)}${p.priceStatus === 'starting-from' ? ' 起' : ''}`,
      `${money(p.priceFen)}（资料库仅一期记录）`,
      `${money(w.baselineFen)}（你于 ${w.addedAt} 关注时）`,
      p.cycleMonths === 12 ? `${money(annualPerMonthFen(p.priceFen))}（仅换算）` : '—',
      diff === 0 ? '无变化' : `${diff > 0 ? '+' : '−'}${money(Math.abs(diff))}`,
      btn('取消关注', () => {
        S.priceWatch = S.priceWatch.filter((x) => x.planId !== w.planId);
        save('已取消关注。');
      }, 'uc-btn danger'),
    ];
  });
  return [
    card('关注套餐', h('div', { class: 'uc-row' }, field('品牌', bSel), field('套餐与周期', pSel), btn('关注', () => {
      const p = D.plans.find((x) => x.id === pSel.value);
      if (!p) return;
      if (S.priceWatch.some((w) => w.planId === p.id)) return fail('这个套餐已在关注列表中。');
      S.priceWatch.push({ planId: p.id, baselineFen: p.priceFen, baselineDate: D.dataDate, addedAt: today() });
      save(`已关注 ${brandName(p.brandId)} · ${p.name}。`);
    }))),
    card(`已关注 ${S.priceWatch.length} 个套餐`, rows.length ? table(['套餐', '当前数据库参考价格', '历史最低记录价格', '上一次价格记录', '年付折算月价', '价格变化金额', '操作'], rows, `价格资料更新时间：${D.dataDate}`) : empty('还没有关注任何套餐。')),
    h('p', { class: 'uc-note' }, '资料库目前只有一期价格记录，因此不生成趋势图，“历史最低”即当前记录。“上一次价格记录”是你点击关注时的参考价；之后资料库更新、价格发生真实变化时，这里和消息中心才会显示差额。'),
  ];
}

// ============ 8. 个人需求档案 ============
function pageProfile(): Child[] {
  const n = S.needs;
  const form = h('form', { class: 'uc-form', novalidate: true },
    field('每月预算（元）', input('budget', n.budgetFen === null ? '' : formatFen(n.budgetFen, { symbol: false }), { inputmode: 'decimal' })),
    field('每月使用流量（GB）', input('gb', n.gb ? String(n.gb) : '', { inputmode: 'decimal' })),
    h('div', { class: 'uc-field wide' }, h('span', { class: 'uc-label' }, '主要用途'), checks('uses', [['office', '日常办公'], ['study', '学习'], ['video', '影音'], ['game', '游戏']], n.uses)),
    h('div', { class: 'uc-field wide' }, h('span', { class: 'uc-label' }, '常用设备'), checks('devices', [['windows', 'Windows'], ['mac', 'macOS'], ['android', 'Android'], ['ios', 'iPhone / iPad'], ['router', '路由器']], n.devices.length ? n.devices : S.settings.devices)),
    field('偏好客户端', select('client', [['official', '官方客户端即可'], ['clash', 'Clash 系'], ['shadowrocket', '小火箭 Shadowrocket'], ['v2rayn', 'v2rayN / v2rayNG']], n.client)),
    field('偏好线路类型', select('line', [['any', '不限'], ...LINE_TOKENS.map((l): [string, string] => [l, l])], n.line)),
    field('偏好节点地区', select('region', [['any', '不限'], ...Object.keys(REGION_TOKENS).map((r): [string, string] => [r, r])], n.region)),
    field('付款偏好', select('cycle', [['any', '月付年付都看'], ['monthly', '月付'], ['annual', '年付']], n.cyclePref)),
    field('主用或备用', select('role', [['main', '主用机场'], ['backup', '备用机场（含一次性流量包）']], n.role)),
    h('div', { class: 'uc-actions' }, h('button', { type: 'submit', class: 'uc-btn' }, '保存并匹配')),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const b = optYuan(fd.get('budget'));
    const gb = optNum(fd.get('gb'));
    if (b === 'bad') return fail('预算须为不小于 0 的金额，或留空。');
    if (gb === 'bad') return fail('流量须为大于 0 的数字，或留空。');
    S.needs = { budgetFen: b, gb, uses: fd.getAll('uses').map(String), devices: fd.getAll('devices').map(String), client: String(fd.get('client')), line: String(fd.get('line')), region: String(fd.get('region')), cyclePref: fd.get('cycle') as 'any' | 'monthly' | 'annual', role: fd.get('role') === 'backup' ? 'backup' : 'main' };
    ui.matched = '1';
    save('需求档案已保存。');
  });
  const res = matchNeeds(S.needs, D.plans, D.brands, D.ctx);
  return [
    card('我的使用偏好', form),
    card(`规则匹配结果（${res.length}）`,
      h('p', { class: 'uc-sub' }, '按你填写的条件在现有套餐库中逐条筛选，按标价（选了影音则按每 GB 标价）升序排列，与编辑展示顺序无关。未知信息不视为满足。'),
      res.length === 0 ? empty('没有同时满足全部条件的套餐。可以放宽预算、流量、线路或客户端条件。') : h('div', { class: 'uc-items' }, ...res.map((m) => h('article', { class: 'uc-item' },
        h('h3', {}, link(m.brand.name, `/brands/${m.brand.id}/`), ` · ${m.plan.name} · ${m.plan.cycleLabel} `, tag(`${money(m.plan.priceFen)}`)),
        h('p', { class: 'uc-sub' }, `流量：${trafficText(m.plan)}`),
        h('p', {}, h('strong', {}, '符合条件：')), h('ul', {}, ...m.reasons.map((r) => h('li', {}, r))),
        m.gaps.length ? h('p', {}, h('strong', {}, '资料缺口：')) : null, m.gaps.length ? h('ul', { class: 'uc-gaps' }, ...m.gaps.map((r) => h('li', {}, r))) : null,
      ))),
    ),
  ];
}

// ============ 9. 机场选购清单 ============
const DEFAULT_CHECKS: [string, string][] = [
  ['budget', '是否符合个人预算'], ['traffic', '流量是否符合使用需求'], ['device', '是否支持所需设备'], ['client', '是否支持所需客户端'], ['sub', '是否提供所需订阅方式'],
  ['region', '是否包含所需节点地区'], ['line', '是否了解线路类型'], ['evidence', '是否查看历史测试资料'], ['devices-limit', '是否了解设备数量限制'], ['renew', '是否了解套餐续费规则'],
  ['refund', '是否了解退款政策'], ['coupon', '是否核对优惠码适用条件'], ['pay', '是否确认实际付款金额'], ['limits', '是否了解品牌资料局限'], ['short', '是否考虑短周期购买或备用方案'],
];
function pageChecklist(): Child[] {
  const nameIn = input('name', '', { maxlength: '30', placeholder: '例如：灵动云年付前核对' });
  const bSel = select('brand', [['', '不关联品牌'], ...brandOptions()]);
  return [
    card('新建清单', h('div', { class: 'uc-row' }, field('清单名称', nameIn), field('关联品牌', bSel), btn('创建', () => {
      S.checklists.push({ id: uid(), name: nameIn.value.trim() || (bSel.value ? `${brandName(bSel.value)}购买清单` : `购买清单 ${S.checklists.length + 1}`), brandId: bSel.value || null, checked: [], custom: [] });
      save('清单已创建。');
    }))),
    S.checklists.length === 0 ? card(null, empty('还没有清单。创建后会带上 15 项默认检查项目，可以再添加自己的项目。')) : null,
    ...S.checklists.map((cl) => {
      const items: [string, string][] = [...DEFAULT_CHECKS, ...cl.custom.map((c): [string, string] => [c.id, c.text])];
      const done = items.filter(([id]) => cl.checked.includes(id)).length;
      const add = input('custom', '', { maxlength: '60', placeholder: '新增一条检查项目', 'aria-label': '新增检查项目' });
      return card(cl.name,
        h('p', { class: 'uc-sub' }, cl.brandId ? h('span', {}, '关联品牌：', link(brandName(cl.brandId), `/brands/${cl.brandId}/`), '。') : '未关联品牌。', ` 已完成 ${done} / ${items.length}（${Math.round((done / items.length) * 100)}%）。完成比例只反映你勾选了多少项，不是品牌安全评分。`),
        h('progress', { max: String(items.length), value: String(done), 'aria-label': `${cl.name}完成进度` }),
        h('ul', { class: 'uc-checklist' }, ...items.map(([id, text]) => {
          const cb = h('input', { type: 'checkbox', checked: cl.checked.includes(id) });
          cb.addEventListener('change', () => {
            cl.checked = cb.checked ? [...cl.checked, id] : cl.checked.filter((x) => x !== id);
            save();
          });
          const custom = cl.custom.some((c) => c.id === id);
          return h('li', {}, h('label', {}, cb, ` ${text}`), custom ? btn('删除', () => {
            cl.custom = cl.custom.filter((c) => c.id !== id);
            cl.checked = cl.checked.filter((x) => x !== id);
            save();
          }, 'uc-btn danger small', { 'aria-label': `删除检查项目：${text}` }) : null);
        })),
        h('div', { class: 'uc-row' }, field('新增检查项目', add), btn('添加', () => {
          const text = add.value.trim();
          if (!text) return fail('请先填写检查项目内容。');
          cl.custom.push({ id: `c-${uid()}`, text });
          save('已添加检查项目。');
        }, 'uc-btn ghost')),
        h('div', { class: 'uc-actions' }, btn('删除清单', () => {
          if (!confirm(`确定删除清单“${cl.name}”吗？`)) return;
          S.checklists = S.checklists.filter((x) => x.id !== cl.id);
          save('清单已删除。');
        }, 'uc-btn danger')),
      );
    }),
  ];
}

// ============ 10. 知识宝典收藏 ============
function pageBookmarks(): Child[] {
  const rest = D.articles.filter((a) => !S.bookmarks.some((b) => b.url === a.url));
  const addSel = select('a', rest.map((a): [string, string] => [a.url, a.title]));
  const groups = D.bookmarkCategories.map((c) => ({ c, items: S.bookmarks.filter((b) => b.category === c) }));
  return [
    card('添加收藏', rest.length ? h('div', { class: 'uc-row' }, field('文章', addSel), btn('收藏', () => {
      const a = D.articles.find((x) => x.url === addSel.value)!;
      S.bookmarks.push({ url: a.url, category: a.category, addedAt: today() });
      save('已收藏。');
    })) : empty('全部文章都已收藏。'), h('p', { class: 'uc-sub' }, '在任意文章标题下方点“收藏本文”也会出现在这里；收藏只保存文章地址，不复制文章内容。')),
    S.bookmarks.length === 0 ? card(null, empty('还没有收藏任何文章。')) : null,
    ...groups.filter((g) => g.items.length).map((g) => card(`${g.c}（${g.items.length}）`, h('div', { class: 'uc-items' }, ...g.items.map((bm) => {
      const a = D.articles.find((x) => x.url === bm.url);
      const cat = select('cat', D.bookmarkCategories.map((c): [string, string] => [c, c]), bm.category);
      cat.addEventListener('change', () => {
        bm.category = cat.value;
        save('分类已更新。');
      });
      return h('article', { class: 'uc-item' },
        h('h3', {}, a ? link(a.title, a.url) : `${bm.url}（文章已不存在）`),
        a ? h('p', { class: 'uc-sub' }, a.summary) : null,
        h('div', { class: 'uc-row' }, field('分类', cat)),
        h('div', { class: 'uc-actions' }, btn('取消收藏', () => {
          S.bookmarks = S.bookmarks.filter((x) => x.url !== bm.url);
          save('已取消收藏。');
        }, 'uc-btn danger')),
      );
    })))),
  ];
}

// ============ 11. 个人学习路线 ============
function pageLearning(): Child[] {
  const all = D.stages.flatMap((s) => s.urls);
  const done = all.filter((u) => S.learning.includes(u)).length;
  const next = all.find((u) => !S.learning.includes(u));
  const title = (u: string) => D.articles.find((a) => a.url === u)?.title ?? u;
  return [
    card('总进度', h('p', {}, `已学习 ${done} / ${all.length} 篇（${Math.round((done / all.length) * 100)}%）。进度按你标记为“已学习”的文章数量计算。`), h('progress', { max: String(all.length), value: String(done), 'aria-label': '总学习进度' }), next ? h('div', { class: 'uc-actions' }, link(`继续学习：${title(next)}`, next, 'uc-btn')) : h('p', {}, '六个阶段的文章都已标记为已学习。')),
    ...D.stages.map((st) => {
      const n = st.urls.filter((u) => S.learning.includes(u)).length;
      return card(`${st.title}（${n}/${st.urls.length}）`, h('ul', { class: 'uc-checklist' }, ...st.urls.map((u) => {
        const ok = S.learning.includes(u);
        return h('li', {}, h('span', {}, ok ? tag('已学习', 'ok') : tag('未学习'), ' ', link(title(u), u)), btn(ok ? '重新学习' : '标记已学习', () => {
          S.learning = ok ? S.learning.filter((x) => x !== u) : [...S.learning, u];
          save();
        }, 'uc-btn ghost small', { 'aria-label': `${ok ? '重新学习' : '标记已学习'}：${title(u)}` }));
      })));
    }),
  ];
}

// ============ 12. 风险关注中心 ============
function pageRisk(): Child[] {
  const rest = D.brands.filter((b) => !S.riskWatch.some((r) => r.brandId === b.id));
  const sel = select('b', rest.map((b): [string, string] => [b.id, b.name]));
  const count = (id: string) => D.risks.filter((r) => r.brandId === id).length;
  return [
    card('关注品牌', rest.length ? h('div', { class: 'uc-row' }, field('品牌', sel), btn('关注', () => {
      S.riskWatch.push({ brandId: sel.value, topics: [...D.riskTopics], seenCount: count(sel.value) });
      save(`已关注 ${brandName(sel.value)}。`);
    })) : empty('20 家品牌已全部关注。')),
    S.riskWatch.length === 0 ? card(null, empty('还没有关注任何品牌。')) : null,
    ...S.riskWatch.map((rw) => {
      const b = brand(rw.brandId);
      if (!b) return null;
      return card(b.name,
        h('div', { class: 'uc-items' }, ...D.riskTopics.map((topic) => {
          const on = rw.topics.includes(topic);
          const items = D.risks.filter((r) => r.brandId === b.id && r.topic === topic);
          const cb = h('input', { type: 'checkbox', checked: on });
          cb.addEventListener('change', () => {
            rw.topics = cb.checked ? [...rw.topics, topic] : rw.topics.filter((x) => x !== topic);
            save();
          });
          return h('article', { class: 'uc-item' },
            h('h3', {}, h('label', {}, cb, ` ${topic}`), ' ', on ? tag(`${items.length} 条记录`, items.length ? 'warn' : '') : tag('未关注')),
            !on ? null : items.length ? h('ul', {}, ...items.map((r) => h('li', {}, r.text, h('small', {}, `（依据：${r.basis}）`)))) : h('p', { class: 'uc-sub' }, '尚未收录相关事件。这只表示资料库里没有记录，不代表没有风险。'),
          );
        })),
        h('div', { class: 'uc-actions' }, link('品牌档案', `/brands/${b.id}/`, 'uc-btn ghost'), btn('取消关注', () => {
          S.riskWatch = S.riskWatch.filter((x) => x.brandId !== b.id);
          save('已取消关注。');
        }, 'uc-btn danger')),
      );
    }),
    h('p', { class: 'uc-note' }, '这里的每一条都摘自现有资料库（套餐注意事项、订阅说法、第三方测试的超时/异常计数、链接警示）。本站目前没有线路维护公告与服务公告的资料来源，这两类会一直显示“尚未收录”。'),
  ];
}

// ============ 13. 历史浏览记录 ============
function pageHistory(): Child[] {
  return [
    card(`最近浏览（${S.history.length}）`,
      !S.settings.historyEnabled ? h('p', { class: 'uc-sub' }, '浏览记录当前已关闭，不会新增记录。可在个人资料设置中重新开启。') : null,
      S.history.length === 0 ? empty('还没有浏览记录。只记录本站的品牌档案、套餐页、选购指南与文章，不追踪你访问的其他网站。') : h('ul', { class: 'uc-checklist' }, ...S.history.map((x) => h('li', {},
        h('span', {}, tag(x.type), ' ', link(x.title, x.url), h('small', {}, ` ${x.at.slice(0, 10)}`)),
        h('span', { class: 'uc-actions' }, link('继续阅读', x.url, 'uc-btn ghost small'), btn('删除', () => {
          S.history = S.history.filter((y) => y.url !== x.url);
          save();
        }, 'uc-btn danger small', { 'aria-label': `删除记录：${x.title}` })),
      ))),
      S.history.length ? h('div', { class: 'uc-actions' }, btn('清空全部记录', () => {
        if (!confirm('确定清空全部浏览记录吗？')) return;
        S.history = [];
        save('浏览记录已清空。');
      }, 'uc-btn danger')) : null,
    ),
  ];
}

// ============ 14. 消息与提醒 ============
function notices(): Notice[] {
  return buildNotifications(S, {
    today: today(), dataHash: D.dataHash, dataDate: D.dataDate, plans: D.plans,
    brandNames: Object.fromEntries(D.brands.map((b) => [b.id, b.name])), couponCodes: Object.fromEntries(D.brands.map((b) => [b.id, b.coupon.code])),
    riskCounts: Object.fromEntries(D.brands.map((b) => [b.id, D.risks.filter((r) => r.brandId === b.id).length])),
    articles: D.articles, changelog: D.changelog,
  });
}
function pageNotifications(): Child[] {
  const list = notices();
  const unread = list.filter((n) => !S.notifications.readIds.includes(n.id));
  return [
    card(`消息（未读 ${unread.length} / 共 ${list.length}）`,
      unread.length ? h('div', { class: 'uc-actions' }, btn('全部标为已读', () => {
        S.notifications.readIds = [...new Set([...S.notifications.readIds, ...list.map((n) => n.id)])];
        save('已全部标为已读。');
      }, 'uc-btn ghost')) : null,
      list.length === 0 ? empty('暂无消息。') : h('div', { class: 'uc-items' }, ...list.map((n) => {
        const read = S.notifications.readIds.includes(n.id);
        return h('article', { class: `uc-item ${read ? 'read' : ''}` },
          h('h3', {}, tag(n.type, read ? '' : 'ok'), ' ', n.title),
          h('p', {}, n.body),
          h('div', { class: 'uc-actions' }, h('small', {}, n.date), link('查看', n.href, 'uc-btn ghost small'), read ? null : btn('标为已读', () => {
            S.notifications.readIds.push(n.id);
            save();
          }, 'uc-btn ghost small')),
        );
      })),
    ),
    h('p', { class: 'uc-note' }, '本站没有后台服务：到期提醒与资料更新是在你打开页面时根据本机记录和当前资料库即时计算的，不会在你离线时推送通知。'),
  ];
}

// ============ 15. 个人资料设置 ============
function pageSettings(): Child[] {
  const st = S.settings;
  const form = h('form', { class: 'uc-form', novalidate: true },
    field('个人昵称', input('nickname', S.profile.nickname, { maxlength: '20', placeholder: '未命名访客' })),
    h('div', { class: 'uc-field wide' }, h('span', { class: 'uc-label' }, '默认头像颜色'), h('fieldset', { class: 'uc-checks' }, ...AVATARS.map((c, i) => h('label', {}, h('input', { type: 'radio', name: 'avatar', value: String(i), checked: S.profile.avatar === i }), h('span', { class: 'uc-swatch', style: `background:${c}`, 'aria-label': `头像颜色 ${i + 1}` }))))),
    h('div', { class: 'uc-field wide' }, h('span', { class: 'uc-label' }, '常用设备'), checks('devices', [['windows', 'Windows'], ['mac', 'macOS'], ['android', 'Android'], ['ios', 'iPhone / iPad'], ['router', '路由器']], st.devices)),
    h('div', { class: 'uc-field wide' }, h('span', { class: 'uc-label' }, '常用客户端'), checks('clients', [['official', '官方客户端'], ['clash', 'Clash 系'], ['shadowrocket', '小火箭'], ['v2rayn', 'v2rayN / v2rayNG']], st.clients)),
    field('默认每月预算（元）', input('budget', st.defaultBudgetFen === null ? '' : formatFen(st.defaultBudgetFen, { symbol: false }), { inputmode: 'decimal' }), '预算规划页未填写时作为初始值。'),
    field('价格排序偏好', select('sort', [['price', '按标价从低到高'], ['editor', '按编辑展示顺序']], st.priceSort)),
    h('label', { class: 'uc-check' }, h('input', { type: 'checkbox', name: 'compact', checked: st.compact }), ' 紧凑显示（减小卡片间距）'),
    h('label', { class: 'uc-check' }, h('input', { type: 'checkbox', name: 'history', checked: st.historyEnabled }), ' 记录本站浏览历史'),
    h('div', { class: 'uc-actions' }, h('button', { type: 'submit', class: 'uc-btn' }, '保存设置')),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const b = optYuan(fd.get('budget'));
    if (b === 'bad') return fail('默认预算须为不小于 0 的金额，或留空。');
    S.profile = { nickname: String(fd.get('nickname')).trim(), avatar: Number(fd.get('avatar') ?? 0) };
    S.settings = { ...st, devices: fd.getAll('devices').map(String), clients: fd.getAll('clients').map(String), defaultBudgetFen: b, priceSort: fd.get('sort') === 'editor' ? 'editor' : 'price', compact: fd.get('compact') === 'on', historyEnabled: fd.get('history') === 'on' };
    save('设置已保存。');
  });
  const file = h('input', { type: 'file', accept: 'application/json,.json', 'aria-label': '选择备份文件', id: 'uc-import' });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    if (f.size > 2_000_000) return fail('文件超过 2MB，不是有效的备份文件。');
    const res = validateImport(await f.text());
    if (!res.ok) return fail(`导入失败：${res.error}`);
    if (!confirm('导入会用备份内容覆盖当前浏览器里的全部个人数据，确定继续吗？')) return;
    S = res.data;
    save('备份已导入。');
  });
  const counts = `收藏 ${S.favorites.length} · 套餐 ${S.subscriptions.length} · 对比方案 ${S.compares.length} · 清单 ${S.checklists.length} · 文章收藏 ${S.bookmarks.length} · 浏览记录 ${S.history.length}`;
  return [
    card('个人资料与偏好', form),
    card('数据备份与恢复',
      h('p', { class: 'uc-sub' }, `当前数据：${counts}。存储版本 v${S.version}${storageOk ? '' : '；浏览器存储不可用，本次修改不会保留'}。`),
      h('div', { class: 'uc-actions' },
        btn('导出 JSON 备份', () => {
          const url = URL.createObjectURL(new Blob([exportJSON(S)], { type: 'application/json' }));
          const a = h('a', { href: url, download: `jichangbaodian-user-${today()}.json` });
          document.body.append(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          flashMsg = { text: '备份文件已生成并开始下载。', kind: 'ok' };
          render();
        }),
        h('label', { class: 'uc-btn ghost', for: 'uc-import' }, '导入 JSON 备份'), file,
      ),
      h('p', { class: 'uc-sub' }, '导入前会校验文件结构与版本；格式不对、版本过新或含链接/密码类内容的文件会被拒绝，不会覆盖现有数据。'),
    ),
    card('隐私与清空',
      h('p', { class: 'uc-sub' }, '全部个人数据只在本机浏览器，本站服务器没有副本。清除后无法恢复，建议先导出备份。'),
      h('div', { class: 'uc-actions' },
        btn('重置偏好设置', () => {
          if (!confirm('确定把昵称、头像与偏好设置恢复为默认值吗？收藏和套餐记录会保留。')) return;
          const d = defaultData();
          S.profile = d.profile;
          S.settings = d.settings;
          save('偏好设置已重置。');
        }, 'uc-btn ghost'),
        btn('清空全部个人数据', () => {
          if (!confirm('确定清空全部个人数据吗？收藏、套餐记录、清单、浏览记录等都会被删除，且无法恢复。')) return;
          S = defaultData();
          S.notifications.seenDataHash = D.dataHash;
          S.notifications.knownArticles = D.articles.map((a) => a.url);
          save('全部个人数据已清空。');
        }, 'uc-btn danger'),
      ),
    ),
  ];
}

const PAGES: Record<string, () => Child[]> = {
  home: pageHome, favorites: pageFavorites, subscriptions: pageSubscriptions, budget: pageBudget, compare: pageCompare, coupons: pageCoupons,
  'price-watch': pagePriceWatch, profile: pageProfile, checklist: pageChecklist, bookmarks: pageBookmarks, learning: pageLearning,
  'risk-watch': pageRisk, history: pageHistory, notifications: pageNotifications, settings: pageSettings,
};

function render() {
  paintShell();
  const kids = (PAGES[pageKey] ?? pageHome)();
  const flash = flashMsg ? h('p', { class: `uc-flash ${flashMsg.kind}`, role: flashMsg.kind === 'err' ? 'alert' : 'status' }, flashMsg.text) : null;
  flashMsg = null;
  root.replaceChildren(...[flash, ...kids].filter((k): k is Node => k instanceof Node));
}

async function init() {
  try {
    const res = await fetch('/user-data.json');
    if (!res.ok) throw new Error(String(res.status));
    D = (await res.json()) as UserPayload;
  } catch {
    root.replaceChildren(h('p', { class: 'uc-flash err', role: 'alert' }, '公共资料加载失败，请刷新页面重试。你的个人数据没有受到影响。'));
    return;
  }
  S = load();
  // 首次访问：把当前资料库状态记为基线，之后只有真实变化才会产生消息
  let dirty = false;
  if (S.notifications.seenDataHash === null) {
    S.notifications.seenDataHash = D.dataHash;
    dirty = true;
  }
  if (S.notifications.knownArticles === null) {
    S.notifications.knownArticles = D.articles.map((a) => a.url);
    dirty = true;
  }
  if (dirty) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(S));
    } catch {
      storageOk = false;
    }
  }
  render();
  document.documentElement.dataset.userReady = '1';
}
void init();

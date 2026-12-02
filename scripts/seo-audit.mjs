// 构建产物 SEO / 数据审计。遍历 dist/ 全部 HTML，输出 reports/seo-audit.json，存在失败项时退出码为 1。
// 只检查本地构建产物；外部链接可达性、线上跳转与真实收录不在本脚本范围内（未验证）。
import { readFileSync, readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const ORIGIN = 'https://jichangbaodian.blog';
if (!existsSync(DIST)) {
  console.error('未找到 dist/，请先 npm run build');
  process.exit(1);
}
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const urlOf = (f) => {
  const rel = relative(DIST, f).split(sep).join('/');
  return rel === 'index.html' ? '/' : rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
};
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
const textOf = (html) => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const squash = (s) => s.replace(/\s+/g, '');
const attr = (tag, name) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1];

const failures = [];
const warnings = [];
const fail = (url, msg) => failures.push({ url, msg });
const warn = (url, msg) => warnings.push({ url, msg });

const pages = htmlFiles.map((f) => {
  const html = readFileSync(f, 'utf8');
  const main = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? '';
  return {
    file: f,
    url: urlOf(f),
    html,
    main,
    title: decode(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? ''),
    description: decode(/<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? ''),
    canonical: /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1] ?? null,
    noindex: /<meta name="robots" content="[^"]*noindex/.test(html),
    h1: [...html.matchAll(/<h1[\s>]/g)].length,
    lang: /<html lang="([^"]+)"/.exec(html)?.[1],
    text: textOf(main),
  };
});
const byUrl = new Map(pages.map((p) => [p.url, p]));
const indexable = pages.filter((p) => !p.noindex);

// 1. 基础标签
for (const p of pages) {
  if (!p.title) fail(p.url, '缺少 title');
  if (!p.description) fail(p.url, '缺少 description');
  if (p.h1 !== 1) fail(p.url, `H1 数量为 ${p.h1}`);
  if (p.lang !== 'zh-CN') fail(p.url, `lang=${p.lang}`);
  if (p.noindex) {
    if (p.canonical) warn(p.url, 'noindex 页面同时带 canonical');
  } else {
    if (p.canonical !== ORIGIN + p.url) fail(p.url, `canonical 不指向自身：${p.canonical}`);
    if (p.title.length > 40) warn(p.url, `title 较长（${p.title.length} 字）`);
    if (p.description.length < 50 || p.description.length > 130) warn(p.url, `description 长度 ${p.description.length}`);
  }
  if (/�/.test(p.html)) fail(p.url, '存在乱码替换字符 U+FFFD');
  for (const m of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      if (['Review', 'AggregateRating', 'Product', 'Offer'].includes(j['@type'])) fail(p.url, `不应出现结构化数据类型 ${j['@type']}`);
    } catch {
      fail(p.url, 'JSON-LD 解析失败');
    }
  }
  for (const m of p.html.matchAll(/<img\b[^>]*>/g)) {
    if (!attr(m[0], 'width') || !attr(m[0], 'height')) fail(p.url, 'img 缺少宽高');
    if (attr(m[0], 'alt') === undefined) fail(p.url, 'img 缺少 alt');
  }
}
const dup = (key, label) => {
  const seen = new Map();
  for (const p of indexable) {
    if (seen.has(p[key])) fail(p.url, `${label}与 ${seen.get(p[key])} 重复`);
    else seen.set(p[key], p.url);
  }
};
dup('title', 'title ');
dup('description', 'description ');

// 2. 站内链接与锚点
let linkCount = 0;
for (const p of pages) {
  for (const m of p.html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)) {
    const href = decode(m[1]);
    if (!href) fail(p.url, '空 href');
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    linkCount++;
    const [path, hash] = href.split('#');
    const clean = path.split('?')[0];
    const target = byUrl.get(clean);
    if (!target) {
      if (!existsSync(join(DIST, clean))) fail(p.url, `站内链接失效：${href}`);
      continue;
    }
    if (hash && !new RegExp(`id="${hash}"`).test(target.html)) fail(p.url, `锚点不存在：${href}`);
  }
  if (/<a\b(?![^>]*\bhref=)[^>]*>/.test(p.html)) fail(p.url, '存在没有 href 的 a 标签');
  if (/<button\b(?![^>]*\btype=)[^>]*>/.test(p.html)) fail(p.url, 'button 缺少 type');
}

// 3. sitemap / robots
const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const l of locs) {
  const p = byUrl.get(l.replace(ORIGIN, ''));
  if (!p) fail(l, 'sitemap 中的 URL 没有对应页面');
  else if (p.noindex) fail(l, 'sitemap 收录了 noindex 页面');
}
for (const p of indexable) if (p.url !== '/404.html' && !locs.includes(ORIGIN + p.url)) fail(p.url, '可索引页面未进入 sitemap');
if (new Set(locs).size !== locs.length) fail('/sitemap.xml', 'sitemap 存在重复 URL');
if (locs.some((l) => l.includes('?'))) fail('/sitemap.xml', 'sitemap 含带参数 URL');
const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
if (!robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) fail('/robots.txt', '未声明 sitemap');
if (/Disallow:\s*\/\s*$/m.test(robots)) fail('/robots.txt', '生产构建出现全站 Disallow');

// 4. 关键词归属：60 词 / 22 URL，每个词须出现在其主页面可见文本或 title 中
const kwMd = readFileSync('data/source/seo-keywords.md', 'utf8');
const groups = kwMd.split(/\n## /).slice(1).map((b) => ({ url: /URL：`([^`]+)`/.exec(b)?.[1], words: [...b.matchAll(/^- (.+)$/gm)].map((m) => m[1].trim()) }));
let kwTotal = 0;
const kwMissing = [];
const kwDensity = [];
for (const g of groups) {
  const p = byUrl.get(g.url);
  if (!p) {
    fail(g.url, '关键词主页面不存在');
    continue;
  }
  const hay = squash(p.title + p.description + p.text);
  for (const w of g.words) {
    kwTotal++;
    const n = hay.split(squash(w)).length - 1;
    if (n === 0) kwMissing.push({ url: g.url, word: w });
    kwDensity.push({ url: g.url, word: w, count: n });
    if (n > 12) warn(g.url, `关键词「${w}」出现 ${n} 次，留意堆砌`);
  }
}
for (const k of kwMissing) fail(k.url, `归属关键词未出现：${k.word}`);
if (groups.length !== 22 || kwTotal !== 60) fail('keywords', `关键词分组 ${groups.length} / 词数 ${kwTotal}`);
if (/<meta name="keywords"/.test(pages.map((p) => p.html).join(''))) fail('*', '存在 meta keywords');

// 5. 首页
const home = byUrl.get('/');
if (home.title !== '机场宝典｜机场推荐、套餐对比与选购指南') fail('/', '首页 title 与规范不一致');
if (!/<h1[^>]*>\s*机场宝典 · <em>一站式机场选购<\/em>与实用知识指南\s*<\/h1>/.test(home.html)) fail('/', '首页 H1 与规范不一致');
const modules = new Set([...home.html.matchAll(/data-module="(\d{2})"/g)].map((m) => m[1]));
for (let i = 1; i <= 30; i++) if (!modules.has(String(i).padStart(2, '0'))) fail('/', `首页缺少模块 ${i}`);

// 6. 推广链接：19 家可点击且 rel=sponsored、URL 逐字一致；梯子云不得成为 href
const data = JSON.parse(readFileSync('src/data/generated/brands.json', 'utf8'));
const allHtml = pages.map((p) => p.html).join('\n');
const extAnchors = [...allHtml.matchAll(/<a\b[^>]*\bhref="(https?:\/\/[^"]+)"[^>]*>/g)].map((m) => ({ tag: m[0], href: decode(m[1]) }));
const affUrls = new Map(data.brands.map((b) => [b.affiliateUrl, b]));
let affAnchors = 0;
for (const a of extAnchors) {
  const b = affUrls.get(a.href);
  if (b) {
    affAnchors++;
    if (b.affiliateStatus === 'destination-unverified') fail(b.id, '梯子云链接被渲染为可点击链接');
    if (!/rel="[^"]*sponsored/.test(a.tag)) fail(b.id, '推广链接缺少 rel=sponsored');
  } else if (a.href === 'https://t.me/+vaDF0_RAvJ9hN2Y1') {
    // 站点自己的 Telegram 频道入口（顶栏图标），不是推广链接
  } else if (/aff|code=/.test(a.href)) fail(a.href, '出现未登记的疑似推广链接');
  else if (!/rel="[^"]*nofollow/.test(a.tag)) warn(a.href, '外部来源链接未加 nofollow');
}
for (const b of data.brands) {
  const page = byUrl.get(`/brands/${b.id}/`);
  if (!page) {
    fail(b.id, '品牌页不存在');
    continue;
  }
  if (!page.html.includes(b.affiliateUrl.replace(/&/g, '&amp;'))) fail(b.id, '品牌页未保留指定推广链接原文');
  if (!page.text.includes(b.coupon.code)) fail(b.id, '品牌页未显示优惠码');
  if (b.affiliateStatus !== 'destination-unverified' && !new RegExp(`href="${b.affiliateUrl.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"`).test(page.html)) fail(b.id, '品牌页缺少可点击推广链接');
}

// 7. 内容：无 JS 正文量、重复段落、禁用措辞
const articleUrls = readdirSync('src/content/articles').map((f) => /^url:\s*"([^"]+)"/m.exec(readFileSync(`src/content/articles/${f}`, 'utf8'))?.[1]);
const lengths = [];
for (const u of articleUrls) {
  const p = byUrl.get(u);
  if (!p) {
    fail(u, '正文页面未生成');
    continue;
  }
  const han = (p.text.match(/[一-鿿]/g) ?? []).length;
  lengths.push({ url: u, han });
  if (han < 1000) fail(u, `静态 HTML 正文仅 ${han} 汉字`);
}
// 重复正文：直接比对 30 篇正文源稿的段落（≥40 字）与 FAQ 问题；模板披露与数据卡片不计入
const paraSeen = new Map();
const faqSeen = new Map();
let dupParas = 0;
let dupFaq = 0;
for (const f of readdirSync('src/content/articles')) {
  const src = readFileSync(`src/content/articles/${f}`, 'utf8');
  const [, fm = '', body = ''] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(src) ?? [];
  for (const para of body.split(/\r?\n\s*\r?\n/)) {
    const t = squash(para);
    if (t.length < 40 || t.startsWith('|') || t.startsWith('#')) continue;
    if (paraSeen.has(t)) {
      dupParas++;
      fail(f, `与 ${paraSeen.get(t)} 存在重复段落：${t.slice(0, 30)}…`);
    } else paraSeen.set(t, f);
  }
  for (const m of fm.matchAll(/- q: "([^"]+)"/g)) {
    const q = squash(m[1]);
    if (faqSeen.has(q)) {
      dupFaq++;
      fail(f, `FAQ 问题与 ${faqSeen.get(q)} 重复：${m[1]}`);
    } else faqSeen.set(q, f);
  }
}
const banned = [/亲测/, /最快的?机场/, /最稳的?机场/, /永久免费/, /免费节点分享/, /百分百|100%\s*(安全|稳定|解锁)/];
for (const p of pages) for (const re of banned) if (re.test(p.text)) fail(p.url, `出现禁用措辞 ${re}`);
for (const p of pages) {
  const m = /(?<!不是|非|没有|未取得|不能写“|冒称|称为“|不发布为“|为“)本站实测/.exec(p.text);
  if (m) warn(p.url, `请人工确认“本站实测”语境：…${p.text.slice(Math.max(0, m.index - 16), m.index + 8)}…`);
}

const report = {
  generatedFrom: 'dist/',
  counts: { htmlFiles: htmlFiles.length, indexable: indexable.length, noindex: pages.length - indexable.length, sitemapUrls: locs.length, internalLinksChecked: linkCount, externalAnchors: extAnchors.length, affiliateAnchors: affAnchors, keywordGroups: groups.length, keywords: kwTotal, keywordsMissing: kwMissing.length, homeModules: modules.size, articlePages: lengths.length, duplicateParagraphs: dupParas, paragraphsCompared: paraSeen.size, faqQuestions: faqSeen.size, duplicateFaq: dupFaq },
  articleHanLengths: lengths,
  keywordCounts: kwDensity,
  failures,
  warnings,
  notVerified: ['外部链接可达性与推广链接目的地', '线上 HTTPS / www / 尾斜线跳转', '真实 404 状态码（取决于托管平台配置）', 'Bing 实际抓取与收录', '实地性能数据（LCP/CLS/INP）'],
};
mkdirSync('reports', { recursive: true });
writeFileSync('reports/seo-audit.json', JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report.counts, null, 1));
console.log(`失败 ${failures.length} 项，警告 ${warnings.length} 项。`);
for (const f of failures.slice(0, 60)) console.log(`  ✗ ${f.url}  ${f.msg}`);
for (const w of warnings.slice(0, 40)) console.log(`  ! ${w.url}  ${w.msg}`);
process.exit(failures.length ? 1 : 0);

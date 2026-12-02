// 构建后处理：让全站表格可以在窄容器中堆叠成卡片，而不是横向滚动。
// - 给每个数据单元格写入 data-label（取自表头），堆叠时作为行内标签显示；
// - 第一列标记 data-rh，堆叠时作为卡片标题；
// - 按列数给 table 加 t-s / t-mid / t-wide，决定在多宽的容器里开始堆叠；
// - Markdown 正文里没有容器的表格补上 .table-wrap。
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/"/g, '&quot;');

let tables = 0;
let wrapped = 0;
let files = 0;
for (const file of walk('dist').filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const out = html.replace(/<table\b([^>]*)>([\s\S]*?)<\/table>/g, (m, attrs, inner, offset) => {
    tables++;
    const head = /<thead[\s\S]*?<\/thead>/.exec(inner)?.[0] ?? '';
    const labels = [...head.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((x) => strip(x[1]));
    const size = labels.length >= 7 ? 't-wide' : labels.length >= 5 ? 't-mid' : 't-s';
    const body = inner.replace(/<tbody[^>]*>[\s\S]*?<\/tbody>/, (tb) =>
      tb.replace(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g, (_r, ra, cellsHtml) => {
        let i = 0;
        const cells = cellsHtml.replace(/<(td|th)\b([^>]*)>/g, (_c, tag, a) => {
          const label = labels[i] ?? '';
          const first = i === 0;
          i++;
          return `<${tag}${a} data-label="${esc(label)}"${first ? ' data-rh' : ''}>`;
        });
        return `<tr${ra}>${cells}</tr>`;
      }),
    );
    const newAttrs = /class="/.test(attrs) ? attrs.replace(/class="/, `class="${size} `) : `${attrs} class="${size}"`;
    const table = `<table${newAttrs}>${body}</table>`;
    if (/<div class="table-wrap"[^>]*>\s*$/.test(html.slice(Math.max(0, offset - 300), offset))) return table;
    wrapped++;
    return `<div class="table-wrap">${table}</div>`;
  });
  if (out !== html) {
    writeFileSync(file, out, 'utf8');
    files++;
  }
}
console.log(`postbuild-tables: 处理 ${tables} 张表格（${files} 个文件），为 ${wrapped} 张正文表格补上容器。`);

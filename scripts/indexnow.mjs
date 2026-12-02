// IndexNow 配置与提交脚本。默认只做本地校验（dry-run），不联网。
//
//   node scripts/indexnow.mjs keygen            生成新 key，并写入 public/<key>.txt 与 indexnow.config.json
//   node scripts/indexnow.mjs verify            校验 key 文件存在且内容一致，列出将提交的 URL（不联网）
//   node scripts/indexnow.mjs submit --confirm [url ...]
//                                              向 api.indexnow.org 提交。未给 URL 时提交 sitemap 中的全部 URL。
//
// 注意：只有在站点已部署、https://jichangbaodian.blog/<key>.txt 可公开访问、且站点所有者明确授权后才可执行 submit。
// HTTP 200/202 只表示通知已被接收，不等于收录。只提交新增、变更或删除的正式 URL，不要重复批量提交。
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const HOST = 'jichangbaodian.blog';
const CONFIG = 'indexnow.config.json';
const [cmd, ...rest] = process.argv.slice(2);

const loadKey = () => {
  if (!existsSync(CONFIG)) throw new Error(`未找到 ${CONFIG}，请先运行 keygen 或填入你已有的 key。`);
  const { key } = JSON.parse(readFileSync(CONFIG, 'utf8'));
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key ?? '')) throw new Error('key 格式不合法（8–128 位字母、数字或连字符）。');
  const file = `public/${key}.txt`;
  if (!existsSync(file) || readFileSync(file, 'utf8').trim() !== key) throw new Error(`key 文件 ${file} 不存在或内容与 key 不一致。`);
  return key;
};
const sitemapUrls = () => {
  if (!existsSync('dist/sitemap.xml')) throw new Error('未找到 dist/sitemap.xml，请先 npm run build。');
  return [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
};

try {
  if (cmd === 'keygen') {
    if (existsSync(CONFIG)) throw new Error(`${CONFIG} 已存在；如需更换 key，请先手动删除旧配置与旧 key 文件。`);
    const key = randomBytes(16).toString('hex');
    writeFileSync(`public/${key}.txt`, key, 'utf8');
    writeFileSync(CONFIG, JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt` }, null, 2) + '\n', 'utf8');
    console.log(`已生成 key 并写入 public/${key}.txt 与 ${CONFIG}。重新构建并部署后 key 文件才会生效。`);
  } else if (cmd === 'verify') {
    const key = loadKey();
    const urls = sitemapUrls();
    console.log(`key 校验通过（${key.slice(0, 6)}…）。dist/${key}.txt ${existsSync(`dist/${key}.txt`) ? '已' : '尚未'}包含在构建产物中。`);
    console.log(`sitemap 中共有 ${urls.length} 个可提交 URL。本命令未联网。`);
  } else if (cmd === 'submit') {
    if (!rest.includes('--confirm')) throw new Error('提交会联网通知搜索引擎。确认已部署并获授权后，加上 --confirm 再执行。');
    const key = loadKey();
    const given = rest.filter((a) => a.startsWith('https://'));
    const urlList = given.length ? given : sitemapUrls();
    if (urlList.some((u) => new URL(u).host !== HOST)) throw new Error(`只能提交 ${HOST} 下的 URL。`);
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList }),
    });
    console.log(`IndexNow 响应：HTTP ${res.status}（200/202 仅表示通知已接收，不等于收录）。提交 ${urlList.length} 个 URL。`);
    if (!res.ok) process.exitCode = 1;
  } else {
    console.log('用法：node scripts/indexnow.mjs <keygen|verify|submit --confirm [url ...]>');
  }
} catch (e) {
  console.error(`indexnow: ${e.message}`);
  process.exitCode = 1;
}

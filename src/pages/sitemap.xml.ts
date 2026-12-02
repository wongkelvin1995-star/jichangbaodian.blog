// 站点地图：仅收录返回 200、允许索引、canonical 指向自身的正式页面；lastmod 取内容实际更新日。
import type { APIRoute } from 'astro';
import { allPages } from '@/lib/pages';
import { abs } from '@/lib/site';

export const GET: APIRoute = async () => {
  const pages = (await allPages()).filter((p) => p.index).sort((a, b) => a.url.localeCompare(b.url));
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${abs(p.url)}</loc><lastmod>${p.lastmod}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

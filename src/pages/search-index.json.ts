// 构建期搜索索引：仅含公开、可索引页面；按需由 /search/ 加载。
import type { APIRoute } from 'astro';
import { allPages } from '@/lib/pages';
import { brands, plansOf } from '@/lib/data';

export const GET: APIRoute = async () => {
  const pages = (await allPages()).filter((p) => p.index);
  const docs = pages.map((p) => {
    const id = /^\/brands\/([a-z0-9]+)\/$/.exec(p.url)?.[1];
    const b = id ? brands.find((x) => x.id === id) : undefined;
    const k = b ? [b.shortName, ...b.aliases, b.coupon.code, ...new Set(plansOf(b.id).map((x) => x.name))].join(' ') : '';
    return { u: p.url, t: p.title, d: p.description, k, y: p.type };
  });
  return new Response(JSON.stringify(docs), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};

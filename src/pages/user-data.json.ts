// 个人中心共用的数据包（由 15 个 /user/ 页面按需加载一次并被浏览器缓存）。
// 内容全部来自公开的品牌资料库与文章集合，不含任何用户数据。
import type { APIRoute } from 'astro';
import { buildUserPayload } from '@/lib/userData';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await buildUserPayload()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });

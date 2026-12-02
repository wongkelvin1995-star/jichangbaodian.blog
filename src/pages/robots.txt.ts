// robots.txt：允许抓取全部公开资源并声明 sitemap。
// /search/ 不在此处 Disallow —— 需要允许抓取，页面上的 noindex 指令才能生效。
// 预览/测试环境请设置环境变量 SITE_ENV=staging，输出全站 Disallow，避免测试域名被收录。
import type { APIRoute } from 'astro';
import { abs } from '@/lib/site';

export const GET: APIRoute = () => {
  const staging = process.env.SITE_ENV === 'staging';
  const body = staging ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

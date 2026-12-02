// 用系统 Edge 渲染原创 SVG，生成 og.png（1200×630）、apple-touch-icon.png（180）与 favicon.ico（32，PNG 内嵌）。
// 仅在图形设计变化时手动运行：node scripts/make-assets.mjs
import { chromium } from '@playwright/test';
import { writeFileSync, readFileSync } from 'node:fs';

const icon = readFileSync('public/favicon.svg', 'utf8');
const font = `-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif`;
const og = `<body style="margin:0"><div style="width:1200px;height:630px;background:radial-gradient(900px 500px at 85% 0,#1d4670,#0B2038 60%);color:#F5F7FA;font-family:${font};display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box;border-bottom:10px solid #C6A875">
<div style="display:flex;align-items:center;gap:22px"><div style="width:84px;height:84px">${icon}</div><div style="font-size:44px;font-weight:700;letter-spacing:4px">机场宝典</div></div>
<div style="font-size:66px;font-weight:700;line-height:1.3;margin-top:44px">一站式机场选购<br>与实用知识指南</div>
<div style="font-size:30px;color:#C6A875;margin-top:34px">20 家品牌资料 · 套餐价格对比 · 购买风险检查</div>
<div style="font-size:24px;color:#aebccc;margin-top:18px">jichangbaodian.blog</div></div></body>`;

const browser = await chromium.launch({ channel: 'msedge' });
const shot = async (html, w, h, path) => {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.setContent(html);
  const buf = await page.screenshot({ path, clip: { x: 0, y: 0, width: w, height: h }, omitBackground: true });
  await page.close();
  return buf;
};
await shot(og, 1200, 630, 'public/og.png');
const sq = (n) => `<body style="margin:0;background:transparent"><div style="width:${n}px;height:${n}px">${icon.replace('<svg ', `<svg width="${n}" height="${n}" `)}</div></body>`;
await shot(sq(180), 180, 180, 'public/apple-touch-icon.png');
const png32 = await shot(sq(32), 32, 32, undefined);
await browser.close();

// ICO 容器：6 字节头 + 16 字节目录 + PNG 数据
const head = Buffer.alloc(22);
head.writeUInt16LE(0, 0);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.writeUInt8(32, 6);
head.writeUInt8(32, 7);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(png32.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync('public/favicon.ico', Buffer.concat([head, png32]));
console.log('assets: og.png, apple-touch-icon.png, favicon.ico 已生成');

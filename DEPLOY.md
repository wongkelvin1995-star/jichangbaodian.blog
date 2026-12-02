# 机场宝典｜发布指南

本项目目前**未部署、未推送、未修改 DNS、未向 Bing 提交**。以下步骤需要由你执行或明确授权后再执行。

## 一、发布前必须由你完成的事

1. **核对 20 条推广链接**：逐个打开，确认可达且落在正确品牌。梯子云链接的目的品牌若核实无误，把 `scripts/import-brands.mjs` 中 `id === 'tiziyun' ? 'destination-unverified'` 一行改掉，它就会恢复为购买按钮。
2. **提供联系渠道**：在 `src/pages/about/index.astro` 的“联系纠错”一节填入可公开的邮箱或表单地址。
3. **通读正文**：30 篇正文在 `src/content/articles/`，建议上线前人工读一遍。
4. **（可选）初始化 git**：`git init` 后提交。`.gitignore` 已排除 `node_modules`、`dist` 与 `.env`。

## 二、构建

```
npm install
npm run build
```

产物在 `dist/`，是纯静态文件，可部署到任何静态托管（Cloudflare Pages、Netlify、Vercel、Nginx 等）。构建命令 `npm run build`，输出目录 `dist`，Node 版本 22 或以上。

发布前建议完整跑一遍检查：

```
npm run typecheck
npm run lint
npm test
npm run audit:seo
npm run test:e2e
```

`test:e2e` 使用本机 Microsoft Edge，并在 4387 端口启动预览。

预览或测试域名请用 `SITE_ENV=staging` 构建，robots.txt 会输出全站 Disallow，避免测试地址被收录。**生产构建不要设置这个变量。**

## 三、域名与服务器配置（在托管平台上设置并核验）

- 只用 `https://jichangbaodian.blog/` 作为规范地址。
- `http://` → `https://`，`www.` → 非 www，均为 301。
- 无尾斜线的路径 301 到带尾斜线的地址（站内链接与 canonical 全部带尾斜线）。
- 不存在的路径返回 **404 状态码** 并展示 `dist/404.html`，不要配置成 SPA 回退到首页。
- 上线后用浏览器或 curl 实测以上四点；这些在本地无法验证。

## 四、Bing 站长工具

1. 在 Bing Webmaster Tools 添加站点，下载 `BingSiteAuth.xml`，放入 `public/` 后重新构建部署（或使用 DNS / meta 验证）。本项目没有生成任何验证文件。
2. 验证通过后提交 `https://jichangbaodian.blog/sitemap.xml`。
3. 用 URL 检查工具查看首页与几个核心页的抓取情况。

## 五、IndexNow

项目内已生成一个 key（`indexnow.config.json` 与 `public/` 下的同名 txt）。部署后先确认 `https://jichangbaodian.blog/<key>.txt` 可以公开访问，再执行：

```
node scripts/indexnow.mjs verify
node scripts/indexnow.mjs submit --confirm
```

- `verify` 不联网，只检查 key 文件与 sitemap。
- `submit --confirm` 会联网通知搜索引擎；不带 URL 时提交 sitemap 全部地址，首次上线用一次即可。之后只提交有变化的地址，例如 `node scripts/indexnow.mjs submit --confirm https://jichangbaodian.blog/prices/`。
- 返回 200 或 202 只代表通知已接收，不等于收录。

## 六、日常维护

- 价格、优惠码或订阅规则变化：按 `DATA_AUDIT.md` 第 8 节更新源资料并重新构建。
- 没有实质变化不要改日期。
- 取得自有测速截图后，按 `/evidence/` 页列出的七项字段整理，再考虑新增“本站实测”内容。
- `/annual/2027/` 未建设；有独立的 2027 年资料后再新建，不要复制 2026 页面换年份。

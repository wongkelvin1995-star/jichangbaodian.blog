# 机场宝典 jichangbaodian.blog｜实现与测试报告

报告日期：2026-12-01。本报告只记录实际执行过的命令与结果；未执行的项目单独列在“未完成与未验证”。

## 1. 仓库盘点

- 开工时项目目录为空（无既有框架、无未提交修改、非 git 仓库）。四份源文件位于下载目录，已原样复制进项目根目录，并另存只读副本到 `data/source/`。源资料 SHA-256 复制前后一致：`7050AB14…173C03`。
- 未提供 UI 稿与自有测试截图，因此按执行指令的配色与布局规范原创实现，证据模块只展示第三方记录与方法要求。

## 2. 技术栈（实际安装版本，已由 package-lock.json 锁定）

| 依赖 | 版本 | 用途 |
|---|---|---|
| Node.js / npm | 26.13.0 / 11.20.0 | 运行环境 |
| astro | 7.4.13 | 静态站点生成（SSG，`output: 'static'`） |
| typescript / @astrojs/check | 6.0.3 / 0.9.12 | 类型检查 |
| vitest | 5.1.2 | 单元测试 |
| @playwright/test | 1.65.1 | 浏览器测试（使用系统 Microsoft Edge，未下载浏览器） |
| eslint / typescript-eslint / eslint-plugin-astro | 10.16.0 / 8.74.0 / 3.2.3 | 代码检查 |

无前端运行时框架；全站 JS 为一个 12KB 的工具脚本，CSS 14KB，首页 HTML 51KB（均为未压缩体积）。

## 3. 已实现内容

### 页面（66 个 HTML：64 个可索引 + 搜索页与 404 两个 noindex）

- 首页 `/`：30 个功能模块（`data-module="01"`–`"30"`，E2E 与审计脚本逐一校验）。
- 30 篇原创正文：21 个关键词主页面 + 9 篇 `/articles/*` 专题。
- 20 个品牌档案 `/brands/{id}/` + 品牌数据库 `/brands/`。
- 栏目目录：`/guide/`、`/clients/`、`/articles/`、`/tools/`；`/about/`（编辑方法、商业披露、来源、隐私、纠错）。
- 8 个工具：`/search/`、`/tools/match/`、`/tools/compare/`、`/tools/cost/`、`/tools/traffic/`、`/tools/compatibility/`、`/tools/checklist/`、`/evidence/`。

### 10 套页面模板的对应实现

| 模板 | 实现文件 |
|---|---|
| 企业门户 | `src/pages/index.astro` |
| 分类目录 | `src/components/Directory.astro` + 各栏目 `index.astro` |
| 三栏长文 | `src/layouts/Doc.astro` + `src/pages/[...slug].astro` |
| 品牌档案 | `src/pages/brands/[id].astro` |
| 价格表 | `/prices/`（`PlanMatrix.astro`） |
| 数据对比 | `/rankings/`、`/tools/compare/`（`DataTables.astro`） |
| 客户端兼容 | `/clients/*`、`/tools/compatibility/` |
| 年度资料 | `/annual/2026/`（`ArticleBlocks.astro` 年度区块） |
| 证据研究 | `src/pages/evidence/index.astro` |
| 工具/帮助 | `src/layouts/Tool.astro` |

说明：这些模板共用 `Base.astro` 与 `Doc.astro` 两个底层布局，以保证导航与面包屑一致；“10 套”指 10 种页面形态，不是 10 个互不相干的布局文件。

### 数据层

- `scripts/import-brands.mjs` 在每次 build 前直接解析源 MD，生成 `src/data/generated/brands.json`，并做交叉校验（详见 DATA_AUDIT.md）。校验失败则构建失败。
- `src/data/compat.ts`：20 家订阅兼容状态，为人工映射，逐条附源资料原文。
- 计算逻辑集中在 `src/lib/pricing.ts`、`traffic.ts`、`match.ts`，页面、工具脚本与单元测试共用同一份代码。

## 4. 实际执行的命令与结果（最终状态下的一轮完整复跑）

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `npm run build` | 0 | 数据导入校验通过；66 页构建完成 |
| `npm run typecheck`（astro check） | 0 | 0 errors / 0 warnings / 0 hints |
| `npm run lint`（eslint .） | 0 | 无问题 |
| `npm test`（vitest） | 0 | 2 个文件，35 项全部通过 |
| `npm run audit:seo` | 0 | 失败 0 项，警告 1 项（见 SEO_AUDIT.md） |
| `node scripts/indexnow.mjs verify` | 0 | key 文件校验通过；未联网 |
| `npm run test:e2e`（Playwright + Edge） | 0 | 23 项全部通过，耗时约 49 秒 |
| `npm audit` | 1 | 本机 npm 源为 npmmirror，不支持 audit 接口（非漏洞） |
| `npm audit --registry=https://registry.npmjs.org` | 0 | found 0 vulnerabilities |

### 单元测试覆盖（35 项）

价格分计算与无效输入、年付折月、优惠券适用未知不给折后价、星岛梦折扣未知、流量单位公式、一次性包不进入月付筛选、未知兼容不视为支持、无匹配返回空、重复 ID 检测、20 条链接与优惠码逐字比对、60 关键词 / 22 URL 唯一归属。

### 浏览器测试覆盖（23 项，真实 Edge）

- 320 / 375 / 768 / 1024 / 1440 / 1920 六种宽度：关键页面无横向溢出、无控制台错误、中文字体栈生效。
- sitemap 全部 64 个页面在 320 与 1440 下逐页访问：均 200、无溢出、无控制台错误。
- 搜索（有结果 / 空结果 / 顶栏提交）、选购助手（过滤 / 错误态 / 无匹配 / 首页带参进入）、比较（添加 / 重复 / 上限 / 移除 / 清空）、计算器、流量估算、兼容筛选、风险清单（localStorage 持久化）。
- 桌面导航与浏览器返回、移动菜单 `aria-expanded` 与焦点管理、键盘操作、三栏布局随宽度收起、真实 404 状态码、无 JavaScript 时正文与表格可读、推广链接标记与梯子云不可点击。

## 5. 测试中发现并修复的问题

| 问题 | 发现方式 | 修复 |
|---|---|---|
| “不限时”流量包被误标为“限时档” | 检查导入结果 | 正则改为排除“不限时” |
| `astro check` 无法解析标记表达式内的模板字符串（22 个错误） | typecheck | 格式化逻辑移到组件前置脚本 |
| 缺少 Node 类型定义 | typecheck | 安装 `@types/node` |
| 4321 端口被本机另一个项目的预览服务占用，首轮 E2E 测到了别的网站 | E2E 全部失败后排查 | 本项目改用 4387 端口，并禁止复用已有服务。未触碰另一个项目的进程 |
| 首页在 320/375px 横向溢出 | E2E | 表格容器加 `position: relative`；窄屏网格改单列 |
| 正文 Markdown 表格在 320px 撑破页面 | E2E 全站遍历 | 正文表格自身改为横向滚动容器 |
| 审计脚本把模板披露文案误判为重复正文 | SEO 审计 | 改为直接比对 30 篇源稿的段落与 FAQ |

## 5.1 第二轮调整（2026-12-02）：整体 UI 与取消横向滚动

应要求做了两件事，并在调整后完整复跑了全部检查。

**取消横向滚动。** 原设计里宽表格放在可左右滚动的容器中，现已全部去掉：

- 容器够宽时是普通表格，文字自动换行；容器变窄时，每一行堆叠成一张卡片，表头文字作为行内标签显示。切换依据是表格所在容器的宽度（CSS 容器查询），不是屏幕宽度，所以侧栏里的窄表格也会正确堆叠。
- 列数越多越早堆叠：4 列及以下在容器窄于 440px 时堆叠，5–6 列在 600px，7 列及以上在 780px。因此 20 家品牌的 7–9 列价格矩阵在桌面端的正文栏里也显示为卡片。
- 实现方式：`scripts/postbuild-tables.mjs` 在构建后给 103 张表格的单元格写入列标签，并给 35 张 Markdown 正文表格补上容器；工具动态生成的结果表用同一约定。`npm run build` 已包含这一步。
- 仅对不支持容器查询的旧浏览器（约 2023 年以前的版本）保留横向滚动作为降级，现代浏览器中不会出现。

**整体视觉。** 页面底色改为铂金白，内容放在带轻阴影的白色卡片上；顶栏在桌面端改为粘性；阅读页正文与两侧栏分别成为独立面板；分区标题、卡片悬停、按钮、表格表头、首屏与页脚都做了统一调整。配色令牌未变。

| 复跑命令 | 退出码 | 结果 |
|---|---:|---|
| `npm run build` | 0 | 66 页；后处理 103 张表格 |
| `npm run typecheck` | 0 | 0 errors |
| `npm run lint` | 0 | 无问题 |
| `npm test` | 0 | 35 项通过 |
| `npm run audit:seo` | 0 | 失败 0 项，警告 1 项（同前） |
| `npm run test:e2e` | 0 | 30 项通过（新增 7 项） |

新增的 7 项浏览器测试：在 320 / 375 / 768 / 1024 / 1440 / 1920 六种宽度下逐页访问 sitemap 全部 64 个页面，断言页面不溢出、没有任何可横向滚动的元素、没有表格被容器裁切；另有一项验证窄屏堆叠与列标签。首轮运行查出 7 处因长标签不换行造成的 9px 裁切，已修复。

说明：`playwright.config.ts` 现在允许复用 4387 端口上已运行的本项目预览服务（`reuseExistingServer: true`），因为预览常驻在终端里；跑 E2E 前请先 `npm run build`，确保该服务提供的是最新构建。

## 6. 未完成与未验证事项（如实列出）

1. **未部署、未推送、未改 DNS、未向 Bing 或 IndexNow 提交**——均未获授权，未执行。
2. **Bing 站长验证**：未收到 `BingSiteAuth.xml` 或 meta 验证码，未生成任何假 token。取得后放入 `public/` 即可。
3. **联系渠道**：未获得可公开的联系邮箱，`/about/#contact` 目前写明“尚未开通”，需要你提供后补上。
4. **推广链接**：20 条链接逐字保留并通过比对，但**未访问**，可达性与目的地未验证。梯子云链接按源资料警示未做成购买按钮。
5. **外部来源链接**（约 100 个来源锚点）：未检查可达性。
6. **性能**：未运行 Lighthouse，没有 LCP / CLS / INP 的实验室或实地数据。只能说明体积很小、无阻塞脚本。
7. **对比度**：按色值选择了满足 4.5:1 的文字配色（金色文字用加深变体），但未运行自动化无障碍扫描（axe）。
8. **线上行为**：HTTPS、www 跳转、尾斜线跳转、生产环境 404 状态码取决于托管平台，只在本地 `astro preview` 验证过 404。
9. **自有实测**：无。全站没有本站测速数据与图表。
10. **内容人工终审**：30 篇正文经脚本检查（事实来源、禁用措辞、重复段落、关键词归属），并抽读了部分页面，但未逐篇逐句人工校对，建议上线前通读一遍。个别页面的“直接答案”与首段表述相近，可按喜好精简。
11. **/annual/2027/**：按指令未建设。
12. **git**：目录不是 git 仓库，未初始化、未提交。

## 7. 本地启动

```
npm install
npm run dev          # 开发：http://localhost:4321（若端口被占用 Astro 会自动换端口）
npm run build        # 生产构建到 dist/
npm run preview      # 预览构建产物：http://localhost:4387
```

发布步骤见 `DEPLOY.md`。

# 机场宝典｜SEO 验收报告

审计对象：本地生产构建产物 `dist/`（2026-12-01）。审计脚本：`scripts/seo-audit.mjs`，机器可读结果在 `reports/seo-audit.json`。
结论：**本地可检查项失败 0 项、警告 1 项**。收录与排名属于上线后的事，本报告不作任何保证。

## 1. 审计数字

| 项目 | 数量 |
|---|---:|
| HTML 页面 | 66 |
| 可索引页面 | 64 |
| noindex 页面（`/search/`、`/404.html`） | 2 |
| sitemap URL | 64（与可索引页面一一对应） |
| 已检查站内链接 | 5,839（含锚点，失效 0） |
| 外部锚点 | 173（其中推广锚点 68） |
| 关键词分组 / 关键词 | 22 / 60（未出现 0） |
| 首页模块 | 30 |
| 正文页面 | 30（静态 HTML 中均 ≥1000 汉字） |
| 比对的正文段落 / 重复 | 372 / 0 |
| FAQ 问题 / 重复 | 90 / 0（另有首页 6 条） |

唯一的警告是 `/brands/stardream/` 中出现“本站实测”字样，经核对语境为源资料的否定句“不把历史资料冒充……本站实测”，无需修改。

## 2. 逐项检查

| 检查项 | 结果 |
|---|---|
| 每页唯一 `<title>`、唯一 description | 通过（64 个可索引页互不重复） |
| 每页恰好一个 H1 | 通过 |
| `<html lang="zh-CN">` | 通过 |
| canonical 为绝对 URL 且指向自身 | 通过；noindex 页不输出 canonical |
| 带参数的 `/tools/match/?…` canonical 指向无参地址 | 通过（E2E 验证） |
| sitemap 仅含 200、可索引、canonical 自身的页面，无参数 URL、无重复 | 通过 |
| robots.txt 允许抓取并声明 sitemap | 通过 |
| `/search/` 为 `noindex, follow` 且未在 robots 中屏蔽（指令可生效） | 通过 |
| 不存在的地址返回 404 而非假 200 | 本地预览通过；线上取决于托管平台 |
| JSON-LD 可解析；无 Review / AggregateRating / Product / Offer | 通过 |
| 无 `meta keywords`；内部关键词清单未输出到前端 | 通过 |
| 正文在静态 HTML 中（无 JS 可读） | 通过（审计 + 无 JS 浏览器测试） |
| 所有 `<a>` 有真实 href，所有 `<button>` 有 type | 通过 |
| 无乱码替换字符 | 通过 |
| 禁用措辞（亲测、最快/最稳机场、永久免费等） | 0 命中 |

结构化数据：首页 WebSite + FAQPage；文章页 Article + BreadcrumbList，并在页面有可见问答时输出 FAQPage；品牌与工具页 BreadcrumbList。FAQPage 不保证获得富结果。

## 3. 首页

- Title：`机场宝典｜机场推荐、套餐对比与选购指南`（与规范一致）
- H1：`机场宝典 · 一站式机场选购与实用知识指南`（与规范一致）
- Description：与规范一致
- 首页四个归属词出现次数：机场宝典、机场推荐宝典、机场选购宝典、机场大全宝典均出现，其中后三个各 1–2 次，未堆砌。
- 首页不锁定年份；2026 内容集中在 `/annual/2026/`。

## 4. 关键词归属（60 词 / 22 URL）

每个关键词只归属一个主页面，审计脚本逐词确认它出现在该页面的可见文本、title 或 description 中，全部命中。带 2026 的词：

- 9 个年度词全部由 `/annual/2026/` 承接，页面注明资料截至 2026-12-01、年度尚未结束。
- 映射到常青页的 2026 词（如“2026机场选购指南”“2026机场优惠码”），在对应页面的“2026 年资料说明”小节内回答并链接年度中心，没有另建换年份的页面。

各词出现次数见 `reports/seo-audit.json` 的 `keywordCounts`；脚本对单页单词超过 12 次会告警，本次无此告警。

## 5. 防止重复与蚕食

- 30 篇正文各有独立问题，脚本比对 372 个段落无重复，90 条 FAQ 问题无重复。
- 栏目页的数据区块按页面意图分配：价格表只在 `/prices/`，优惠码表只在 `/coupons/`，按价排序只在 `/rankings/` 与 `/recommend/budget/`，避免多页输出同一批表格。
- 工具页与品牌页是功能 URL，不承接已有关键词的第二主归属。
- 与你其他站点的区分依靠内容边界（本站只做购买决策、费用比较与风险检查）；本站没有任何跨站自动互链。**跨站是否蚕食无法在本项目内验证**，需要你在 Bing 站长工具里按查询词对比各站表现。

## 6. Bing 与 IndexNow 配置状态

| 项目 | 状态 |
|---|---|
| sitemap.xml / robots.txt | 已生成，随构建输出 |
| IndexNow key | 已用脚本生成真实随机 key，文件 `public/0d48e0125a3af7f16a61675677c5536d.txt`，配置在 `indexnow.config.json`。**尚未部署，因此尚未生效，也未提交过任何 URL** |
| IndexNow 提交脚本 | `scripts/indexnow.mjs`，默认不联网，`submit` 必须加 `--confirm` |
| Bing 站长验证 | **未配置**。需要你从 Bing Webmaster Tools 取得 `BingSiteAuth.xml` 放入 `public/` |
| 测试环境防收录 | 构建时设置 `SITE_ENV=staging` 输出全站 Disallow 的 robots.txt |

如果你想换用自己的 IndexNow key：删除上述 key 文件与 `indexnow.config.json`，重新运行 `node scripts/indexnow.mjs keygen`，或手动填入你的 key 并创建同名 txt。

## 7. 本报告没有验证的内容

- Bing 实际抓取、收录、排名与搜索量（上线前不存在这些数据）。
- 外部链接与推广链接的可达性。
- 线上 HTTPS、www / 非 www、尾斜线跳转。
- 性能指标 LCP / CLS / INP（未跑 Lighthouse，无实地数据）。
- 自动化无障碍扫描。

## 8. 上线后的跟踪建议

1. 在 Bing 站长工具提交 sitemap，用 URL 检查确认首页与 `/annual/2026/`、`/recommend/`、`/guide/choose/` 被抓取。
2. 先看索引覆盖，再看“机场宝典”“机场推荐宝典”“机场选购宝典”的展示、点击、CTR 与平均位置；按市场、设备、日期观察，不以单次搜索判断。
3. 资料有实质变化时才更新页面日期与 sitemap 的 lastmod，并只对变更的 URL 调用 IndexNow。
4. 前三是目标，不是承诺；不要使用刷点击、批量重复提交或链接网络。

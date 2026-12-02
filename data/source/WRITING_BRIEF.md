# 正文撰写规范（机场宝典 jichangbaodian.blog）

你在为中文静态站点「机场宝典」撰写原创正文 Markdown 文件。站点定位：机场（网络代理订阅服务）的购买决策、费用与权益比较、风险检查。读者是准备付费的普通用户。

## 必读资料（只读，不得修改）
- `data/source/brands-source.md`：20 家品牌的唯一事实来源（价格、流量、周期、线路说法、订阅规则、第三方测试记录、来源 URL）。
- `data/source/seo-keywords.md`：每个 URL 的关键词归属与「内容边界」。你负责的每个 URL 都必须遵守其内容边界。

## 事实纪律（最重要）
1. 任何品牌、套餐名、价格、流量、周期、线路、协议、客户端、节点地区、测试数值，只能来自 brands-source.md，且保留原限定语（“宣传”“历史记录”“第三方报告”“未确认”“起价”）。不知道就写“资料未确认”，不得编造。
2. 不得写“本站实测”“我们测试”“亲测”“用户反馈”“好评”等；本站没有自有测试、没有用户评价。不虚构作者经历、所在地、资历。
3. 19 家品牌优惠码 8 折是“用户确认”，适用套餐未确认；星岛梦 `nmw888` 折扣比例未确认（公开参考新人 9 折，未验券）。不得直接写出任何“折后价”作为事实，只能写“若结算页确认适用，标价×0.8”这类方法。
4. 年付折月 = 年付总价 ÷ 12，且必须同时写出一次付清的总额。一次性流量包是“总量”，不能写成月流量。
5. 灵动云：第三方订阅仅破晓、凌霄可联系客服申请，其他档用官方客户端。不能说某品牌“支持 Clash / 小火箭”，只能复述源资料措辞（如“公开教程列出……，实际订阅格式须确认”）。
6. 编辑展示顺序（前 12 家固定，灵动云第一）是商业/编辑安排，不是性能排名；不得写“最快”“最稳”“第一名”“排名第 X”。
7. 不同测试条件的数据不得横向比较或排名。延迟不能换算带宽。
8. 不承诺流媒体/AI 解锁、绝对安全、长期稳定。涉及网络代理时加入“遵守所在地法律法规和服务条款”的合规提示（一句即可，不说教）。
9. 不发布任何订阅链接、令牌、免费节点、客户端下载链接。不要写推广链接（组件会自动加）。
10. 今天是 2026-12-01。资料核查日 2026-12-01 仅代表源文件检索日，不是现场验券或实测。

## 写作要求
- 简体中文，平实、具体、像懂行的编辑在讲解；不要空话套话、不要“总之/综上所述/在当今”式填充，不要 emoji。
- 每篇正文 1100–1700 个汉字（不含 frontmatter）。开门见山，先给直接答案。
- 结构：4–7 个 `##` 小节，可用 `###`；不要写 `#` 一级标题（模板会输出 H1）。至少包含一处清单或一张 Markdown 小表。
- 必须引用 brands-source.md 中的真实套餐做例子（至少 3 个不同品牌的具体套餐与标价），并标明“历史公开档案标价，非实时在售”。
- 每篇有独立的问题和答案，彼此不得重复段落；不要在不同文章里复用同一段话。
- 关键词：自然地使用 seo-keywords.md 中归属该 URL 的每个词（每词 1–2 次即可），不得堆砌，不得出现关键词列表。带“2026”的词放在一个真实的 `## 2026 年资料说明` 类小节内：说明本页数据截至 2026-12-01、年度尚未结束、并链接到 [2026 机场宝典年度资料](/annual/2026/)。归属 URL 没有 2026 词的不必写该小节。
- 内链：每篇正文中 4–8 个站内链接，使用描述性锚文本，仅可使用下列 URL（末尾斜线保留）：
  `/` `/recommend/` `/recommend/stability/` `/recommend/budget/` `/recommend/speed/` `/recommend/premium/` `/rankings/` `/prices/` `/coupons/` `/annual/2026/` `/guide/` `/guide/choose/` `/guide/buy/` `/guide/usage/` `/guide/subscription/` `/guide/beginners/` `/guide/safety/` `/guide/network/` `/guide/vpn/` `/guide/lines/` `/clients/` `/clients/clash/` `/clients/shadowrocket/` `/knowledge/` `/brands/` `/articles/` `/tools/` `/tools/match/` `/tools/compare/` `/tools/cost/` `/tools/traffic/` `/tools/compatibility/` `/tools/checklist/` `/evidence/` `/about/`
  品牌页：`/brands/{id}/`，id 为 lingdong twilight breezenet flycat dalaoyun flyv wavenet invisible tiziyun worryfree firefly quanqiuyun v2yun u1s1 sogo kuajie flashleap civet lightspeed stardream。
  文章页：`/articles/annual-vs-monthly/` `/articles/traffic-budget/` `/articles/pay-as-you-go/` `/articles/support-checklist/` `/articles/read-speedtest/` `/articles/device-limits/` `/articles/subscription-privacy/` `/articles/discount-cost/` `/articles/migration-checklist/`
- 外链：不要加外链（来源由模板统一输出）。
- 流量估算公式统一：GB = Mbps × 秒 ÷ 8000（十进制 GB）。

## 文件格式
写入 `src/content/articles/<文件名>.md`，UTF-8，frontmatter 严格如下（字段齐全，字符串用双引号）：

```
---
title: "文章 H1 标题（使用任务表给定标题）"
seoTitle: "页面 <title>（使用任务表给定）"
description: "70–110 字的独立描述，写清本页回答什么，不堆词"
url: "/guide/choose/"
summary: "2–3 句直接答案，60–120 字"
published: "2026-12-01"
updated: "2026-12-01"
faq:
  - q: "一个真实的选购问题"
    a: "依据源资料或通用方法的 2–4 句回答"
  - q: "……"
    a: "……"
related:
  - "/prices/"
  - "/tools/cost/"
---
正文……
```

- `faq` 每篇 2–3 条，全站不得重复同一问题；问题要贴合该页主题。
- `related` 3–4 个上面列表中的 URL，不含自身。
- 页面下方由模板自动追加数据表、品牌卡片、来源与商业披露；正文不必重复整张价格表。

完成后只需简短回报：写了哪些文件、每篇字数、有无无法确认而留白的事实。不要创建其他文件，不要运行 npm。

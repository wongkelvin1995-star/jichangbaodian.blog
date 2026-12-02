# jichangbaodian.blog｜Codex 全站开发与 Bing SEO 执行指令



## 1. 项目目标及执行方式

- 名称：机场宝典；唯一规范域名：https://jichangbaodian.blog/。
- 框架：Grand Codex Ecosystem ULTIMATE · 全生态智慧知识至尊旗舰。融合 Codex ULTIMATE + Wisdom Bento MAX + Knowledge ONE PRO + Codex Ecosystem WORLD MAX。这些是设计体系名称，不是必须安装的第三方包。
- 现代企业门户＋Bento模块＋三栏知识库＋大型品牌数据库。核心定位：机场选购宝典、机场推荐、网络知识、品牌研究与实用工具。
- 首页唯一核心主题：机场宝典 / 机场推荐宝典 / 机场选购宝典；通用机场推荐由 /recommend/ 承接。目标 Bing 稳定收录及核心词前三，不保证结果，不采用操纵排名、伪造互动或链接网络。
- 与机场百科（术语库）、Shadowrocket专站（苹果兼容）、老品牌机场（运营史）、专线机场（线路研究）区分：本站提供实际购买决策、费用与权益比较、风险检查和工具。禁止机械复制其他站文章或自动互链。
- 先读 AGENTS.md、本文、SEO关键词_无编号.md 和原始品牌合并MD，盘点仓库、已有框架、脚本和未提交修改。保留用户现有功能，若新项目推荐 Astro + TypeScript + SSG；依赖版本按实际环境确认、锁定，不虚构版本。逐阶段实现代码、内容、测试和修复，不仅输出方案。

## 2. UI 设计规范

- CSS tokens: --navy:#0B2038; --gold:#C6A875; --white:#F5F7FA; --teal:#168D91; --graphite:#252A30; 正文白底深字。金色用于装饰与重点边框，不用于低对比正文。深蓝首屏用原创 SVG 智慧宝典及知识网络，不盗用图形，不暗示官方认证。图形标为概念示意。
- 桌面最大宽1440px；12栏网格、24px间距，阅读页面左栏220–260px、中栏自适应（正文约65–78字符或适合中文阅读宽度）、右栏200–240px。Bento 卡片跨度根据内容2/3/4/6/12列变化；不要30个同形巨卡。导航与搜索在首屏可见，核心选购与资料边界优先。
- 1024px以下收起右栏；768px以下单栏正文，目录用可键盘操作的折叠面板；320px宽不溢出，宽表仅容器横向滚动。导航有 aria-expanded、焦点管理及可见焦点。链接有实际 href；交互按钮有语义。优先 CSS 轻动画，支持 prefers-reduced-motion。
- font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", "Source Han Sans SC", system-ui, sans-serif; 字体使用合法授权，font-display:swap；测试中文、数字、英文字母及特殊字符，无缺字与乱码。普通文字对比至少4.5:1，大字至少3:1；正文16–18px，行高1.7–1.85。图片明确宽高、响应式srcset、首屏关键图合理优先，其余延迟加载；禁止重型自动播放背景。

## 3. 首页30大模块

### 门户与决策



- 品牌顶栏和主导航

- 智慧宝典首屏

- 全站搜索入口

- 核心选购快速入口

- 预算需求选择器

- 2026年度资料入口



### 品牌与证据



- 品牌资料摘要

- 编辑推荐专区

- 20家品牌数据库

- 套餐筛选矩阵

- 品牌资料核验状态

- 设备与订阅兼容性



### 价格与比较



- 月付价格研究

- 最低年付及折月价

- 按量流量包研究

- 优惠码中心

- 套餐综合对比

- 预算计算工具



### 知识与使用



- 新手阅读路线

- 选购决策指南

- 网络线路知识

- 客户端中心

- 使用帮助与故障排查

- 风险与退款提醒



### 研究与运营



- 真实实测证据

- 精选原创文章

- 常见问题

- 资料来源及商业披露

- 联系纠错

- 页脚及站点导航



每模块必须有独立用途、真实数据或明确方法、真实链接；缺少数据的实测模块展示证据要求及方法，不生成假图表；不为了模块数制造占位页。

## 4. 页面模板与工具

建议10套可复用模板：企业门户、分类目录、三栏长文、品牌档案、价格表、数据对比、客户端兼容、年度资料、证据研究、工具/帮助。不同模板保持统一导航和面包屑。工具和品牌详情是新增功能URL，不给已有关键词第二主归属。

| 功能 | URL | 真实实现与验收 |
|---|---|---|
| 全站搜索 | /search/ | 以构建期索引检索品牌、文章、套餐；搜索结果URL不索引；空结果真实提示 |
| 智慧选购助手 | /tools/match/ | 输入预算、周期、流量、设备；实际过滤匹配项，未知不视为支持；不强推主推品牌 |
| 套餐比较 | /tools/compare/ | 选择2–4个实际套餐，统一周期、额度、权益；可清空选择 |
| 年付/优惠计算 | /tools/cost/ | 元转分计算，标价×已确认适用折扣，年付除12；无效输入拒绝 |
| 流量估算 | /tools/traffic/ | 明确十进制GB与Mbps；GB=Mbps×秒÷8000；说明估算不等于实际用量 |
| 订阅兼容筛选 | /tools/compatibility/ | 按套餐、设备、协议、证据状态筛选；不把官方客户端等同于第三方支持 |
| 购买风险清单 | /tools/checklist/ | 用户可勾选退款、续费、有效期、设备、资料核对；本地存储非敏感状态 |
| 证据查阅 | /evidence/ | 原始来源、历史测试条件、图表数据、状态与局限；无数据展示测试方法 |

工具页具备服务端/静态HTML说明、使用示例、错误态及无JS基本资料。不要收集私人订阅URL、账号、IP或密钥。比较参数页不入sitemap；搜索结果noindex且允许抓取指令生效。

## 5. SEO 关键词与独立 URL

60个原词完整保留无编号，归并为22组唯一主页面。优先级为战略判断，不代表Bing实际搜索量。不要使用meta keywords堆砌，不把内部词清单输出在前端。

# 机场宝典｜SEO关键词与页面归属

原始60个关键词，全部保留、无编号、唯一主归属。优先级为编辑战略，不是搜索量。带2026词的常青页面只使用真实年度资料区块；不足以形成独立价值时不另建年度子页。

## 机场宝典｜机场推荐与选购决策指南

URL：`/`｜优先级：SSS

- 机场宝典
- 机场推荐宝典
- 机场选购宝典
- 机场大全宝典

内容边界：长期核心入口，快速选择、方法和资料边界，不复制推荐子页。

## 2026机场宝典｜年度机场选购资料归档

URL：`/annual/2026/`｜优先级：SSS

- 2026机场宝典
- 2026机场推荐宝典
- 2026科学上网宝典
- 机场宝典2026
- 2026机场推荐大全
- 2026热门机场推荐
- 2026年底机场推荐
- 2026年度机场精选
- 机场推荐2026

内容边界：以截至2026-12-01资料为基础，年度未结束时注明截止日期，不冒称全年总结。

## 机场推荐｜按需求选择网络服务

URL：`/recommend/`｜优先级：SS

- 机场推荐
- 机场大全
- 优质机场推荐
- 靠谱机场推荐
- 精品机场推荐
- 付费机场推荐

内容边界：给出需求分组及证据，编辑推荐与客观排序分离。

## 机场怎么选｜完整选购宝典

URL：`/guide/choose/`｜优先级：SSS

- 2026机场选购指南
- 机场哪个好
- 机场怎么选

内容边界：预算、流量、设备、退款、线路、短期体验；2026词只关联真实年度资料。

## 机场排行榜｜编辑推荐与可核证数据

URL：`/rankings/`｜优先级：SS

- 机场排行榜
- 机场排名
- 2026机场排行榜

内容边界：解释排序方法，数据排名仅在证据充分时发布；年度词由真实2026分区承接。

## 稳定机场推荐｜如何评估长期稳定性

URL：`/recommend/stability/`｜优先级：SS

- 稳定机场推荐
- 长期稳定机场推荐
- 2026稳定机场推荐

内容边界：提供多时段方法及来源，缺少可比记录不输出稳定性榜。

## 便宜机场推荐｜低预算套餐选择

URL：`/recommend/budget/`｜优先级：SS

- 便宜机场推荐
- 性价比机场推荐
- 2026便宜机场推荐
- 2026性价比机场推荐

内容边界：比较实际应付和折月、额度及限制，不把优惠假设当实价。

## 高速机场推荐｜性能证据与选购

URL：`/recommend/speed/`｜优先级：S

- 高速机场推荐
- 2026高速机场推荐

内容边界：解释速度与延迟；测试条件不同不排名。

## 高端机场推荐｜高预算选购研究

URL：`/recommend/premium/`｜优先级：S

- 高端机场推荐
- 2026高端机场推荐

内容边界：以具体权益和服务条款比较，不用价格推断质量。

## 专线机场选购知识｜线路与套餐核对

URL：`/guide/lines/`｜优先级：A+

- 2026专线机场推荐

内容边界：本站只做购买决策摘要，完整专线研究由专线机场项目独立负责；不建立同质专题。

## 机场套餐宝典｜价格与周期比较

URL：`/prices/`｜优先级：SS

- 机场套餐宝典
- 2026机场套餐对比

内容边界：真实价格、流量、付款周期、按量包、适用条件。

## 机场优惠码｜优惠使用与结算说明

URL：`/coupons/`｜优先级：SS

- 2026机场优惠码

内容边界：读取用户确认的优惠码和适用条件，星岛梦折扣未确认。

## 机场购买宝典｜付费前的检查清单

URL：`/guide/buy/`｜优先级：SS

- 机场购买宝典
- 2026机场购买指南

内容边界：购买前确认价格、退款、订阅权限，公开推广关系。

## 机场使用宝典｜使用和维护指南

URL：`/guide/usage/`｜优先级：S

- 机场使用宝典
- 机场教程宝典
- 2026机场使用教程

内容边界：使用流程、维护、安全与帮助；不重复百科定义。

## 机场订阅宝典｜订阅与设备适配

URL：`/guide/subscription/`｜优先级：S

- 机场订阅宝典
- 机场节点宝典

内容边界：授权订阅、格式与权限；不发布私人链接、令牌或免费节点。

## 机场新手宝典｜第一次选购路线

URL：`/guide/beginners/`｜优先级：S

- 机场新手宝典

内容边界：从预算和设备入手的决策路线，不做同义词独立页。

## 机场避坑宝典｜风险与购买安全

URL：`/guide/safety/`｜优先级：SS

- 机场避坑宝典
- 2026机场避坑指南

内容边界：不承诺绝对安全；说明预付风险、退款、隐私及证据。

## 科学上网宝典｜网络服务选购知识

URL：`/guide/network/`｜优先级：A+

- 科学上网宝典
- 翻墙机场宝典
- 魔法梯子宝典
- 科学上网机场推荐
- 魔法机场推荐

内容边界：通用网络服务概念、选购及合法合规提示，避免夸大能力。

## 机场VPN宝典｜服务类型与适用需求

URL：`/guide/vpn/`｜优先级：A+

- 机场VPN宝典
- VPN机场推荐

内容边界：区分代理服务和VPN产品，按需求比较，不做无证据的安全保证。

## Clash机场宝典｜套餐订阅兼容性

URL：`/clients/clash/`｜优先级：S

- Clash机场宝典

内容边界：按套餐权限而不是品牌推断；仅官方可核验下载来源。

## 小火箭机场宝典｜苹果设备选购注意事项

URL：`/clients/shadowrocket/`｜优先级：S

- 小火箭机场宝典

内容边界：专注购买前设备与订阅核对，不复制小火箭专站教程。

## 机场知识宝典｜选购所需网络知识

URL：`/knowledge/`｜优先级：S

- 机场知识宝典

内容边界：从选购问题组织知识，不复制机场百科词典。


## 6. 首页与年度 SEO

- 首页 Title：机场宝典｜机场推荐、套餐对比与选购指南
- H1：机场宝典 · 一站式机场选购与实用知识指南
- Description：机场宝典整理20家机场品牌资料、套餐价格、优惠码与订阅权限，提供预算匹配、购买风险检查及网络知识，帮助读者依据实际需求选择。
- Canonical：https://jichangbaodian.blog/；HTML lang=zh-CN；独立OG、必要Twitter卡片、可访问的站点图标。Title、Description 按页面意图写，不套同一模板重复。
- 2026集中归档 /annual/2026/，保留所有用户2026词；截至2026-12-01不能宣称完整全年评测。真实历史内容保留，不自动刷新日期。首页不锁死年份。2027独立页面 /annual/2027/ 仅作为未来候选，用户未要求立即建设，取得实际独立内容后再发布，禁止复制年度文章换年份。
- 对2026搜索词映射到常青页的情况：在页面真实2026资料区块回答并链接年度中心；不得为同一个意图制作另一篇换年份的页面。栏目、专题及文章间用相关锚文本内链；不强制跨站互链。

## 7. 20家品牌数据库和真实性

原始合并MD为资料基础，不修改源文件。读取品牌索引、每家7章节、全部价格表、历史测试及来源。索引中的相对独立资料链接是源资料目录参考，不直接作为前端链接。生成结构化数据并按品牌ID关联；开发必须实际解析/人工映射与源表逐行校验。

| 编辑顺序 | 品牌 | 优惠码及状态 | 指定推广链接 | 品牌URL |

|---:|---|---|---|---|

| 01 | 灵动云 | `ld888` · 8折（用户已核实） | https://varnexa.lingdongaff.com/#/?code=cRtb57aR | /brands/lingdong/ |

| 02 | 暮光加速 | `mm88` · 8折（用户已核实） | https://varnexa.twilightaff.com/#/?code=luS59IhK | /brands/twilight/ |

| 03 | 微风网络 | `weifeng90` · 8折（用户已核实） | https://edp01.breezenetaff.com/#/?code=F0crqQRA | /brands/breezenet/ |

| 04 | 飞猫云 | `flycat888` · 8折（用户已核实） | https://flycat1.flycatvipaff.cc/#/?code=SK6P7LMM | /brands/flycat/ |

| 05 | 大佬云 | `dly88` · 8折（用户已核实） | https://a01vipaff.dalaoyunaff.com/#/?code=RNCroNb4 | /brands/dalaoyun/ |

| 06 | FLYV | `fly20` · 8折（用户已核实） | https://varnexa.flyvaff.com/#/?code=1SNK0si6 | /brands/flyv/ |

| 07 | 浪网 | `lw888` · 8折（用户已核实） | https://varnexa.wavenetaff.com/#/?code=83nv1H9D | /brands/wavenet/ |

| 08 | 隐形人 | `yxr888` · 8折（用户已核实） | https://varnexa.invisibleaff.com/#/?code=sFTDwta2 | /brands/invisible/ |

| 09 | 梯子云 | `tzy888` · 8折（用户已核实） | https://tizi2.lingdongaff.com/#/?code=NSTRhs22 | /brands/tiziyun/ |

| 10 | 无忧连接 | `woyou666` · 8折（用户已核实） | https://wep01.worryfreeaff.com/#/?code=DZHPwBkv | /brands/worryfree/ |

| 11 | Firefly | `firefly` · 8折（用户已核实） | https://vip02.fireflyaff.com/#/?code=qISCW40b | /brands/firefly/ |

| 12 | 全球云 | `qq88` · 8折（用户已核实） | https://n3oplhjnm.quanqiugttt1.club/#/?code=0S8ZW2TQ | /brands/quanqiuyun/ |

| 13 | 唯兔云 | `rabbit` · 8折（用户已核实） | https://fast.v2yunvipaff.com/#/?code=oRLBciX6 | /brands/v2yun/ |

| 14 | U1S1 | `U1S1` · 8折（用户已核实） | https://pkdj7.vipaff.cc/#/?code=BTu09GMB | /brands/u1s1/ |

| 15 | Sogo云 | `SOGO10000` · 8折（用户已核实） | https://jbvfh.sogotztz2.sbs/#/?code=N5RI4FQU | /brands/sogo/ |

| 16 | 跨界云 | `kuajie` · 8折（用户已核实） | https://vip02.kuajieaff.com/#/?code=JwJ3erLP | /brands/kuajie/ |

| 17 | 闪跃 | `shanyue` · 8折（用户已核实） | https://vip02.flashleapaff.com/#/?code=3davlewm | /brands/flashleap/ |

| 18 | 灵猫网络 | `lingmao` · 8折（用户已核实） | https://vip02.civetaff.com/#/?code=hYsychWj | /brands/civet/ |

| 19 | 光速云 LightSpeed | `AMM` · 8折（用户已核实） | https://mdlky.gsyaff.com/#/?code=F7n0RNQb | /brands/lightspeed/ |

| 20 | 星岛梦 StarDream | `nmw888` · 用户指定；公开参考新人9折，未验券 | https://vip05.xdmaffvip.com/#/?code=8OfXD5OF | /brands/stardream/ |

- 前12家固定编辑展示，灵动云第一；13–20本项目沿用资料顺序。固定排序是商业/编辑安排，不能称独立性能榜。客观排序以真实可比字段计算；缺失不填0，不混用不同测试条件。推广链接添加 rel="sponsored"，清晰披露推广关系和品牌运营关系；不冒充官方，不伪造用户评价。梯子云链接目的品牌存在源资料警示，原样保留但在归属核实前不作为有效购买按钮；其他链接也需核查，不通过不改造链接。
- 19家8折为用户确认，星岛梦 nmw888 仅指定优惠码（公开参考新人9折、未验券）；无忧 woyou666。适用套餐未确认不算折后最低价。年付折月=总年付/12，旁边注明一次支付金额；按量包总量不可当月流量。历史不同价目不混合；限定价格标注有效范围和未核实状态。
- 灵动云破晓、凌霄可向客服申请第三方订阅，其他档以官方客户端为主；不能将所有套餐标为Clash、小火箭可用。节点地区、线路、运营史、退款、在线状态按来源及范围标注，不能从宣传推断真实表现。
- 数据模型最少包含 Brand{id,name,aliases,editorOrder,affiliateUrl,affiliateStatus,sourceRefs}, Plan{id,brandId,name,trafficValue,trafficUnit,trafficScope,cycleMonths,priceFen,currency,priceStatus,restrictions,sourceRefs}, Coupon{code,discountRate|null,verificationSource,applicability}, Evidence{type,sourceUrl,observedAt|null,conditions,scope,confidence,limitations}; nullable字段必须区别未知和0。原始金额含起价或特价必须保留限定语；不用不确定数值参与最低价筛选。真实来源 URL、历史日期不得抹除；统一资料核查日仅代表源文件核查日，不是本次现场验券。
- 未提供本站自有截图，历史测试注明第三方来源和原始条件。导入用户真实截图时记录测试工具、日期、地点/运营商（适当匿名化）、节点、指标、来源及局限，隐藏IP、令牌、账号等。无授权不得复制图片、文章、仓库或商标资产。

## 8. 原创内容首批30篇

将以下30篇作为本次建议首批规模，栏目主页面直接承载对应文章，不额外制造同主题文章URL。未满足证据与独立价值则保留草稿，不能为了凑数上线。核心长文建议1000–1800字，完整答案优先。

| 文章标题 | URL | 独立内容任务 |

|---|---|---|

| 机场怎么选：预算、流量、设备的决策顺序 | `/guide/choose/` | 决策流程与核对清单 |

| 第一次购买机场需要准备什么 | `/guide/beginners/` | 新手购买前检查 |

| 机场购买宝典：付款前必须确认的条款 | `/guide/buy/` | 退款、有效期、续费 |

| 机场使用宝典：日常维护与问题记录 | `/guide/usage/` | 日常维护与求助 |

| 机场订阅宝典：客户端与套餐权限 | `/guide/subscription/` | 订阅隐私及兼容性 |

| 机场避坑宝典：长周期预付的风险 | `/guide/safety/` | 风险及安全 |

| 科学上网宝典：网络代理服务基础 | `/guide/network/` | 概念与合法使用 |

| 机场与VPN如何按需求区分 | `/guide/vpn/` | 产品边界 |

| Clash机场宝典：购买前检查兼容性 | `/clients/clash/` | 套餐级证据 |

| 小火箭机场宝典：苹果设备选购清单 | `/clients/shadowrocket/` | 设备与订阅 |

| 机场知识宝典：阅读套餐前必须知道的术语 | `/knowledge/` | 选购术语 |

| 机场推荐：不同需求的候选套餐 | `/recommend/` | 预算、设备、使用场景 |

| 机场排行榜如何阅读才不会误判 | `/rankings/` | 编辑排序与数据排序 |

| 如何判断机场长期稳定性 | `/recommend/stability/` | 多时段证据 |

| 便宜机场如何兼顾预算与流量 | `/recommend/budget/` | 实际总价与限制 |

| 高速机场：延迟与吞吐的区别 | `/recommend/speed/` | 可比性能证据 |

| 高端机场：更高价格是否值得 | `/recommend/premium/` | 权益与服务 |

| 如何核对专线套餐权益 | `/guide/lines/` | 线路证据范围 |

| 机场套餐宝典：月付年付和按量对比 | `/prices/` | 费用口径 |

| 机场优惠码怎么核对和使用 | `/coupons/` | 折扣适用范围 |

| 2026机场宝典：年度资料与选购回顾 | `/annual/2026/` | 截止日期及实际档案 |

| 年付折月不等于月付：价格阅读指南 | `/articles/annual-vs-monthly/` | 结算金额与月均区别 |

| 如何估算一个月需要多少GB | `/articles/traffic-budget/` | 单位、速率、使用时长 |

| 不限时流量包是否适合低频备用 | `/articles/pay-as-you-go/` | 总量与有效期 |

| 买错套餐后如何记录问题并咨询客服 | `/articles/support-checklist/` | 订单信息及隐私 |

| 如何阅读一张网络测速截图 | `/articles/read-speedtest/` | 测试条件与局限 |

| 多设备家庭选购时如何核对连接限制 | `/articles/device-limits/` | 设备数与同时连接 |

| 如何检查订阅链接泄露风险 | `/articles/subscription-privacy/` | 令牌保护与安全 |

| 优惠价为何不一定是最低实际成本 | `/articles/discount-cost/` | 周期和流量权益 |

| 更换网络服务前的迁移检查清单 | `/articles/migration-checklist/` | 合法授权、资料与续费 |

每篇必须有独立问题、直接答案、必要的真实套餐/示例、边界和来源、相关内链；作者身份使用真实提供资料，不虚构实际用户经历、评价、学历、所在地或测试。FAQ建议至少20条真实选购问题，分布在相应页面，不大量复制同一问题；例如年付折月是否月付、8折是否所有套餐适用、流量如何重置、退款在哪里核对、订阅能否共享、官方客户端是否等于Clash支持、专线是否一定高速、怎样读测速图、节点数是否在线数、为什么不发布私人订阅链接。回答根据品牌实际条款、数据或明确的通用方法生成。

## 9. Bing 技术 SEO 与性能

- 核心内容静态HTML/SSR输出；禁仅JS加载正文或依赖登录后展示SEO内容。每页唯一明确H1、逻辑H2/H3、main/nav/article/section、实际href链接、可访问面包屑。禁止隐藏文本、关键词堆砌、门页、伪原创、误导重定向、批量垃圾页。
- 规范域名HTTPS，统一尾斜线策略，www/非www与HTTP跳转在部署时核验；canonical绝对URL且指向真实200可索引页面。不存在页面返回真正404，不用SPA fallback假200。站点地图仅真实200、允许索引、canonical自身的正式页；lastmod仅实际实质更新。robots.txt明确允许必要资源、声明sitemap，测试环境noindex不泄露至生产。
- 结构化数据 WebSite、BreadcrumbList、Article按页面事实生成；FAQPage仅真实可见问答且适用时使用，不保证富结果；无真实评价不生成Review/AggregateRating，不伪造Product Offer或组织资质。
- Bing Webmaster Tools真实所有权验证：支持用户提供的BingSiteAuth.xml或合法验证方式，不生成假token。IndexNow使用用户提供/生成并实际部署的有效key及对应key文件，仅提交新增/变更/删除的正式URL；部署前仅验证流程，未经授权不联网提交或改DNS。HTTP成功仅表示通知，不等于收录。
- 性能目标：有条件测试移动端LCP≤2.5s、CLS≤0.1、INP≤200ms（实地数据未取得时不得将实验室指标冒充实际）。静态HTML核心内容、小体积JS、图片明确尺寸、按需hydration；搜索索引按需加载。使用实测报告而不是承诺分数。
- 发布后用Bing站长工具URL检查、抓取/索引报告、搜索表现跟踪核心词，区分展示、点击、CTR及平均位置；按市场、设备和日期观察，不能把一次搜索当稳定前三。先修索引与内容问题再扩张；不使用虚假点击或批量重复提交。

## 10. 代码执行与发布门槛

1. 盘点实际仓库、依赖、脚本、品牌数据及UI资产。建立实现计划但必须继续实际实现。
2. 数据结构和校验先行：20唯一品牌ID、20原始链接、20优惠码、前12顺序、价格及周期来源；对照源文件校验20条链接大小写及邀请码；60关键词唯一归属、22主URL唯一；首页30模块均可用。
3. 实现模板、导航、文章及工具；实际写首批正文，数据不足的页面不进入导航/Sitemap/索引，不使用空壳；任何草稿与限制写入报告。
4. 根据实际 package.json 使用正确包管理器和锁文件，运行 build、typecheck、lint、单元测试；新站提供上述脚本或说明等价命令。不得以echo成功代替测试。检查依赖安全问题并报告无法修复部分。
5. 单元测试：价格分计算、年付折月、优惠券适用未知、流量单位、一次性包、未知兼容、无匹配及重复ID。E2E：搜索、过滤、比较、计算、返回、导航、移动菜单、键盘、错误态；实际浏览器测试320、375、768、1024、1440、1920宽度，检查字体、溢出、控制台错误。
6. 构建后遍历输出HTML/本地服务器，检查所有公开路由状态、站内链接、H1/title/description/canonical、无JS正文、重复正文和sitemap一致性、robots、图片、结构化数据。不得把外部链接未验当已验。核查真实来源、商业披露、隐私。未具备外部环境时标明未执行。
7. 输出 IMPLEMENTATION_REPORT.md、SEO_AUDIT.md、DATA_AUDIT.md，记录实际命令、退出码、检查数量、失败项及修复、已发布/草稿URL和真实阻塞。没有浏览器、部署权限、凭证时不伪造测试；提供本地启动及部署说明。未经授权禁止推送、部署、DNS修改和向Bing提交。保留既有用户修改，不覆盖其他项目。
8. 维护计划：每次资料变化更新原始数据引用及相关页面，复查价格、优惠、证据；按需更新sitemap和IndexNow。没有真实变化不要改日期。定期按真实站长数据迭代，不设虚假排名KPI。

## 11. 参考来源

- Bing Webmaster Guidelines：https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a
- Bing URL Submission：https://www.bing.com/webmasters/help/URL-Submission-62f2860b
- Bing 重复内容说明：https://blogs.bing.com/webmaster/2025/12/Does-Duplicate-Content-Hurt-SEO-and-AI-Search-Visibility/
- Codex AGENTS.md工作流：https://developers.openai.com/cookbook/examples/codex/iterating-development-workflows-with-codex
- 公开同类页面观察（非Bing实际排名、非独立测评）：https://www.jichangmiao.com/ 、https://jichangl.world/ 、https://maijichang.com/ 。仅研究内容形式，不复制文章或采用其价格覆盖指定MD。
- 当前未取得本站真实测试原图、真实Bing搜索量、现有仓库或独立UI模板文件。配色数值、8工具、10页面模板和30篇首发为本次建议规划，不是用户额外硬性数量。未开发网站，验收均为待执行。

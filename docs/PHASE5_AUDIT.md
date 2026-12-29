# AMOS Phase 5 — 第一步：V5 现有战役全面审计

审计日期：2026-12-30  
审计基线：`main`  
基线合并提交：`7dbd6163c365488d59cf063cb3040d9b98fefcb9`  
正式 HTML：`AMOS_Operation_Frozen_Bastion_V5_fixed.html`  
HTML Blob SHA：`08e628269238f07c65233424c2acb1ea133e8ceb`  
审计分支：`phase-5-long-campaign-audit`

> 本文件记录静态源码审计结果。审计期间没有修改 V5 正式 HTML，也没有改动 `main`。自动化浏览器工作流已检查其测试范围，但本次审计尚未重新执行浏览器测试，因此不把静态审计描述为运行时验收。

---

## 1. V5 当前结构盘点

### 1.1 地图和据点规模

从正式版源码统计：

| 内容 | 当前数量 | 说明 |
|---|---:|---|
| 战略设施 | 18 | 4 个核心战略设施、14 个其他保障设施 |
| 防御据点 | 52 | 包括观察哨、掩体、机枪点、反装甲阵地、炮位、指挥节点等 |
| 战壕/交通壕图形 | 35 | 当前主要以矩形工事段绘制 |
| 防线/阵地群 | 11 | 以折线形式绘制，按战役时间出现或淡出 |
| 部队单位 | 152 | 由 24 组前线单位（136 个单位）、3 个机场空降单位和 13 个支援/指挥单位构成 |
| 战役章节 | 35 | 时间范围 0–120 个内部时间单位 |
| 战略/局部地图场景 | 12 类 | 战略地图、弹药库/工厂/核电站/船厂/机场/敌方指挥部等局部场景 |

### 1.2 已有系统

- 战略地图和多种设施局部地图。
- 18 处战略设施及设施状态、控制权显示。
- 52 个防御据点的控制状态标记。
- 11 条防线、35 段战壕/交通壕和工程障碍。
- 152 个部队单位，包含步兵、装甲、炮兵、侦察、医疗、后勤和指挥等编制。
- 部队行军、撤退、压制、伤亡、失能、投降和逃离等时间演算。
- 设施争夺、毁灭、损失继承和战役叙事。
- 海空力量、舰队、铁路炮列车、炮击和环境余波。
- 时间轴、播放速度、场景切换、地图拖动缩放和音效。
- 手机横屏/桌面浏览器自动化诊断工作流。

---

## 2. 主要审计发现

### A-01：战略地图信息密度过高（高优先级）

**现状：**
- 52 个防御据点会在战略地图上持续绘制军标。
- 防御据点名称在标签图层开启时全部同时绘制。
- `drawFrontControl()` 又为这 52 个据点分别叠加控制权圆环。
- 18 个设施名称始终绘制；核心设施状态文字也不受普通标签开关完整控制。
- 11 条防线名称、部队名称、部队状态、路线名称、交战区域名称同时参与显示。
- 地图没有根据缩放等级隐藏普通标签、合并密集标记或进行标签避让。

**影响：**
地图拥挤并非单纯由缩放比例造成，而是战略层同时显示了太多战术层信息。放大地图后，标记尺寸虽然反向缩小，但标签数量没有减少，因此仍然会出现文字密集、互相覆盖的问题。

**建议：**
- 保留所有现有据点坐标和内容。
- 建立战略、区域、局部三级信息密度。
- 战略层聚合普通据点，显示区域名称和数量。
- 区域层显示具体据点，但采用标签避让和按需显示。
- 局部层才展示全部工事、战壕和具体战斗信息。
- 选中对象时再显示完整名称、状态和详情。

### A-02：“地名与番号”图层开关不完整（高优先级）

**现状：**
- 普通防御据点名称、部队名称等受 `layers.labels` 控制。
- 但 `drawFacilities()` 无条件绘制全部设施名称。
- 4 个核心设施的状态标签也始终绘制。
- 因此关闭“地名与番号”后，地图仍会残留大量设施文字。

**影响：**
用户无法通过现有图层开关真正关闭全部地名/番号，容易误以为地图图层失效。

**建议：**
将设施名称、设施状态、部队名称、阵地名称拆成可控的信息类别；至少保证“地名与番号”开关行为一致。战略设施的图标可保留，但名称应服从标签策略。

### A-03：缩放只有反向尺寸补偿，没有信息层级（高优先级）

**现状：**
- 地图缩放范围为 0.65× 至 3.8×。
- `markerCounterScale()` 使用反向幂函数缩小标签和图标。
- 这只能改变尺寸，不能减少显示对象。
- 远景和近景显示的文字种类基本相同。

**影响：**
缩放不会自动降低远景信息密度；放大时虽然文字更小，但仍然存在大量文字；缩小时图标和文字反而更大，更容易挤在一起。

**建议：**
引入明确的视图等级/LOD：
- 远景：战略区域、战线、核心设施、部队群。
- 中景：区域据点、主要部队、路线和交战区。
- 近景：单个据点、工事、部队名称和战术细节。
- LOD 切换要有稳定阈值和少量滞回，避免缩放时闪烁。
- 保留 V5 反向尺寸补偿作为各级视图内的辅助机制，而不是唯一解决办法。

### A-04：战役时间单位和显示日期存在重大歧义（阻断长期时间轴设计）

**源码事实：**
- 时间变量 `t` 的范围为 0–120。
- 时间轴滑块范围为 0–1200，内部换算为 0–120。
- `fmtDay(v)` 当前使用 `Math.floor(v * 38)`。
- 因此内部时间 120 显示为 D+4560，而不是 D+120 或 D+108。
- 部队、设施、战役章节、音效和战场效果使用的仍是 0–120 这一内部时间刻度。

**影响：**
此前对战役长度的口头描述与源码的日期换算不一致。若直接把章节时间从 120 改成 210，可能进一步放大日期错乱。长期战役重构前必须先确定唯一的时间单位。

**建议：**
第三步时间轴重构前先确定规范：建议让内部战役时间直接以“战役日”表示，范围改为 D+0 至 D+210；章节、单位、设施、后勤、音效和局部事件统一使用同一时间单位。所有旧事件先建立明确映射，不允许只改滑块最大值或日期显示公式。

### A-05：战役章节存在重复时间点（中高优先级）

**源码事实：**
- 35 个章节中，两个不同事件都使用内部时间 `t=22`：“机场地面争夺”和“防线崩溃”。
- 章节数组随后按时间排序。
- 当前章节选择逻辑只返回时间上最后一个满足条件的章节。

**影响：**
两个事件无法在同一个单值章节显示机制中同时成为当前章节；其中一个标题会被另一个覆盖。机场地面争夺和外围防线崩溃之间也缺少独立时间窗口。

**建议：**
将章节标题与战役事件分开：一个时间点可以有多个事件记录，但章节阶段应有明确边界；必要时给两个事件分配不同时间，并保留各自的过程。

### A-06：部队和设施状态主要由硬编码时间阈值驱动（高优先级）

**现状：**
- `unitState()` 根据固定时间、单位 ID、阵营、编制和预设路线计算状态。
- 伤亡与战斗力通过固定公式和设施损失时间阈值计算。
- `defenseSiteControl()` 主要根据据点坐标所在区域和固定时间段决定控制权。
- `facilityControl()` 通过设施名单和固定时间点决定争夺、占领或毁灭。
- 资产出现、铁路炮列车移动、火力支援和环境余波也由固定时间窗口触发。

**影响：**
当前系统适合重建一条确定性的既定战役，但并不是真正由战场结果驱动的开放式模拟。延长战役时，若只增加更多时间阈值，会使规则越来越难维护，也容易出现单位、设施和叙事互相矛盾。

**建议：**
逐步把战役事件、单位行动、设施状态和战斗结果整理为数据驱动的事件/状态模型。继续保留确定性重建能力；不要在第五阶段一次性把全部系统推倒重写。先挑选一段代表性战斗做可验证的纵深化样板。

### A-07：部队行军已有路线插值，但缺少长期行动阶段（中高优先级）

**现状：**
- 已有路径长度计算、折线路径插值、压制期间暂停机动、撤退路线和不同单位速度。
- 但单位的行动起止时间、交战窗口、撤退命令和结局仍以固定时间参数为主。
- 休整区间由固定的 `intermissions` 定义。

**影响：**
V5 已经解决一部分瞬移问题，但还不能自然表达数周的集结、补给、轮换、维修、恢复和再次投入战斗。

**建议：**
将行军、集结、交战、撤退、整补和重新部署定义为连续行动阶段；每个阶段有开始条件、持续时间、结束条件和对单位状态的影响。

### A-08：局部设施地图存在模板化内容（中优先级）

**现状：**
- 多个新设施局部地图共用通用地形轮廓、通道和防御点模板。
- 多数设施使用相同的 10 个通用防御支撑点位置和最多 8 个通用守备单位位置。
- 设施内部的布局文字和图形主要用于表现设施类型，尚未全部与战略地图中的真实单位状态、据点状态关联。

**影响：**
局部地图可以提供进入设施内部的视觉体验，但不同设施之间的战术结构容易显得相似；局部地图中的守备单位也不一定能反映战略层真实部队部署。

**建议：**
不需要马上重画所有局部地图。先确定哪些核心设施需要独立战术布局，并逐步让局部地图的部队、损毁和控制状态继承战略层状态。

### A-09：全图重绘是手机性能风险点（中高优先级）

**现状：**
- 每次 `render()` 都执行 `world.replaceChildren()`，然后重新创建当前场景全部 SVG 图形和事件监听。
- 播放时通过累积器将完整 SVG 重绘限制在约 30 FPS。
- 战略地图同时绘制大量据点、部队、标签、路线和动态效果。

**影响：**
30 FPS 限制减少了重绘频率，但每次重绘仍会重新创建整棵 SVG 子树。第五阶段增加事件和单位后，手机端 CPU、内存分配和触控响应可能成为瓶颈。

**建议：**
- 先做性能基线测量，再决定是否优化渲染架构。
- 静态地形、工事和标签图层尽量复用。
- 动态单位和战斗效果分层更新。
- 避免每个时间帧都重建不变的地图对象。
- 对长时间播放、场景切换和地图拖动分别测量。

---

## 3. 当前自动化测试覆盖情况

现有 GitHub Actions 工作流为：

`.github/workflows/amos-browser-diagnostics.yml`

已定义的自动化覆盖包括：
- Playwright Chromium。
- 手机横屏视口 905×411。
- 桌面视口 1440×900。
- 地图初始渲染、拖动、场景切换和设施内部地图。
- 单位压制、撤退、伤亡累计、失能状态不复活。
- 防御据点与设施控制权变化。
- 18 处战略设施最终状态。
- 兵种军标、飞机、舰艇、铁路炮列车。
- 设施火灾和余烟的时间轴确定性。
- 音效开关。
- 地图缩放时标签和图标反向缩放。

**当前测试缺口：**
- 尚无 D+180～D+210 的长期战役测试。
- 尚无战略/区域/局部三级 LOD 测试。
- 尚无标签碰撞/重叠率测试。
- 尚无 150+ 单位长期运行的性能基准。
- 尚无真正的后勤资源持续消耗与补给中断回归测试。
- 尚无多个事件同一时间发生时的事件列表/排序测试。

Phase 4 开发分支在正式合并前的浏览器诊断曾通过；正式合并后没有确认重新执行了新的 workflow run。本次静态审计也没有重新运行 Playwright。

---

## 4. 第五阶段实施建议（由审计结果导出）

### 必须先处理的基础问题
1. 统一战役时间单位，确认 D+ 日期换算。
2. 解决章节重复时间点和章节/事件混用问题。
3. 先修复标签图层开关不完整的问题。
4. 建立战略、区域、局部三级 LOD 规则。
5. 保护 52 个现有据点及其地理关系，不以删除据点作为首选减负方式。

### 长期战役架构方向
1. 保留 V5 确定性时间轴回退能力。
2. 把固定时间阈值逐步整理成数据驱动的事件与状态。
3. 以一段代表性战斗验证长期行动流程。
4. 再扩展到补给、轮换、多兵种协同和多战线。
5. 先测量再优化，避免盲目重写渲染系统。

---

## 5. 本步骤结论

**审计结论：V5 的地图内容和战役表现已经较丰富，但当前战略地图的信息密度、时间单位定义和硬编码时间状态模型，是第五阶段必须正面解决的三个核心问题。**

建议开发顺序仍按正式计划书的八步执行，但第二步视觉重构需要优先落实 A-01 至 A-03；第三步时间轴重构必须先解决 A-04 和 A-05；长期模拟机制的扩展应以 A-06 至 A-09 的审计结果为依据。

**本次审计未修改正式 HTML，未删除任何据点，未改变任何战役事件或 main 分支。**


## Phase 5 Step 2 implementation and validation record

**Development branch:** phase-5-map-visual-hierarchy  
**Draft review:** https://github.com/bolimaomao/amos/pull/2

### Implemented

- Strategic view aggregates the 52 defense sites into eight geographic defense-region clusters. The audited distribution remains: North 9, West 5, Central 7, East 3, Port 10, Ammunition 6, Factory 7, Wolf Ridge 5.
- Strategic units aggregate by region and faction. The initial campaign state produces 11 formation clusters; clicking one zooms into its regional deployment and opens a formation detail panel.
- Regional view restores all 52 individual defense-site markers. Clicking a region lists every site in that region with control counts; clicking a site shows its region, tier, type, owner, and original coordinates.
- Local view restores trenches and detailed fortifications, and shows labels only for sites in the visible map area. Site labels use backing plates, collision-aware placement, leader lines when displaced, viewport-aware scaling, and safe in-map margins.
- Site tiers are explicitly distinguished: major positions / key fire nodes, ordinary support points, and temporary observation / warning positions.
- Core strategic facilities retain persistent names. Non-core facility abbreviations are deferred to local view. Unit names and detailed state text appear on selection; branch-specific unit glyphs remain visible.
- The label-layer toggle hides ordinary site labels. A dedicated LOD badge identifies strategic, regional, and local views.
- Fixed a mobile horizontal overflow caused by the timeline's long text forcing the map wider than the 905px viewport.
- Fixed reset-view event handling so the camera reset also redraws the correct strategic LOD.

### Preservation check

The following source-data blocks were compared byte-for-byte with the V5 main branch and are unchanged:
- defenseSites
- facilities
- defenses
- chapters
- unitBuild

No defense site, strategic facility, chapter, campaign event, coordinate, or unit-build definition was removed or rewritten by Step 2. This step changes presentation and selection behavior only.

### Automated validation

Successful GitHub Actions runs:
- Pull-request run: https://github.com/bolimaomao/amos/actions/runs/52587841400
- Push run: https://github.com/bolimaomao/amos/actions/runs/52587833500

Both run the browser diagnostics at 905×411 mobile landscape and 1440×900 desktop.

| Metric | Mobile landscape | Desktop |
|---|---:|---:|
| Document width | 905px | 1440px |
| Map width | 905px | 960px |
| Strategic region clusters | 8 | 8 |
| Strategic formation clusters | 11 | 11 |
| Defense sites represented | 52 | 52 |
| Strategic non-numeric name labels | 13 | 21 |
| Regional individual site markers | 52 | 52 |
| Local individual site markers | 52 | 52 |
| Visible local site labels | 12 | 14 |
| Minimum local label height | 16.4px | 16.4px |
| Site-label overlaps | 0 | 0 |
| Site labels clipped by map viewport | 0 | 0 |
| Site labels remaining with label layer off | 0 | 0 |

The strict browser diagnostic also passed with no captured browser console or page errors.

### Acceptance status

**Automated and screenshot review: passed. Real-device phone review: pending.**

Do not mark Step 2 fully accepted and do not start Step 3 until the user has checked the development-branch preview on their phone in landscape and approved the map hierarchy. Keep main unchanged.

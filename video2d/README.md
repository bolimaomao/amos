# AMOS 2D Documentary Studio

独立于 AMOS 战役推演页面的 2D 战役纪录片制作中心。

## 多地点重点战场事件演出

- 新增多设施事件组调度：仅将 AMOS 权威设施状态事件（`authority=amos_facility_state`）中、在同一短时间窗内发生且涉及不同重点设施的记录编组成组；同一设施的重复状态不会重复占用演出队列。
- 事件组触发时冻结连续播放的战役时间，并按设施逐个演出；每个地点先回到战略地图定位，再展示外围结构、符合条件时的内部结构示意、设施状态，最后转向下一个地点。
- 只有权威事件文本明确记录外围防线突破、失守或攻入内部等证据时才进入内部结构阶段。普通交战、爆炸或控制权变化本身不会被擅自解释成“外围已突破”。
- 多地点演出全部完成后，战役时间从冻结点继续推进；不重新模拟、不跳过时间，也不因演出时长改变单位或设施状态。
- 正式 MP4 渲染使用独立的 presentation-time 映射：在输出时间轴中为事件组插入真实演出时长，战役模拟时间保持冻结；视频总时长和环境音轨同步延长，不把多地点演出压缩成单帧或覆盖掉。
- 内部地图继续明确标记为结构示意，不生成未被 AMOS 记录的室内兵力位置、交战路线或伤亡。
- 单地点事件仍沿用原有短时设施特写；普通单位交战和机动仍沿用原有自动镜头。逐帧 JPEG/MJPEG 采集与 AMD AMF 编码核心不变。
- 自动化覆盖合成的弹药库+机场同步事件组、地点顺序、外围/内部进入条件和阶段推进；真实导出数据的事件组也会检查是否存在重复地点。

## 独立表现层：可选电影化画面修饰

- 新增 `documentary-effects.js`，作为独立于战役地图绘制逻辑的表现层模块；以屏幕坐标绘制轻量冷色暗角、克制的冰晶漂浮粒子和取景角标。
- 工作台新增“电影效果：开/关”按钮。关闭后只停用装饰效果，不影响原始地图、单位、设施、事件、镜头规划、字幕或音轨。
- 效果按战役时间确定性计算，不使用随机帧状态，不生成爆炸、命中、伤亡、单位或设施状态等战役事实。
- 模块暴露独立启停与诊断接口，自动化会检查脚本加载、绘制调用、关闭回退和重新启用。
- 新增模块不依赖第三方库；原始 AMOS 导出器、JPEG/MJPEG 逐帧采集、FFmpeg 时间戳与 AMD AMF/libx264 编码链保持不变。
- 若某台设备或浏览器不适配新增表现层，可在工作台直接关闭“电影效果”，继续使用原有画面。


## 当前里程碑：M4 / 完整纪录片片头、战役叙事与尾声

- 新增电影化片头与片尾卡：片头展示战役名称、纪录片范围与 AMOS 数据来源；片尾引用最终章节标题并明确战役记录结束。两者不添加未经模拟记录支持的历史事实。
- CI 检查片头与最终章节尾卡都能从真实战役数据正确生成。

## 前一里程碑：M3 / 战役叙事编排 + 电影化 2D 战场演绎

- 新增数据驱动的战斗氛围：交战单位位置显示克制的交战脉冲，受压制单位位置显示扬尘，已记录损失单位位置显示残余烟尘。
- 设施状态明确包含起火/受损等记录时，在设施原始坐标显示烟尘或火光；效果随战役时间轴变化。
- 新增 `audio_cues`：从 AMOS 原有播放音效逻辑提取 16 个有明确来源的空袭、冲击、炮兵和海战提示；渲染器按提示类型生成不同的程序合成音色，并保留 `amos_presentation_only` 标记，不把它们伪装成真实弹道/命中记录。
- 新增 `world_events`：从 AMOS 设施状态时间序列提取真实设施状态变化与控制权变化，带精确采样时间、设施坐标、状态、控制方和源引用；这些事件可在纪录片地图中定位显示，但不被误读为炮弹命中记录。
- 当前 AMOS 推演尚未提供逐发炮弹的权威战损事件记录。导出器现在额外读取原 AMOS 战略地图中明确写出的少量演示落点（雷达站、机场、燃料管廊），作为 `visual_cues` 导出；每条都标记 `authority: amos_presentation_only`，只用于复现原页面已有的演示动画，不得用于推断伤亡、设施损毁或战役结果。真实炮击战损仍需单独建立权威战斗事件。

- 新增可独立开关的风雪粒子与低云阴影层，按战役时间缓慢漂移，不影响任何战役数据。
- 自动化地形锚点测试会读取 SVG 海岸轮廓，并确认 AMOS 导出的全部 18 个战略设施坐标均落在陆地区域内，避免设施漂浮在海面；这只是坐标覆盖校验，不代表地理测绘准确。
- 新增首版南极冰雪地形视觉样板 `assets/antarctic-terrain-sample.svg`，以 1200×800 坐标底图呈现雪山、冰川、冰裂谷、冰原与海岸轮廓；可在未导入战役数据时单独预览。
- Canvas 2D 战场画布在地形底图上按 AMOS 原始地图坐标系叠加真实部队、阵地、设施和路线。
- 使用真实战役导出数据绘制战略地图轮廓、部队单位、阵地线、设施和行动路线。
- 单位位置在相邻关键帧之间插值；伤亡、投降、突围、压制和交战等离散状态只在真实状态转换时刻改变。
- 装甲单位沿真实机动路线逐步留下履带痕迹，步兵沿已走过的路线留下轻微脚印；痕迹随战役时间推进，不改变单位路径。
- 全局地图默认隐藏部队名称，只显示单位符号；镜头放大到战区/局部后，才按当前镜头附近、交战状态、机动状态和关键事件优先级显示有限数量的标签，避免全图文字重叠。
- 单位人员损耗在关键帧之间连续插值；局部镜头中以克制的环形状态标记显示持续减员程度，不会凭空增加单兵伤亡。
- 阵地、战略路线与单位机动路线按其生效时间显示；设施标记根据当前设施状态变化。
- 时间轴、播放/暂停、逐帧前进后退、图层开关、缩放、拖拽平移和全局/战区/当前交战区域镜头预设驱动画面。
- 新增章节与事件驱动的电影镜头规划：章节镜头只依据章节自身标题/名称分类，避免把章节期间发生的任意单位事件误判成整章战斗；真实单位损失/投降/突围、设施控制权变化和关键设施状态优先获得事件特写，常规交战、机动与压制事件只在镜头空档中补位。事件特写至少间隔 2.6 个战役日，单个特写持续 1.8 个战役日后回到章节镜头，降低快速切镜和镜头重叠。自动镜头默认启用，可在工作台手动关闭。\n- 新增结构化叙事卡片：按 AMOS 原始行动记录的“背景与起因 → 行动经过 → 直接结果 → 战局影响”分段呈现；章节标题、战区、参战力量和行动源引用随时间同步，观众不再只看到地图单位移动。\n- 纪录片结尾增加 15 秒战役结果停留镜头：冻结在 D+210 的真实最终态势，给观众时间理解结局；不额外推进或改写模拟。
- 单位图形升级为俯视轮廓：装甲单位具有车体、履带、炮塔与炮管；炮兵、飞机、舰艇、指挥/医疗/后勤和步兵采用不同轮廓，并根据状态轨迹确定朝向。
- 对应 AMOS 原地图中已存在的少量演示落点，在正确时间和坐标显示短促冲击环与烟尘；这些是演示线索，不是模拟战损数据。
- 没有坐标的文本事件只显示为画面事件提示，不会被擅自放置到地图某个地点。
- 当前地形是第一版视觉样板，岛屿轮廓和山脉分布仍属概念美术，不是经测绘的南极真实地形；在接入经过核对的地理底图前，不得把它当成战役真实地理。
- 该样板用于验证画面质感、比例和数据叠加关系；后续仍需用经过核对的地理底图替换，并校准据点、道路、阵地与部队路线。自动镜头、程序合成音效和 4K 输出已完成第一版；更丰富的电影级材质、权威武器/弹道事件、完整音效库、旁白与后期剪辑仍待继续。

## 完整战役叙事结构

完整纪录片的章节编排与事实边界见 [story-outline.md](story-outline.md)。该文档按 AMOS 的六个阶段组织序幕、六个战役部分和尾声，逐项列出行动记录的叙事顺序，并明确区分模拟事实与演示提示。

叙事时间不再把一项行动从发生日一直拉伸到下一项行动发生日。渲染器按该行动可用文本长度分配一个有限的字幕窗口（最多 2.6 个战役日），随后恢复章节/阶段背景，避免让观众误以为单项行动持续了整个间隔。缺失的起因、经过、结果或影响字段仍然留空，不自动补写。

## 第四阶段 / 完整音频与叙事交付能力

第四阶段的制作管线已经整合为一条完整路径，不再拆分成逐项等待验收的小阶段：

- 章节、行动和最终总结段生成结构化旁白时间线，保留 AMOS 来源引用、权威类型、原始战役时间与最终成片时间映射。
- SRT 字幕直接由同一时间线生成，保证字幕与旁白段落共享边界；设施特写插入的额外展示时长也会同步反映在两者时间戳中。
- 环境音与战斗提示按最终 presentation-time 生成；外部音乐可循环铺满全片并设置淡入淡出与增益。
- 正式旁白可通过 `amos.narration-audio.v1` 清单逐段挂接，按段落 ID 对齐，支持增益和淡入淡出；重复段落、缺失文件、无效音频和越界参数会被拒绝。
- 所有音轨统一混合为 48 kHz 立体声，带峰值限制；MP4 输出后再次检查 4K、恒定 30 FPS、精确帧数、音频采样率/声道和音视频时长漂移。
- 旁白音轨清单、SRT、结构化叙事时间线、音频混音审计和逐帧来源审计均作为成片旁路文件保留。

正式素材边界：程序合成环境音/演示提示和自动化音乐测试素材只用于验证技术链路；它们不等于最终电影配乐或真人旁白。正式配音与选定配乐需要对应音频文件，按上述清单接入即可，无需再开发一套混音系统。

默认完整成片规格为 900 秒、3840×2160、30 FPS；短样片仅验证局部渲染和编码链路，不宣称替代完整成片的最终观感验收。正式 900 秒成片仍由 Windows 本机一键制作入口生成，以便利用用户电脑的 RX 7900 XT 和本机硬件编码能力。

## 从 AMOS 导出真实战役数据

1. 打开仓库中的 `AMOS_Frozen_Bastion.html`，进入战役推演页面。
2. 点击顶部的“导出纪录片数据”。导出器读取 AMOS 确定性状态函数，导出 D+001 至 D+210 的半日关键帧，并额外加入章节、行动和单位状态转换时刻。
3. 得到 `amos-frozen-bastion-campaign-v1.json` 后，在本工作台点击“导入战役数据”。
4. 工作台会载入章节、行动事件、单位坐标/状态/战斗力、战略设施、阵地线和行动路线。

导出器不推进战役、不修改推演状态，也不补写不存在的战役结果。单位坐标由 AMOS 原始状态函数计算；人员损耗、死亡、投降、突围、压制和交战标记均保留为独立字段。数据中的 `source_ref` 用于追溯原始 AMOS 数据项。

## 开发原则

1. 战役事实只能来自 AMOS 导出的真实推演数据。
2. 视觉演绎可以补充镜头、地图装饰和非事实性氛围，但不得改变单位状态、行动、伤亡、控制权或结果。
3. 渲染时间与战役时间分离；快放、慢放和镜头剪辑不得改写原始事件时间。
4. 先完成 2D/2.5D，3D 资产接入留给未来重制阶段。

## 连续视频与播放节奏

- 工作台播放不再按关键帧逐格跳转；现在按连续战役时钟推进，并在任意小数时刻对单位坐标、人员损耗和镜头进行插值。
- MP4 输出采用固定 30 FPS 帧时钟，逐帧推进 D+001 至 D+210，再编码为恒定帧率视频；不是把 419 个关键帧直接拼成幻灯片。
- 默认完整纪录片目标 900 秒，约 15 分钟；210 天战役按连续时间演绎，并为每项行动记录分配叙事段落。结尾额外保留 15 秒，在 D+210 最终态势上完成总结。
- CI 的 5 秒样片只用于快速验证 4K 编码、音轨和帧率，完整战役被极度压缩，不能作为最终播放节奏/流畅度的观感样片。

## 本地一键性能诊断

诊断已整理为单入口工作流，不再要求手动导出 JSON 或把文件拖到另一个脚本上。

1. 首次下载完整开发包并解压，保留全部目录结构。
2. 安装 Node.js 22 或更新版本；若尚未安装 FFmpeg，性能诊断仍可运行，但无法检查本机实际可用的 FFmpeg 编码器。
3. 首次运行 `video2d/setup-windows.bat`，自动检查项目资源并安装 Playwright/Chromium。
4. 以后只需双击 `video2d/run-diagnostics-windows.bat`。
5. 程序自动启动本地 AMOS 页面，点击真实的“导出纪录片数据”入口，校验完整战役 JSON，再启动 4K Canvas 性能测试。
6. 完成后在项目根目录生成 `video2d-performance-report.json` 和 `AMOS_DIAGNOSTIC_SUMMARY.txt`。把这两个文件发回对话即可。新版会额外进行有头/无头浏览器对照和一次短 AMF 编码测试；Windows 桌面环境会短暂打开 Chromium 窗口。

可选：双击时可在命令行传入实时捕获秒数（3–60 秒），默认 12 秒。例：`run-diagnostics-windows.bat 20`。

诊断内容包括：
- 4K 3840×2160 Canvas 纯绘制吞吐、平均/P95/最大绘制耗时。
- 浏览器实时 Canvas 捕获帧率、迟到帧比例、编码缓存量和停止排空时间。
- 增加不启用 MediaRecorder 的 4K Canvas 定时循环对照测试，用于区分页面绘制/定时调度瓶颈与视频录制编码瓶颈。
- 分别启动无头 Chromium 与有头桌面 Chromium；有头模式无法启动时会记录原因，不会让整套诊断失败。
- 通过 Chromium CDP 读取 GPU 设备 vendor/device ID、GPU feature status、驱动规避项和视频加速信息；同时记录主 Canvas 2D context attributes。不会盲目添加强制 GPU 参数。
- 独立测量纯定时器循环、4K Canvas 更新时间循环、`requestAnimationFrame` 帧率，以及 `__amosSetTime()` 单次调用耗时，用于定位帧循环瓶颈。
- WebGL renderer 字段来自独立 WebGL 探针，不代表 Canvas 2D 实际使用的 GPU 后端；必须结合 Chromium GPU feature status 和 Canvas 2D context 信息判断。
- 对 FFmpeg 的 `h264_amf` 执行 60 帧 720p 短编码，验证 AMD AMF 是否真正能启动，而不只是检查编码器名称是否存在。
- 浏览器 JS 堆内存、系统内存，以及 `libx264`、`h264_amf`、`hevc_amf` 编码器可用性。

**本流程只导出真实 AMOS 数据并执行诊断，不会启动 15 分钟完整纪录片渲染，也不会修改 AMOS 推演数据。** 完整导出的战役 JSON 会保存在 `video2d/output/`，方便之后正式制作时追溯数据来源。

## Windows 快捷启动

- 首次使用：安装 Node.js 22 或更新版本，然后双击 `video2d/setup-windows.bat`，自动安装 Playwright/Chromium 并检查项目资源。
- 本机性能诊断：双击 `video2d/run-diagnostics-windows.bat`。它会自动导出 AMOS 战役数据并运行诊断，不需要手动准备 JSON。
- 完整纪录片制作：双击 `video2d/produce-documentary-windows.bat`。它会自动导出战役数据并启动 4K 成片渲染。
- 本地预览：双击 `video2d/preview-windows.bat`，预览期间保持命令窗口打开。
- 正式 MP4 渲染需要 FFmpeg；Windows 默认使用桌面 Chromium，并在 AMF 短测通过时优先调用 RX 7900 XT 的 H.264 硬件编码，失败自动回退 libx264。性能诊断本身可在未安装 FFmpeg 时运行，但会将编码器检查标记为不可用。

## 本地预览

建议通过本地 HTTP 服务打开工作台，以保证地形 SVG 与 Canvas 保持同源，后续才能安全进行逐帧视频捕获。Windows 在 `video2d` 上一级目录运行 `python -m http.server 8000`，然后浏览器访问 `http://127.0.0.1:8000/video2d/`。点击“导入战役数据”选择由 AMOS 导出的 JSON 文件。

## 4K 成片渲染（首版管线）

渲染脚本使用 Playwright 驱动独立 Canvas 工作台，以 3840×2160 画布和 30fps 录制完整战役时间轴；Windows 默认启动有头桌面 Chromium，让浏览器使用系统已启用的 RX 7900 XT 等硬件加速设备；Linux/CI 默认仍使用无头模式。可通过 `AMOS_RENDER_HEADLESS=1` 强制无头，或 `AMOS_RENDER_HEADLESS=0` 强制有头。渲染器生成独立 PCM WAV 声轨，再由 FFmpeg 与 4K 画面合成为 H.264/AAC MP4。Windows 上会先进行短 AMF H.264 编码探测，成功后优先使用 AMD 硬件编码；探测或正式编码失败会自动回退到 libx264 软件编码。当前基础声轨包含程序合成的南极寒风，以及从 AMOS 原有播放逻辑提取的 16 个空袭、冲击、炮兵和海战 presentation-only 音效提示；不同提示使用不同的程序合成音色。它们是原页面演示音效，不代表真实武器发射或命中。叙事字幕按真实行动记录分段，并与结构化旁白时间线共用 presentation-time；桌面字幕最多展示六行、移动布局最多四行，超长内容以省略号明确提示。混音器已支持外部音乐循环、淡入淡出与音量控制，以及按 `segment_id` 精确对齐的正式旁白录音清单（`amos.narration-audio.v1`）；最终统一输出 48 kHz 立体声 AAC，并检查音视频时长偏差不超过 150 ms。没有提供旁白录音或正式配乐时，审计会如实标记未接入，不会伪装成已完成。Windows 正式渲染默认会打开 Chromium 窗口，渲染期间不要关闭；如果机器没有可用桌面会话，可设置 `AMOS_RENDER_HEADLESS=1`，但无头模式可能退回软件图形渲染。 画面采集不再使用 MediaRecorder/captureStream：渲染器逐帧设置确定性的 AMOS 战役时刻，等待两次浏览器绘制回调，再对 4K Canvas 截取独立 JPEG 帧；这些帧按顺序写入 MJPEG 帧流，由 FFmpeg 按固定 30 FPS 时间基准编码。这样视频时间戳由帧序号确定，不依赖浏览器录制时钟；最终 MP4 必须通过 ffprobe 的精确帧数校验（输入 600 帧就必须输出 600 帧），否则渲染失败。该方式会增加逐帧截图与磁盘临时文件开销，但优先保证帧序列完整、连续。

在仓库根目录安装 Node.js 依赖并确保 FFmpeg 已加入 PATH：

```bash
npm install playwright
npx playwright install chromium
```

导出 AMOS 战役 JSON 后运行：

```bash
node video2d/render/render-campaign.cjs campaign.json output.mp4 900
```

最后一个参数是成片时长（秒），默认 900 秒（15 分钟）。脚本会启用自动镜头并将战役时间从 D+001 连续演绎到 D+210。首次运行需要 Chromium 和 FFmpeg。4K 渲染对显存/内存、磁盘空间和处理器负载有较高要求；建议先用 5–10 秒做短样片验证。

## 数据接口

接口规范见 `campaign.schema.json`。正式导出格式与渲染器按 `amos.campaign.v1` 对接。


## Windows 一键制作完整纪录片

1. 先运行 `setup-windows.bat`，安装 Playwright Chromium；电脑还需要 Node.js 22+ 和 FFmpeg。
2. 双击 `produce-documentary-windows.bat`。
3. 程序会自动打开正式 AMOS 战役页面、导出完整战役数据，再调用 4K 渲染器制作完整纪录片。
4. 默认时长为 900 秒（15 分钟），输出在 `video2d/output/AMOS_Frozen_Bastion_4K.mp4`；旁边会保留对应的 `.campaign.json`，便于追溯本片使用的战役数据。
5. 也可从命令行指定输出路径和时长：`produce-documentary-windows.bat "D:\AMOS\FrozenBastion.mp4" 900`。

完整渲染采用真实 30 FPS 逐帧捕获，耗时至少接近影片时长，4K 编码还会额外占用时间和磁盘空间。CI 的短样片成功不等于完整 15 分钟成片已经在用户电脑生成；完整制作需在 Windows 本机运行。


## 从 GitHub Actions 下载完整诊断包

每次开发分支的自动化工作流成功运行后，会在 GitHub Actions 的本次运行页面发布一个名为 `amos-2d-diagnostic-package` 的完整 ZIP artifact。打开 [AMOS 2D renderer smoke test 工作流](https://github.com/bolimaomao/amos/actions/workflows/video2d-renderer.yml)，进入最新成功的运行记录，在页面底部 Artifacts 区域下载该压缩包。

同一次运行还会发布 `amos-diagnostics-workflow-smoke`，用于证明一键诊断链路在 CI 环境中能自动导出战役数据并生成报告。**这个 CI 报告只验证工作流可运行，不代表你的 RX 7900 XT 本机性能；本机性能仍要在 Windows 解压包后运行一键诊断取得。**

也可以直接下载开发分支 ZIP：[完整开发分支压缩包](https://github.com/bolimaomao/amos/archive/refs/heads/feature/2d-documentary-studio.zip)。

## 完整开发包下载与资源检查

**不要只下载某一个 BAT、HTML 或渲染脚本。** 工作台需要同一目录结构下的 AMOS 主页面、video2d/index.html、video2d/assets/ 地形 SVG、渲染脚本、数据 Schema 和测试文件。

- [下载完整开发分支 ZIP](https://github.com/bolimaomao/amos/archive/refs/heads/feature/2d-documentary-studio.zip)
- 下载后先完整解压，保留 ZIP 内原有的目录层级；不要把 BAT 单独移动到桌面运行。
- 解压后先双击 video2d/setup-windows.bat。它会先检查必需文件和地形 SVG，再安装 Playwright/Chromium，最后再次验证运行环境。
- 性能诊断和正式渲染的 BAT 入口都会在开始前执行资源预检；缺少必需文件或地形图时会停止，不会带着残缺资源继续渲染。
- 预检脚本为 video2d/check-package.cjs。当前工作台引用的本地地形资源是 video2d/assets/antarctic-terrain-sample.svg，以相对路径加载；因此必须保留 video2d/assets/ 文件夹。

这份 ZIP 是开发分支的完整仓库快照，不是只有几个入口脚本的精简包。PR #10 仍保持 Draft，未合并到 main。


### Local tactical scenes — independent documentary rendering

Facility inserts are scheduled from the exported AMOS facility campaign intervals and state events. At each captured source time, the original page is queried for a structured local tactical presentation model: tactical-unit positions and visible/dead states, tagged route points, local defensive-structure markers, and timed local fire/smoke presentation cues. The documentary renderer redraws those records in its own Canvas visual language. **The original HTML SVG artwork is not inserted into the captured documentary frames.**

Supported scene data includes:
- Ammunition depot: outer and interior scene variants, staged attack groups, defender/attacker positions, and source route geometry. Interior data is requested only after the source breach gate.
- Heavy factory: exterior and interior variants, source defender/attacker positions and movement routes.
- Power station, shipyard, airbase and enemy-HQ scene variants.
- Thirteen support-facility variants: fuel, logistics, radar, medical, water, maintenance, research, residential, food, heating, rescue, icebreaker and materials. Each exports its own named building footprints and inner outlines; the documentary Canvas draws these independently instead of reusing one generic facility floor plan.

**Authority boundary:** local tactical squads, route timings and fire cues are hand-authored source-page presentation scripts. They are exported as `amos_source_presentation`, not promoted to authoritative simulation units, confirmed casualties, weapon hits or independently measured damage. Strategic unit positions and facility outcomes continue to come from the deterministic campaign export. Multi-facility groups remain sequential, the campaign clock is frozen during each group, and the stable JPEG/MJPEG + FFmpeg + AMD AMF render pipeline is unchanged.

The local model contract is `local-tactical-presentation.schema.json`. Each model retains the scene, facility ID, canonical campaign time, legacy source time, authority, source reference, units, routes, defensive markers, facility-specific building footprints and timed local effects. The frame-audit sidecar records native local-scene frames, tactical-unit counts and local-effect counts.

## Phase 1 — source-to-renderer mapping and local battle timeline

The implementation baseline and system-by-system mapping are documented in [SOURCE_RENDERER_MAP.md](SOURCE_RENDERER_MAP.md). The scheduler now prefers the original source-page `facility.campaign.contact / assault / finish` windows instead of relying only on sampled facility status/control changes. Single-facility engagements are retained, and each cutaway frame advances the original AMOS local scene through the source contact → assault → finish milestones. Facility state/control events outside a planned engagement window are retained as separate source-backed inserts; they do not overwrite the planned interval.

The renderer also writes a sidecar file named `<output>.frame-audit.json`. It records every captured frame's presentation/campaign time, active scene, facility ID, phase, source time, native local-scene usage, tactical-unit, route, facility-structure and timed-effect counts, plus per-facility source provenance. This audit distinguishes a source-backed native documentary scene from a fallback schematic.

**This is an implementation step, not a completed visual acceptance claim.** Run the smoke workflow and inspect short ammunition-depot and second-facility samples before starting another full-length render.

### Phase 2A: source-backed strategic operational assets

The campaign export now includes `operational_assets[]` for the original HTML's landing transport groups/craft, aircraft, vessels, rail-artillery trains and returning fleet. The independent Canvas renderer animates those trajectories using their exported source-time windows and writes active asset IDs/frame counts into the frame-audit sidecar.

These are explicitly tagged `amos_source_presentation`: they reproduce the original HTML's displayed animation paths and must not be described as independently simulated platform telemetry, weapon launches or authoritative combat outcomes. Older campaign JSON files remain readable; this collection is optional.

### Phase 2B: persistent damage and environmental aftermath

The original AMOS exporter now carries four persistent damage markers and 13 timed aftermath states (burning/smoldering) for the fuel reserve, factory and shipyard areas. The Canvas renderer reconstructs these effects from the original source-page time windows and the frame audit records which effects are active on strategic frames.

All records use `amos_source_presentation` authority. They reproduce the source HTML's visual layer; they are not new damage calculations, fire propagation, casualty events or facility-control transitions.

### Phase 2C: complete defensive works and front control

The exporter now carries every source defensive site with tier, type, region and sampled ownership; every front region with ownership counts; all obstacle belts/minefields; and the source trench rectangles with their original visibility windows. The Canvas renderer shows regional control rings, individual site markers at closer zoom, obstacle belts and trench geometry. The frame audit records the active defensive layers.

These records are sampled from the original AMOS `defenseSiteControl`, `regionOwnership`, `obstacles`, and `trenches` data. No new capture event or defensive outcome is invented.

**Current acceptance policy:** run the automated GitHub Actions checks after each implementation batch. Do not perform intermediate PC renders or short MP4 reviews unless specifically requested; consolidate visual review into the final integrated release after all systems are implemented.

### Phase 3: combined fire support and strategic combat chronology

The exporter now includes 51 source-page support activities (aircraft routes, repeated artillery streams, naval routes, landing-group routes and impact markers), seven combat zones, six staged Wolf Fang encirclement segments and five phase labels. The renderer animates the source paths and timing; frame-audit records active support and combat chronology IDs.

Repeated source animations retain their period/phase offsets. All these records are tagged `amos_source_presentation`; they are not authoritative weapon launches, hit confirmations, damage or casualty telemetry.
The four source-presentation families are also compiled into a unified, time-sorted `strategic_combat_timeline[]` index (support activities, combat zones, encirclement segments and phase labels). The renderer probes this index and records per-event frame coverage in `strategic_combat_timeline` / `strategic_combat_timeline_frames`; it remains an index of displayed source schedules, not a verified combat-results log.

### Phase 4: exact unit combat state and outcome milestones

Unit keyframes now preserve hidden/landing flags, movement phase, formation ID and planned arrival. The exporter also emits exact unit milestones for movement/combat boundaries, suppression windows, retreat/isolation and terminal destroyed/surrendered/escaped outcomes. These use the original deterministic unit-state logic and are rendered as short source-position pulses; the frame audit records their active IDs.

Unit milestones are tagged `amos_simulation_state`. They do not claim shot-by-shot weapon hit telemetry.

The authoritative unit milestones (`amos_simulation_state`) and facility control milestones (`amos_facility_state`) are also compiled into `simulation_event_timeline[]`. Each entry retains its actor, event type, map coordinate, source reference and display window. This timeline deliberately excludes presentation-only bombardment/support cues. The renderer audits per-event frame visibility and emits expected/covered/unseen counts plus a coverage ratio; facility cutaways count only when the event belongs to the facility being shown.

### Phase 5: exact facility state and control timelines

All 18 source facility plans now export contact, assault (when applicable), finish and campaign-end milestones, plus piecewise-constant status/control windows across the full campaign. Milestones preserve before/after owner and exact status text. The renderer uses these windows for facility marker status/ownership and records active milestone IDs in the frame audit.

Medical and rescue remain explicitly marked as no-direct-assault support facilities; the export does not invent attacks on them.

### Phase 9: documentary camera direction

The source exporter now carries each original chapter's optional camera framing cue as `{x, y, zoom}`. The documentary shot planner uses those cues to guide smooth camera movement across chapter establishing shots and campaign phases. This is a framing reference only: the documentary keeps its own visual identity, typography, map graphics, color grade, effects and editorial pacing rather than copying the source HTML interface.

### Phase 6: original strategic landmass, territory and terrain labels

The exporter now includes all five original `drawBase` landmass/territory SVG paths and all 12 `drawBase`/`drawTerrain` labels, preserving geometry, source time windows, color and font size. The Canvas renderer draws the paths with `Path2D` over the terrain background. The frame audit records active source map layers and labels.

This transfers original landmass/territory geometry and labels. The separate terrain relief sample remains a distinct asset; complete source topographic relief is not yet claimed.

### Phase 7: source battle-audio cue profiles

All 16 original battle-audio cue timestamps and four `playBattleCue` profiles are now exported. The WAV renderer uses the original frequency sweeps, duration, peak gain, oscillator waveform, low-pass filter and noise settings. Noise is deterministic so the same campaign produces repeatable audio. The generated wind/ambience bed remains a separate documentary layer; the source HTML contains no recorded field-audio or music assets.

### Phase 8: landing fleet and return voyage

The source `drawLandingFleet` and `drawFleetReturn` sequences now export three transport-group routes, nine individual landing-craft routes and three returning AMOS vessels. Movement-end and visibility-end times are kept separate so each vessel stops at its source destination but remains visible for the original window. These join the shared support activity renderer; they remain source presentation trajectories, not independent vessel telemetry.

### Native source-geometry reconstruction for local facilities

The local-scene bridge now exports source-derived SVG geometry primitives (paths, rectangles, polylines, lines, circles, ellipses and labels), with presentation roles for runways, docks, building footprints, trenches, defensive rings and linear features from the active AMOS scene group, with per-primitive source references and an explicit `amos_source_presentation` authority label. The renderer reconstructs these primitives in its own documentary Canvas palette; it does not embed the source SVG or copy its original visual styling. This adds source-derived architectural coverage for the ammunition depot, factory, power station, shipyard, airbase and enemy headquarters, as well as the 13 individually laid-out support facilities.

The local tactical schema validates geometry roles and labels. Frame audits now count geometry-bearing frames and total/max source primitives per facility. These remain source-page presentation geometry, not surveyed geography or independent simulation telemetry. The source geometry extraction is not yet a visual acceptance: short facility samples still need captured-frame inspection before the final 4K campaign render.

### Targeted local-facility sample (no full-campaign rerender)

Use the selected-facility launcher to validate one original local battle interval without rendering the full 15-minute documentary:

```bat
video2d\render-facility-sample-windows.bat "video2d\output\AMOS_Frozen_Bastion_4K.campaign.json" ammo "video2d\output\ammo-sample.mp4" 20
video2d\render-facility-sample-windows.bat "video2d\output\AMOS_Frozen_Bastion_4K.campaign.json" factory "video2d\output\factory-sample.mp4" 20
```

Use the matching `.campaign.json` saved next to your completed MP4 (adjust the example path/name if your output file is named differently). The default sample duration is 20 seconds. Each sample schedules only the selected facility's source-backed engagement/state windows; it retains the normal deterministic frame capture and writes a matching `.frame-audit.json` sidecar. Facility IDs are the original export IDs (for example `ammo`, `factory`, `power`, `shipyard`, `airbase`). Do not start another full 15-minute render until these samples and their frame-audit records pass visual review.


### Chapter-to-authoritative-event coverage index

The source export now includes `chapter_event_links[]`, `chapter_event_coverage[]` and `chapter_event_unassigned_ids[]`. Each authoritative unit/facility state event is associated with the nearest source chapter timestamp only when the gap is at most seven campaign days. The mapping method is explicitly `nearest_chapter_by_source_time`; it is a temporal indexing aid, **not** a claim that the chapter semantically explains the event or that narration has been written. Per-chapter rows retain event IDs and separate unit/facility authority counts. Events outside the seven-day threshold remain explicitly unassigned rather than being forced into a chapter. The Playwright workflow validates one-to-one accounting, source refs, authority preservation, time deltas and per-chapter count consistency.


### Authoritative event-driven camera director

The documentary shot planner now builds event inserts from `simulation_event_timeline[]`, rather than reconstructing a second candidate list from presentation-oriented battle/world event arrays. Each selected insert retains its event ID, authority, source reference, actor focus coordinates and (when available) the Phase 1 temporal chapter link. Chapter links provide editorial context only; they do not assert semantic causality. Chapter camera hints remain framing-only and the documentary visual treatment remains independent.

The camera-plan audit reports the complete authoritative event population, selected event IDs, events not selected by the curated spacing policy, per-chapter linked-event/selected-shot counts, and source consistency checks. During rendering, the frame audit records the active camera shot on every frame and reports whether every selected event insert actually appeared in at least one captured frame. This distinguishes events deliberately omitted by editorial spacing from selected shots that the renderer failed to show.


## Documentary production stage 4 — narration and subtitle timing

The first implementation slice builds a source-backed narration timeline from the existing chapter descriptions and the four available operation fields (cause, action, result and campaign effect). It does not invent missing narration. Every segment retains its chapter/operation ID, source reference, source campaign-day interval and authority label.

During rendering, source campaign days are mapped onto the final presentation clock using the same active-story duration and inserted facility-cutaway schedule as the picture/audio timeline. The renderer writes two sidecars beside the MP4:

- `.narration.json`: the structured narration plan, source provenance and exact presentation-time boundaries. Its status explicitly records that voice recording/TTS has not yet been attached.
- `.srt`: subtitle cues generated from the same segment boundaries, including the inserted facility presentation time.

The frame audit records the active narration segment on every frame and reports narration-segment visibility coverage. The facility acceptance workflow checks that the JSON manifest and SRT are both present, source-backed, ordered and time-aligned. This stage establishes the synchronized editorial/voiceover track; actual voice synthesis/recording, mixing, music and final audio mastering remain subsequent work.


### Phase 4: optional source-aligned recorded narration and audio mix

The renderer now accepts an optional external voice-recording manifest through `AMOS_NARRATION_AUDIO_MANIFEST`. Voice files are assigned to exact narration segment IDs from the generated `.narration.json`; unknown IDs, duplicate assignments, missing files, unreadable audio streams and invalid gain/fade settings fail before encoding. Each recording is positioned on the same final presentation clock as the subtitles, including inserted facility cutaways.

Manifest example (paths are relative to the manifest file):

```json
{
  "schema_version": "amos.narration-audio.v1",
  "tracks": [
    {
      "segment_id": "replace-with-an-id-from-the-narration-json",
      "file": "voice/segment-001.wav",
      "gain_db": -3,
      "fade_in_ms": 80,
      "fade_out_ms": 120
    }
  ]
}
```

Run on Windows after preparing the recordings:

```bat
set AMOS_NARRATION_AUDIO_MANIFEST=video2d\output\narration-audio-manifest.json
video2d\render-windows.bat video2d\output\AMOS_Frozen_Bastion_4K.campaign.json video2d\output\documentary-with-voice.mp4 900
```

The renderer resamples voice and generated ambience/effects to 48 kHz stereo, applies per-segment gain and fades, aligns each recording to its segment's presentation start, mixes all tracks and applies a final 0.95 peak limiter. The `.audio-mix.json` sidecar records attached segment IDs, timing, mix status and final audio format. With no manifest, the existing deterministic ambience/effects soundtrack remains unchanged and is explicitly reported as having no recorded narration attached. This is an import/mix path, not a claim that voice recordings or licensed music have already been created. Optional background music is now supported as a separate user-supplied audio file (no copyrighted music is bundled). Set `AMOS_MUSIC_TRACK` to a WAV/MP3/etc. file; the renderer loops it to the final runtime, defaults it to -24 dB, applies 3-second fade-in and 5-second fade-out, and includes it in the same 48 kHz stereo mix/0.95 limiter. Tune with `AMOS_MUSIC_GAIN_DB` (-48 to 0), `AMOS_MUSIC_FADE_IN_SECONDS` and `AMOS_MUSIC_FADE_OUT_SECONDS` (0–30). The audio audit records whether a music bed was attached.

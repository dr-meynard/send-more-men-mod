# SEND MORE MEN — 简体中文汉化、刷兵菜单、性能优化与地图清理

面向 **SEND MORE MEN**（Steam AppID 5571410，已在 v1.11.3 上验证）的独立原生风格 Mod 包。

* **英文说明：** [README.md](README.md)
* **Steam 创意工坊简介：** [WORKSHOP_ZH.md](WORKSHOP_ZH.md) · [WORKSHOP_EN.md](WORKSHOP_EN.md)
* **Steam 创意工坊页面：** https://steamcommunity.com/sharedfiles/filedetails/?id=3856190272
* **仓库：** [dr-meynard/send-more-men-mod](https://github.com/dr-meynard/send-more-men-mod)

所有菜单文字都提供**中文 / 英文**两套，跟随游戏语言（`document.documentElement.lang`）自动切换。

![刷兵菜单](assets/spawn_menu.png)

## 功能

### 1. 刷兵菜单 — `F10` / `Alt+S`

* 选择**阵营**与**军队**（游戏内全部军队，含各时代/DLC 军队）、筛选兵种、选择**数量**（`1 / 5 / 10 / 25 / 50 / 100`）与**阵形**（`横队 / 纵队 / 方阵 / 零散`）。
* **放置: 开** — 左键点地面在光标处刷出所选小队；按 **`B`** 在镜头处刷兵；**集结并治疗本方** 治疗并集结所选阵营的全部单位。
* 将每方兵力上限从 1,000 提升到 **10,000**。

![性能菜单](assets/perf_menu.png)

### 2. 性能与清理菜单 — `F9` / `Alt+P`

一个原生风格窗口内分「性能 / 清理」两个标签页（打开 F10 会让它关闭，反之亦然）：

**性能标签页**

* 实时显示 GPU 字符串与 `FPS · 模拟 ms · 绘制 ms · 单位 · 可见`（直接读取游戏自身的性能数据）。
* 一键预设：**温和优化**（只关闭纯外观项：阴影、天气、景深，降低血腥等级）与**极致性能**（再锁定 LOWEST 画质、75% 渲染比例、不限帧，并停止回放录制），以及**恢复游戏默认**。
* 细项全部使用游戏自带设置键：画质（`自动 / HIGH / MEDIUM / LOW / LOWEST`）、渲染比例（`自动 / 100 / 75 / 60 / 50 %`）、阴影、天气、深度模糊（`关 / 低 / 中 / 高`）、血腥（`完整 / 少 / 关`）、血迹颜色（`默认 / 关`）、视野标记（`自动 / 开 / 关`）、帧率上限（`自动 / 无上限 / 60 / 120`）、**回放录制**（`开 / 关`，立即生效）。
* **应用并重载** 会写入设置并重载游戏（回到主菜单；进行中的战斗会结束）。**不会**改变单位贴图、单位属性和战斗规则。

![清理菜单](assets/cleanup_menu.png)

**清理标签页**

* 每种对象都有**自动消失时间（秒，`0` = 不自动，改完立即生效，无需重载）**与一键**清除**按钮，并实时显示数量：
  * **尸体**
  * **载具残骸**（战车、船、攻城器、载具）
  * **掉落武器**（含盾牌）
  * **残肢/碎屑**
  * **地面血迹**（一键还原整张地表——标准、单缓冲、大图都支持）
* 一键**关闭所有自动清理**。
* 游戏会复活/召唤的尸体（僵尸、感染、吸血鬼夜间复活、死灵法师目标）**始终保留**，不影响玩法。
* 定时清理对某类尸体单独计时；所有项目默认关闭。

### 3. 大量单位时的贴图修复（精灵图集）

游戏单位精灵图集存在硬容量上限（16K 贴图 GPU 为 3,570 格，8K 为 1,785 格）。超出后新刷出的单位仍会正常模拟和战斗，但贴图不再绘制——也就是“贴图隐形”。本版本：

* 将图集扩宽为 4096 px × 每行 42 格（16K GPU 下最多 **7,140 格**）；
* 只为相机视锥内（可见）的单位分配图集格，离开视野立即回收。

已在 3,800+ 单位同场的场景验证：所有可见单位都有格并正常绘制，没有丢贴图。

![图集修复](assets/atlas_fix.png)

### 4. CPU 优化（不改变行为）

* 每 tick 的士气计算复用同一次空间查询（结果完全一致，减少 CPU 开销）。
* 内联 hover/glide 单位判定。
* 可选的**回放录制：关**开关（跳过回放关键帧记录，大战场省一点 CPU；该场战斗不会被回放记录）。
* 安装器为 `SendMoreMen.exe` 设置 Windows **高性能 GPU 偏好**，并给 Electron 加 `force_high_performance_gpu`，混合显卡笔记本会使用独立显卡。

### 5. 简体中文汉化

* 游戏本身自带官方简体中文；本包让游戏**默认以简体中文启动**（修改 `index.html` 中的 `pick:"zh-CN"`），并汉化了 Mod 菜单、兵种名与兵种标签。仍可在 *设置 → 游戏 → 语言* 中切换游戏语言。

## 安装 / 卸载（Windows / Steam）

> 安装或卸载前请先关闭 **SEND MORE MEN**。

* **安装：** 把本仓库解压到**游戏目录之外**的任意位置，运行 **`install_mod.bat`**。它会自动定位 Steam 的 `SEND MORE MEN` 目录，把原始 `resources\app.asar` 备份为 `app.asar.bak`，修补 `app.asar`，复制 `mods\` 到游戏目录，并设置 Windows 高性能 GPU 偏好。
* **手动：** `powershell -NoProfile -ExecutionPolicy Bypass -File installer\patch_asar.ps1 -GameDir "E:\SteamLibrary\steamapps\common\SEND MORE MEN"`
* **卸载：** 运行 **`uninstall_mod.bat`**（恢复 `app.asar.bak`、删除 `mods\` 与 GPU 偏好），或在 Steam 中 *属性 → 已安装文件 → 验证游戏文件完整性*。
* **游戏更新后：** 重新运行 `install_mod.bat`。

## 操作

| 按键 | 作用 |
| --- | --- |
| `F10` / `Alt+S` | 打开 / 关闭刷兵菜单 |
| `F9` / `Alt+P` | 打开 / 关闭性能与清理菜单 |
| `Esc` | 关闭当前菜单 |
| 鼠标左键点地面（刷兵菜单，放置 开） | 在光标处刷出所选小队 |
| `B`（刷兵菜单打开时） | 在镜头中心刷出所选小队 |

游戏在 window 上注册了 `keydown` 捕获监听，会在较晚注册的 Mod 监听之前吞掉 F10 等按键；修补后的 `index.html` 加了一个极早的捕获监听，把按键转给菜单 Mod，所以 `F10` / `F9` / `Esc` / `B` 始终有效。

## 文件

* `mods/loader.js` — 轻量 Mod 加载器（读取 `mods/manifest.json`，调用各 Mod 的 `init`，通过 `window.__smmOnStep` 运行 `stepHooks`）。
* `mods/spawn-menu/index.js` — F10 刷兵菜单；暴露 `window.__smmMenu`。
* `mods/toolbox/index.js` — F9 菜单（性能 + 清理两个标签页）；暴露 `window.__smmToolboxAPI`。
* `mods/perf/index.js` — 性能设置 API；暴露 `window.__smmPerfAPI` 与 `window.__smmPerf`。
* `mods/cleanup/index.js` — 定时/一键地图清理；暴露 `window.__smmCleanupAPI`。
* `installer/patch_asar.ps1` — 安装/修补脚本（图集修复、菜单桥接、清理辅助、按键 hook、中文默认、GPU 偏好）。
* `assets/` — README 与创意工坊页面使用的截图。

## 兼容性 / 注意

* 会修改游戏的 `app.asar`。不要在未重新安装本 Mod 的情况下再叠加其他修改 `app.asar` 的 Mod。
* 游戏更新会覆盖 `app.asar`，更新后请重新运行 `install_mod.bat`。
* 已在 SEND MORE MEN v1.11.3 测试；其他版本可能需要更新安装器中的锚点字符串。
* 性能/清理标签页中除“回放录制”开关外，其余设置都写入游戏自带的 `localStorage` 键，通过重载生效。

## 致谢

* 由 **Dr-Meynard** 独立制作与维护。
* 截图均来自安装本 Mod 后的游戏画面。

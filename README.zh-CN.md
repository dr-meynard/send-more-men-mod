# SEND MORE MEN — 性能与清理包（F9）

**SEND MORE MEN 性能与清理 Mod**（Steam AppID 5571410，在 v1.11.3 – v1.12.3 上测试）：按 **F9** 打开菜单 —— 实时 FPS / 模拟 / 绘制数据、一键性能预设（温和 / 极致 / 恢复默认）、画质 / 渲染比例 / 阴影 / 天气 / 景深 / 血腥 / 帧率上限等开关；清理页可为尸体、残骸、掉落武器、残肢碎屑、地面血迹设置自动消失时间或一键清除，并修复大量单位时贴图消失的图集上限问题，附带 CPU 优化和高性能 GPU 偏好。支持一键 EXE 安装包、中英双语界面。不改单位贴图、单位属性与战斗规则。

* **英文文档：** [README.md](README.md)
* **Steam 创意工坊说明：** [WORKSHOP_EN.md](WORKSHOP_EN.md) · [WORKSHOP_ZH.md](WORKSHOP_ZH.md)
* **Steam 创意工坊页面：** https://steamcommunity.com/sharedfiles/filedetails/?id=3856201367
* **GitHub 仓库：** [dr-meynard/send-more-men-mod](https://github.com/dr-meynard/send-more-men-mod)
* **最新版本：** [v1.2.2](https://github.com/dr-meynard/send-more-men-mod/releases/tag/v1.2.2)

界面文字支持**简体中文 / English**，跟随游戏语言自动切换（`document.documentElement.lang`）。

![性能菜单](assets/perf_menu.png)

## 功能

### 1. 性能与清理菜单 — `F9` / `Alt+P`

一个原生风格窗口内有两个标签页。

**性能页**

* 实时显示 GPU 名称与 `FPS · 模拟 ms · 绘制 ms · 单位数 · 可见数`（使用游戏自带的性能数据）。
* 一键预设：**温和优化**（关闭纯外观特效：阴影、天气、景深，降低血腥程度）、**极致性能**（再锁定 LOWEST 画质、75% 渲染比例、不限帧并停止回放录制），以及 **恢复游戏默认**。
* 细项设置直接使用游戏自带设置项：画质（`自动 / HIGH / MEDIUM / LOW / LOWEST`）、渲染比例（`自动 / 100 / 75 / 60 / 50 %`）、阴影、天气、深度模糊（`关 / 低 / 中 / 高`）、血腥（`完整 / 少 / 关`）、血迹颜色（`默认 / 关`）、视野标记（`自动 / 开 / 关`）、帧率上限（`自动 / 无上限 / 60 / 120`）、回放录制（`开 / 关`，立即生效）。
* **应用并重载** 写入设置并重载游戏（回到主菜单，当前战斗会结束）。单位贴图、单位属性与战斗规则**不会**改变。

![清理菜单](assets/cleanup_menu.png)

**清理页**

* 可分别为以下类别设置**自动消失时间（秒，0 = 不自动，修改后立即生效无需重载）**，每项都有带实时计数的**一键清除**按钮：
  * **尸体**
  * **载具残骸**（战车、船、攻城器械、车辆）
  * **掉落武器**（含盾牌）
  * **残肢 / 碎屑**
  * **地面血迹**（一键完全重置地表 — 标准地图、单缓冲地图与大地图均可用）
* 一键 **关闭所有自动清理**。
* 游戏仍可能复活或召唤的尸体（僵尸、感染者、吸血鬼夜间起身、死灵法师目标）**不会被**自动移除，保留原有玩法机制。
* 定时清理从尸体死亡时开始计时；所有项目默认关闭。

### 2. 大量单位同屏（精灵图集修复）

游戏的单位精灵图集有硬性容量上限（16K 纹理 GPU 上 3,570 格，8K 上 1,785 格）。超过后，单位仍会正常模拟和战斗，但贴图永远不再绘制 —— 也就是“隐形”。本包：

* 将图集扩大到 4096 px × 每行 42 格（16K 纹理 GPU 上最多 **7,140 格**），并
* 只为相机视锥内的单位分配图集格，离开视野时回收。

3,800+ 单位同屏验证：所有可见单位都获得了图集格并正常渲染，无丢失贴图。

![图集修复](assets/atlas_fix.png)

### 3. CPU 优化（不改变行为）

* 每 tick 的士气更新复用一次空间查询替代两次（结果完全一致，CPU 更省）。
* 悬浮/滑翔单位判定内联。
* 可选 **回放录制：关**（跳过回放关键帧记录；大量单位对战时节省 CPU；该场战斗不会被回放记录）。
* 安装器会为 `SendMoreMen.exe` 设置 Windows **高性能 GPU 偏好**，并在 Electron 中启用 `force_high_performance_gpu`，混合显卡笔记本会使用独立显卡。

## 安装 / 卸载（Windows / Steam）

> 安装或卸载前请先关闭 **SEND MORE MEN**。

* **一键安装（推荐）：** 下载 [Releases](https://github.com/dr-meynard/send-more-men-mod/releases/tag/v1.2.2) 中的 **`SMM-Optimization-Installer.exe`**（或直接使用仓库根目录的它）并双击，等待 **DONE** 即可 —— 自动查找游戏、备份 app.asar、打补丁、安装 Mod、设置高性能 GPU 偏好。
* **源码安装：** 将本仓库解压到**游戏目录之外**，运行 **`install_mod.bat`**。它会自动查找 Steam 的 `SEND MORE MEN` 目录，把原始 `resources\app.asar` 备份为 `app.asar.bak`，修改 `app.asar`，把 `mods\` 复制进游戏目录，并设置 Windows“高性能”GPU 偏好。
* **手动安装：** `powershell -NoProfile -ExecutionPolicy Bypass -File installer\patch_asar.ps1 -GameDir "E:\SteamLibrary\steamapps\common\SEND MORE MEN"`
* **卸载：** 运行 **`uninstall_mod.bat`**（恢复 `app.asar.bak`，删除 `mods\` 与 GPU 偏好），或在 Steam 中使用 *属性 → 已安装文件 → 验证游戏文件的完整性*。
* **游戏更新后：** 重新运行一键安装器（或 `install_mod.bat`）。

## 操作

| 按键 | 作用 |
| --- | --- |
| `F9` / `Alt+P` | 打开 / 关闭性能与清理菜单 |
| `Esc` | 关闭菜单 |

游戏在 window 上安装了 keydown 捕获监听，会在 Mod 监听器之前吞掉 F9；补丁版 `index.html` 在 `<head>` 中安装了一个早期捕获监听器转发按键，因此 `F9` / `Esc` 始终可用。

## 文件

* `mods/loader.js` — 轻量 Mod 加载器（读取 `mods/manifest.json`，调用各 Mod 的 `init`，通过 `window.__smmOnStep` 运行 stepHooks）。
* `mods/toolbox/index.js` — F9 菜单（性能 + 清理两个标签）；暴露 `window.__smmToolboxAPI`。
* `mods/perf/index.js` — 性能设置 API；暴露 `window.__smmPerfAPI` 与 `window.__smmPerf`。
* `mods/cleanup/index.js` — 定时 / 一键地图清理；暴露 `window.__smmCleanupAPI`。
* `installer/patch_asar.ps1` — 安装/补丁脚本（精灵图集修复、CPU 优化、清理辅助接口、按键钩子、GPU 偏好）。
* `SMM-Optimization-Installer.exe` — 一键安装器（自解压 exe，内容与本仓库相同）。
* `assets/` — 本 README 与创意工坊页面使用的截图。

## 兼容性 / 注意

* 会修改游戏的 `app.asar`。如需与其他修改 `app.asar` 的 Mod 共存，请最后重新安装本包。
* 游戏更新会覆盖 `app.asar`，更新后请重新运行 `install_mod.bat`。
* 已在 SEND MORE MEN v1.11.3 – v1.12.3 测试（1.11.5 于 2026-12-15 验证，1.11.7 于 2026-12-16 验证，1.12.3 于 2026-12-21 验证）；其他版本可能需要更新安装器中的锚点字符串。
* 性能/清理标签里的设置（回放录制开关除外）存入游戏自己的 `localStorage` 键，通过重载生效。

## 致谢

* 由 **Dr-Meynard** 独立制作与维护。
* 截图来自安装本 Mod 后的游戏画面。

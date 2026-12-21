[h1]优化 — SEND MORE MEN 性能与清理 Mod[/h1]
[b]独立优化 Mod：F9 性能与清理菜单 · 单位图集修复 · 大量单位同屏优化 · 一键 EXE 安装[/b]
[b]Standalone optimization mod with a one-click EXE installer: F9 Performance & Cleanup menu · unit sprite atlas fix · large-battle optimisations[/b]

[h2]下载 / Download[/h2]
GitHub 仓库 / Repository: https://github.com/dr-meynard/send-more-men-mod
Release v1.2.2: https://github.com/dr-meynard/send-more-men-mod/releases/tag/v1.2.2

本创意工坊条目只作为分发页面（游戏创意工坊目前仅支持单位 Mod），完整 Mod 在 GitHub 安装包中。
This Workshop item is a distribution page only (the Workshop currently supports unit mods only). The full mod is in the GitHub package.

[h2]截图 / Screenshots[/h2]
[img]https://raw.githubusercontent.com/dr-meynard/send-more-men-mod/main/assets/workshop/01_perf_menu_zh.jpg[/img]
[img]https://raw.githubusercontent.com/dr-meynard/send-more-men-mod/main/assets/workshop/02_cleanup_menu_zh.jpg[/img]
[img]https://raw.githubusercontent.com/dr-meynard/send-more-men-mod/main/assets/workshop/03_battle_large_army.jpg[/img]
[img]https://raw.githubusercontent.com/dr-meynard/send-more-men-mod/main/assets/workshop/04_perf_menu_en.jpg[/img]

[h2]中文说明[/h2]
[b]SEND MORE MEN 的独立优化 Mod 包[/b]，所有功能可单独开关，不改变单位贴图、单位属性和战斗规则：
[list]
[*][b]F9 / Alt+P 性能与清理菜单[/b]：性能页实时显示 GPU、FPS、模拟/绘制耗时、单位数与可见数；一键预设（温和优化 / 极致性能 / 恢复默认）；可调画质、渲染比例、阴影、天气、深度模糊、血腥、血迹颜色、视野标记、帧率上限、回放录制。清理页可为尸体、载具残骸、掉落武器、残肢/碎屑、地面血迹设置自动消失时间（秒，0 = 不自动），每项可一键清除，也可一键关闭所有自动清理。
[*][b]大量单位同屏优化[/b]：修复精灵图集容量上限导致的“贴图隐形”（3,800+ 单位压力测试，可见单位不再丢失贴图）；CPU 优化（士气空间查询复用、内联判定、可选跳过回放录制）；自动设置 Windows 高性能 GPU 偏好与 Chromium 高性能 GPU。
[*][b]中英双语界面[/b]：菜单语言跟随游戏语言（简体中文 / English）。
[*][b]注意[/b]：会修改 app.asar，请勿与其他修改 app.asar 的 Mod 叠加；游戏更新后重新运行安装器。
[/list]

[h2]使用说明 / Install & Usage[/h2]
[list]
[*]关闭游戏，下载并双击 [b]SMM-Optimization-Installer.exe[/b]（一键安装：自动查找 Steam 游戏、备份 app.asar、安装 Mod 并设置高性能 GPU 偏好）；或把 GitHub 仓库解压到游戏目录之外，运行 [b]install_mod.bat[/b]。
[*]启动游戏：按 [b]F9[/b] 或 [b]Alt+P[/b] 打开/关闭性能与清理菜单，Esc 关闭菜单。
[*]卸载：运行 [b]uninstall_mod.bat[/b]，或在 Steam 中“验证游戏文件完整性”。游戏更新后重新运行安装器。
[*]已在 SEND MORE MEN v1.11.3 – v1.12.3 测试（1.11.5 于 2026-12-15 验证，1.11.7 于 2026-12-16 验证，1.12.3 于 2026-12-21 验证）。
[/list]

[h2]English[/h2]
[b]Standalone optimization mod pack for SEND MORE MEN[/b]. Every feature can be switched independently; unit sprites, unit stats and battle rules are unchanged:
[list]
[*][b]F9 / Alt+P Performance & Cleanup menu[/b]: Performance tab shows live GPU, FPS, sim/draw ms, unit and visible counters; one-click presets (Light / Extreme / reset to game defaults); options for quality, render scale, shadows, weather, depth blur, gore, blood colour, vision markers, frame cap and replay recording. Cleanup tab: set auto-remove time in seconds (0 = off) for corpses, vehicle wrecks, dropped weapons, limbs/debris and ground blood; clear any category instantly, or turn off all auto-cleaning.
[*][b]Large-battle optimisations[/b]: fixes invisible unit sprites caused by the unit sprite atlas capacity limit (stress-tested with 3,800+ units on screen); CPU optimisations (morale spatial-query reuse, inlined predicates, optional replay-recording skip); sets the Windows high-performance GPU preference and Chromium high-performance GPU.
[*][b]Bilingual UI[/b]: the menu follows the game language (Simplified Chinese / English).
[*][b]Note[/b]: edits app.asar — do not stack it with other app.asar mods; re-run the installer after game updates.
[/list]

[h2]安装 / Install[/h2]
[b]Install:[/b] close the game and double-click [b]SMM-Optimization-Installer.exe[/b] (one click: auto-detects the Steam game folder, backs up app.asar, installs the mods and sets the high-performance GPU preference); or unzip the GitHub repository outside the game folder and run [b]install_mod.bat[/b]. Launch the game: F9 or Alt+P toggles the Performance & Cleanup menu; Esc closes it. Uninstall with [b]uninstall_mod.bat[/b] or Steam "Verify integrity of game files". Tested on v1.11.3 – v1.12.3 (v1.11.5 verified 2026-12-15, v1.11.7 verified 2026-12-16, v1.12.3 verified 2026-12-21).

[b]GitHub:[/b] https://github.com/dr-meynard/send-more-men-mod
[b]Release:[/b] https://github.com/dr-meynard/send-more-men-mod/releases/tag/v1.2.2

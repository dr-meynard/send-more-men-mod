# SEND MORE MEN — Performance & Cleanup Pack (F9)

**SEND MORE MEN Performance & Cleanup Mod** — a standalone mod pack for SEND MORE MEN (Steam AppID 5571410, tested on v1.11.3 - v1.12.3): press **F9** for live FPS / sim / draw stats, one-click performance presets and toggles for quality, render scale, shadows, weather, depth blur, gore and frame cap; the Cleanup tab sets timed or one-click removal for corpses, wrecks, dropped weapons, debris and ground blood. Also fixes the sprite-atlas limit that makes units invisible in huge battles, plus CPU optimisations and a high-performance GPU preference. One-click EXE installer, bilingual UI. Unit sprites, unit stats and battle rules are unchanged.

* **Chinese documentation:** [README.zh-CN.md](README.zh-CN.md)
* **Steam Workshop description:** [WORKSHOP_EN.md](WORKSHOP_EN.md) · [WORKSHOP_ZH.md](WORKSHOP_ZH.md)
* **Steam Workshop page:** https://steamcommunity.com/sharedfiles/filedetails/?id=3856201367
* **Repository:** [dr-meynard/send-more-men-mod](https://github.com/dr-meynard/send-more-men-mod)
* **Latest release:** [v1.2.2](https://github.com/dr-meynard/send-more-men-mod/releases/tag/v1.2.2)

All menu text is available in **English and Simplified Chinese** — the menu follows the game language (`document.documentElement.lang`).

![Performance menu](assets/perf_menu.png)

## Features

### 1. Performance & Cleanup menu — `F9` / `Alt+P`

Two tabs in one native-styled window.

**Perf tab**

* Live GPU string and `FPS · sim ms · draw ms · units · visible` readout (from the game's own perf data).
* One-click presets: **Light** (turns off look-only effects: shadows, weather, depth blur, lowers gore) and **Extreme** (additionally locks LOWEST quality, 75% render scale, unlimited FPS and stops replay recording), plus **Reset to Game Defaults**.
* Fine-grained options using the game's own settings keys: Quality (`auto / HIGH / MEDIUM / LOW / LOWEST`), Render Scale (`auto / 100 / 75 / 60 / 50 %`), Shadows, Weather, Depth Blur (`off / low / medium / high`), Gore (`full / low / off`), Blood Color (`normal / off`), Vision Markers (`auto / on / off`), Frame Cap (`auto / unlimited / 60 / 120`), Replay Recording (`on / off`, applied immediately).
* **Apply & Reload** writes the settings and reloads the game (returns to the title screen; an ongoing battle ends). Unit sprites, unit stats and battle rules are **not** changed.

![Cleanup menu](assets/cleanup_menu.png)

**Cleanup tab**

* Per-kind **auto-remove timer in seconds** (`0` = off, applied immediately without a reload) and a one-click **Clear** button with live counts for:
  * **Corpses**
  * **Vehicle wrecks** (chariots, ships, siege engines, vehicles)
  * **Dropped weapons** (and shields)
  * **Limbs & debris**
  * **Ground blood** (one-click full terrain reset — works on standard, single-buffer and big maps)
* One-click **Turn Off All Auto-Cleanup**.
* Corpses the game can still revive or summon (zombies, infected, vampire night rise, necromancer targets) are **never** removed, so game mechanics are preserved.
* Timed cleanup only starts counting for a corpse with the timer; default is off for everything.

### 2. Unit sprites at large scale (sprite-atlas fix)

The game's unit sprite atlas has a hard capacity (3,570 cells on 16K-texture GPUs, 1,785 on 8K). Past it, units are simulated and fight normally but their sprites are never drawn — they become invisible. This package:

* widens the atlas to 4096 px × 42 cells per row (up to **7,140 cells** on 16K-texture GPUs), and
* allocates atlas cells only for units inside the camera frustum and frees them when they leave it.

Verified with 3,800+ units on the field: every visible unit had a cell and rendered correctly, no missing sprites.

![Atlas fix](assets/atlas_fix.png)

### 3. CPU optimizations (behaviour-preserving)

* The per-tick morale update reuses one spatial query instead of two (identical results, less CPU).
* Hover/glide unit checks are inlined.
* Optional **Replay Recording: off** switch (skips replay key-frame recording; saves CPU in huge battles; replays won't capture that battle).
* The installer sets the Windows **High performance GPU preference** for `SendMoreMen.exe` and adds `force_high_performance_gpu` to Electron, so the discrete GPU is used on hybrid laptops.

## Install / Uninstall (Windows / Steam)

> Close **SEND MORE MEN** before installing or uninstalling.

* **One-click install (recommended):** download **`SMM-Optimization-Installer.exe`** from [Releases](https://github.com/dr-meynard/send-more-men-mod/releases/tag/v1.2.2) (or the repository root) and double-click it. Wait for **DONE** — it auto-detects the Steam game, backs up `app.asar`, patches it, installs the mods and sets the GPU preference.
* **Install from source:** extract this repository anywhere **outside** the game folder and run **`install_mod.bat`**. It detects the Steam `SEND MORE MEN` folder, backs up the original `resources\app.asar` to `app.asar.bak`, patches `app.asar`, copies `mods\` into the game folder, and sets the Windows "High performance" GPU preference.
* **Manual:** `powershell -NoProfile -ExecutionPolicy Bypass -File installer\patch_asar.ps1 -GameDir "E:\SteamLibrary\steamapps\common\SEND MORE MEN"`
* **Uninstall:** run **`uninstall_mod.bat`** (restores `app.asar.bak`, removes `mods\` and the GPU preference), or use Steam *Properties → Installed Files → Verify integrity of game files*.
* **After a game update:** rerun the installer (or `install_mod.bat`).

## Controls

| Key | Action |
| --- | --- |
| `F9` / `Alt+P` | Open / close the performance & cleanup menu |
| `Esc` | Close the open menu |

The game installs window-level `keydown` capture listeners that swallow F9 before a late mod listener runs; the patched `index.html` installs a tiny early capture listener that forwards keys to the mod, so `F9` / `Esc` always work.

## Files

* `mods/loader.js` — lightweight mod loader (reads `mods/manifest.json`, calls each mod's `init`, runs `stepHooks` from `window.__smmOnStep`).
* `mods/toolbox/index.js` — F9 menu with Perf + Cleanup tabs; exposes `window.__smmToolboxAPI`.
* `mods/perf/index.js` — performance settings API; exposes `window.__smmPerfAPI` and `window.__smmPerf`.
* `mods/cleanup/index.js` — timed / one-click map cleanup; exposes `window.__smmCleanupAPI`.
* `installer/patch_asar.ps1` — installer/patcher (sprite-atlas fix, CPU optimisations, cleanup helpers, key hook, GPU preference).
* `SMM-Optimization-Installer.exe` — one-click installer (self-extracting; same contents as this repository).
* `assets/` — screenshots used in this README and for the Workshop page.

## Compatibility / Notes

* Changes the game's `app.asar`. Do not stack another `app.asar`-patching mod on top without re-installing this one last.
* Game updates overwrite `app.asar` — rerun `install_mod.bat` afterwards.
* Tested on SEND MORE MEN v1.11.3 - v1.12.3 (v1.11.5 verified 2026-12-15, v1.11.7 verified 2026-12-16, v1.12.3 verified 2026-12-21); other versions may need the installer's anchor strings updated.
* Everything in the perf/cleanup tabs except the replay-recording switch is stored in the game's own `localStorage` keys and takes effect through a reload.

## Credits

* Created and maintained independently by **Dr-Meynard**.
* Screenshots from the game running with the mod installed.

# Steam Workshop — English description (BBCode)

**Suggested title:** SEND MORE MEN — Spawn Menu + Performance Pack + Map Cleanup + Chinese

**Short description (line above the description box):**
Spawn any unit with F10, tune performance with F9, auto-remove corpses, wrecks, lost weapons and blood, and play in Chinese. Native-looking UI in English & 简体中文.

**Description (paste into the Workshop description box as-is):**

```bbcode
[h1]SEND MORE MEN — Spawn Menu, Performance Pack & Map Cleanup[/h1]

[b]Native-looking in-battle menus (English / 简体中文, follows the game language) + 10,000-men battles + a fix for units that disappear at huge army sizes.[/b]

An independent mod pack. Everything is optional and stored in the game's own settings; unit sprites, unit stats and battle rules are not changed.

[h2]Spawn Menu — F10 or Alt+S[/h2]
[list]
[*]Pick any side and army, filter units, choose count (1 / 5 / 10 / 25 / 50 / 100) and formation (Line / Column / Square / Scatter).
[*]Place: ON — left-click the ground to spawn the squad under your cursor.
[*]B — spawn at the camera centre.  Rally & Heal Side — heal and regroup your whole side.
[*]Raises the battle cap from 1,000 to 10,000 men per side.
[/list]

[h2]Performance & Cleanup Menu — F9 or Alt+P[/h2]
[b]Performance tab[/b]
[list]
[*]Live GPU info and FPS / sim ms / draw ms / units / visible counters.
[*]One-click presets: Light (turns off look-only effects) and Extreme (lowest quality, 75% render scale, unlimited FPS, no replay recording), plus Reset to Game Defaults.
[*]Fine options: Quality, Render Scale, Shadows, Weather, Depth Blur, Gore, Blood Color, Vision Markers, Frame Cap and Replay Recording.
[*]Apply & Reload writes the settings and returns to the title screen. Unit sprites and battle rules stay the same.
[/list]
[b]Cleanup tab[/b]
[list]
[*]Auto-remove timers (in seconds, 0 = off, applied immediately) for Corpses, Vehicle Wrecks, Dropped Weapons, Limbs & Debris and Ground Blood.
[*]One-click Clear button per category with live counts; one-click Turn Off All Auto-Cleanup.
[*]Ground Blood clears the whole terrain on standard, single-buffer and big maps.
[*]Corpses that can still revive or be summoned (zombies, infected, vampires at night, necromancer targets) are always kept.
[/list]

[h2]Huge battles[/h2]
[list]
[*]Fixes invisible unit sprites past the sprite-atlas limit: atlas widened to 7,140 cells on 16K-texture GPUs, and cells are allocated only for units inside the camera view.
[*]Tested with 3,800+ units on the field — every visible unit rendered with no missing sprites.
[*]CPU optimizations (morale query reuse, inlined checks, optional replay-recording skip) and automatic Windows "High performance" GPU preference.
[/list]

[h2]Chinese[/h2]
The game starts in Simplified Chinese and the mod menus are Chinese/English. The original game language switch in Settings still works.

[h2]Controls[/h2]
[code]
F10 / Alt+S   Spawn menu
F9  / Alt+P   Performance & Cleanup menu
Esc           Close menu
LMB on ground Spawn selected squad (Place ON)
B             Spawn selected squad at camera
[/code]

[h2]Install[/h2]
[list]
[*]Close SEND MORE MEN, extract the repository outside the game folder and run [b]install_mod.bat[/b].
[*]It finds the Steam game folder, backs up resources/app.asar, patches it, copies the mods folder and sets the high-performance GPU preference.
[*]Uninstall: run [b]uninstall_mod.bat[/b], or verify integrity of game files in Steam.
[*]After a game update, run install_mod.bat again.
[/list]

[b]Note:[/b] this mod patches app.asar — do not stack another app.asar mod on top without reinstalling this one last. Tested on game version 1.11.3.

[b]Credits:[/b] created independently by Dr-Meynard.
```

**Screenshot upload order:** `assets/spawn_menu.png`, `assets/perf_menu.png`, `assets/cleanup_menu.png`, `assets/atlas_fix.png`.

**Tags to pick:** Mods, Gameplay, UI, Utilities, Localization.

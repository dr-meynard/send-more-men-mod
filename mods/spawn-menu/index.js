// F10 spawn menu for SEND MORE MEN (with Simplified Chinese labels).
// The performance + cleanup menu lives in mods/toolbox/index.js on F9.

// 汉化：借用游戏自带 i18n（window.__smmMod.tr），拿不到就原样返回
function tr(s) {
  try {
    const M = window.__smmMod;
    if (M && typeof M.tr === 'function') return M.tr(s);
  } catch (_) {}
  return s;
}

function isZh() {
  try { return String(document.documentElement.lang || '').toLowerCase().startsWith('zh'); } catch (_) { return true; }
}
function L(zh, en) { return isZh() ? zh : en; }

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Exact screen-to-ground unprojection matching fT (FOV 38) + jg (tx, ty, tz, az, el/pitch, dist, lift)
function screenToGround(M, clientX, clientY) {
  const dbg = window.__dbg;
  const cam = dbg && dbg.cam;
  if (!cam) return null;

  const md = typeof M.md === 'function' ? M.md : () => 0;
  const tx = Number.isFinite(cam.tx) ? cam.tx : (cam.mx || 0);
  const tz = Number.isFinite(cam.tz) ? cam.tz : (cam.mz || 0);
  const ty = Number.isFinite(cam.ty) ? cam.ty : md(tx, tz);
  const az = Number.isFinite(cam.az) ? cam.az : 0;
  const dist = Number.isFinite(cam.dist) ? cam.dist : 45;
  const el = Number.isFinite(cam.el) ? cam.el : (Number.isFinite(cam.pitch) ? cam.pitch : 0.62);
  const lift = Number.isFinite(cam.lift) ? cam.lift : 0;

  const cx = tx + Math.cos(az) * Math.cos(el) * dist;
  const cz = tz + Math.sin(az) * Math.cos(el) * dist;
  let cy = ty + Math.sin(el) * dist;
  cy = Math.max(cy, md(cx, cz) + 4) + lift;

  let fx = tx - cx, fy = ty - cy, fz = tz - cz;
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl; fy /= fl; fz /= fl;

  let rx = -fz, ry = 0, rz = fx;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl; rz /= rl;

  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  const w = window.innerWidth || 1920;
  const h = window.innerHeight || 1080;
  const ndcX = (clientX / w) * 2 - 1;
  const ndcY = -(clientY / h) * 2 + 1;
  const tanHalf = Math.tan((38 * Math.PI) / 360);
  const aspect = w / h;

  let dx = fx + rx * ndcX * tanHalf * aspect + ux * ndcY * tanHalf;
  let dy = fy + ry * ndcX * tanHalf * aspect + uy * ndcY * tanHalf;
  let dz = fz + rz * ndcX * tanHalf * aspect + uz * ndcY * tanHalf;
  const dl = Math.hypot(dx, dy, dz) || 1;
  dx /= dl; dy /= dl; dz /= dl;

  if (dy > -0.002) return { x: tx, z: tz };

  let hitY = ty;
  let s = 0;
  for (let i = 0; i < 5; i++) {
    s = (hitY - cy) / dy;
    if (s < 0) return { x: tx, z: tz };
    hitY = md(cx + dx * s, cz + dz * s);
  }
  return { x: cx + dx * s, z: cz + dz * s };
}

function unitTag(uDef) {
  if (!uDef) return L('步兵', 'Infantry');
  if (uDef.mount) return L('骑兵', 'Cavalry');
  if (uDef.rank === 'standard' || (uDef.gear && uDef.gear.banner)) return L('旗手', 'Bannerman');
  if ((uDef.G && uDef.G.officer) || uDef.key === 'officer') return L('军官', 'Officer');
  if (uDef.rank === 'skirm') return L('散兵', 'Skirmisher');
  if (uDef.ranged) return L('远程', 'Ranged');
  return L('步兵', 'Infantry');
}

function spawnSquadAt(M, armyKey, uDef, teamIdx, cx, cz, count, form) {
  const Bb = M.Bb;
  const Sb = M.Sb;
  const ub = M.ub;
  if (!Bb || !Sb || !ub || !ub[teamIdx]) return 0;

  const team = ub[teamIdx];
  const tpl = Object.assign({}, uDef);
  if (!tpl.src) tpl.src = armyKey;

  const f = team.f != null ? team.f : (teamIdx === 0 ? 1 : -1);
  const face = f > 0 ? 0 : Math.PI;
  const Ed = (M.Ed || 112) - 4;
  const cd = (M.cd || 70) - 4;
  const czArena = (window.__dbg && window.__dbg.ter && Number.isFinite(window.__dbg.ter.cz)) ? window.__dbg.ter.cz : 0;

  const sp = uDef.mount ? 2.15 : 1.35;
  const cols =
    form === 'column' ? Math.max(1, Math.min(4, count)) :
    form === 'square' ? Math.max(1, Math.ceil(Math.sqrt(count))) :
    form === 'scatter' ? Math.max(1, Math.ceil(Math.sqrt(count))) :
    Math.max(1, Math.ceil(count / 2));

  let spawned = 0;
  for (let i = 0; i < count; i++) {
    let dx = 0, dz = 0;
    if (form === 'scatter') {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * Math.max(2.2, Math.sqrt(count) * 1.35);
      dx = Math.cos(a) * r;
      dz = Math.sin(a) * r;
    } else {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const rows = Math.ceil(count / cols);
      dx = -f * (row - (rows - 1) * 0.5) * sp;
      dz = (col - (cols - 1) * 0.5) * sp;
    }

    const wx = clamp(cx + dx, -Ed, Ed);
    const wz = clamp(cz + dz, czArena - cd, czArena + cd);

    try {
      const u = new Bb(tpl, teamIdx, wx, wz, null);
      u.face = face;
      u.fteam = teamIdx;
      u.engaged = true;
      Sb.push(u);
      team.total = (team.total || 0) + 1;
      spawned++;
    } catch (err) {
      console.error('[SMM-SpawnMenu] Spawn failed:', err);
      break;
    }
  }
  return spawned;
}

export function init(M) {
  const style = document.createElement('style');
  style.id = 'smm-spawn-menu-style';
  style.textContent = `
    body.smm-sp-placing #gl { cursor: crosshair !important; }

    #smm-sp {
      position: fixed;
      right: 12px;
      top: 52px;
      width: 316px;
      max-height: calc(100vh - 80px);
      display: none;
      flex-direction: column;
      background: #0e110c;
      border: 1px solid #6e6346;
      box-shadow:
        inset 0 0 0 1px #1d211a,
        0 0 0 2px #050705,
        0 8px 20px rgba(0,0,0,0.72);
      color: #e6deca;
      font-family: Silkscreen, "Microsoft YaHei", "Noto Sans CJK SC", ui-monospace, Consolas, monospace;
      font-size: 10px;
      letter-spacing: 0.04em;
      z-index: 9700;
      user-select: none;
    }
    #smm-sp * { box-sizing: border-box; font-family: inherit; }

    .sp-hd {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 7px 9px;
      background: #171b14;
      border-bottom: 1px solid #3c3a2f;
      color: #d8ba68;
      font-size: 11px;
      letter-spacing: 0.08em;
    }
    .sp-bd {
      padding: 8px 9px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      overflow-y: auto;
    }
    .sp-lbl {
      color: #8f8d7a;
      font-size: 9px;
      letter-spacing: 0.08em;
      margin-bottom: -4px;
    }
    .sp-row {
      display: flex;
      gap: 4px;
    }
    .sp-in, .sp-sel {
      width: 100%;
      background: #090b08;
      color: #e6deca;
      border: 1px solid #3b392e;
      padding: 5px 6px;
      font-size: 10px;
      outline: none;
    }
    .sp-in:focus, .sp-sel:focus { border-color: #c8a855; }
    .sp-btn {
      flex: 1;
      background: #1a1e16;
      color: #d8d0ba;
      border: 1px solid #3d3b30;
      padding: 5px 4px;
      font-size: 9px;
      letter-spacing: 0.05em;
      cursor: pointer;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sp-btn:hover { background: #262b20; border-color: #8d7a4a; color: #f2ead4; }
    .sp-btn.on {
      background: #2f2a1a;
      border-color: #c8a855;
      color: #f3d680;
    }
    .sp-btn.place-on {
      background: #27321d;
      border-color: #8fb862;
      color: #d6f0b0;
    }
    .sp-btn.close {
      flex: none;
      width: 22px;
      padding: 2px 0;
    }
    .sp-list {
      max-height: 196px;
      overflow-y: auto;
      background: #090b08;
      border: 1px solid #333228;
    }
    .sp-list::-webkit-scrollbar { width: 6px; }
    .sp-list::-webkit-scrollbar-track { background: #090b08; }
    .sp-list::-webkit-scrollbar-thumb { background: #3f3d30; }
    .sp-it {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      padding: 5px 6px;
      border-bottom: 1px solid #161914;
      cursor: pointer;
      font-size: 9px;
      color: #cfc7b2;
    }
    .sp-it:hover { background: #191d16; color: #f0e8d2; }
    .sp-it.sel {
      background: #2d2718;
      color: #f3d680;
      border-left: 2px solid #c8a855;
      padding-left: 4px;
    }
    .sp-tag {
      flex: none;
      color: #8b8770;
      font-size: 8px;
      border: 1px solid #343328;
      padding: 1px 3px;
    }
    .sp-it.sel .sp-tag { color: #d8ba68; border-color: #8a743b; }
    .sp-div { height: 1px; background: #2a2c24; }
    .sp-msg {
      min-height: 12px;
      font-size: 9px;
      color: #d8ba68;
      text-align: center;
    }
    .sp-hint {
      font-size: 8px;
      color: #7c7a69;
      text-align: center;
      line-height: 1.4;
    }
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'smm-sp';
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  panel.addEventListener('click', e => e.stopPropagation());
  panel.addEventListener('wheel', e => e.stopPropagation());
  document.body.appendChild(panel);

  let open = false;
  let placeMode = true;
  let teamIdx = 0;
  let armyKey = '';
  let unitKey = '';
  let search = '';
  let count = 10;
  let form = 'line';
  let msg = '';
  let msgTimer = null;

  function setMsg(t) {
    msg = t;
    clearTimeout(msgTimer);
    render();
    msgTimer = setTimeout(() => {
      msg = '';
      if (open) render();
    }, 1800);
  }

  function updateCursorClass() {
    document.body.classList.toggle('smm-sp-placing', open && placeMode);
  }

  function headerHtml() {
    return `
      <div class="sp-hd">
        <span>${L('刷兵菜单', 'Spawn Menu')}</span>
        <button class="sp-btn close" data-act="close">X</button>
      </div>`;
  }

  function bindShell() {
    const c = panel.querySelector('[data-act="close"]');
    if (c) c.onclick = () => { open = false; render(); };
  }

  function getSideArmyKey(tIdx) {
    const ub = M.ub || [];
    const A = ub[tIdx];
    return (A && A.D && A.D.key) ? A.D.key : '';
  }

  function getArmiesList() {
    const wt = M.wt || {};
    const sideKey = getSideArmyKey(teamIdx);
    const otherSideKeys = new Set();
    for (const A of M.ub || []) {
      if (A && A.D && A.D.key && A.D.key !== sideKey) otherSideKeys.add(A.D.key);
    }
    const keys = Object.keys(wt).filter(k => {
      const a = wt[k];
      return a && Array.isArray(a.units) && a.units.some(u => u && u.rank !== 'gun' && u.rank !== 'crew');
    });
    keys.sort((a, b) => {
      const ra = a === sideKey ? 0 : otherSideKeys.has(a) ? 1 : 2;
      const rb = b === sideKey ? 0 : otherSideKeys.has(b) ? 1 : 2;
      if (ra !== rb) return ra - rb;
      return String(wt[a].name || a).localeCompare(String(wt[b].name || b));
    });
    return keys;
  }

  function ensureArmy() {
    if (armyKey && M.wt && M.wt[armyKey]) return;
    armyKey = getSideArmyKey(teamIdx) || getArmiesList()[0] || '';
  }

  function getFilteredUnits() {
    const wt = M.wt || {};
    const army = wt[armyKey];
    if (!army || !Array.isArray(army.units)) return [];
    const q = search.trim().toLowerCase();
    return army.units.filter(u => {
      if (!u || u.rank === 'gun' || u.rank === 'crew') return false;
      if (!q) return true;
      const name = String(u.name || u.key || '');
      return name.toLowerCase().includes(q) || String(u.key || '').toLowerCase().includes(q) || String(tr(name)).toLowerCase().includes(q);
    });
  }

  function spawnAtWorld(wx, wz) {
    if (!M.bX || (M.bX.phase !== 'fight' && M.bX.phase !== 'deploy')) {
      setMsg(L('请先开始一场战斗', 'Start a battle first'));
      return;
    }
    const wt = M.wt || {};
    const army = wt[armyKey];
    const uDef = army && army.units && army.units.find(u => u && u.key === unitKey);
    if (!uDef) {
      setMsg(L('请先选择兵种', 'Select a unit first'));
      return;
    }
    const n = spawnSquadAt(M, armyKey, uDef, teamIdx, wx, wz, count, form);
    setMsg(n > 0 ? L(`已刷出 ${n} 个 ${tr(uDef.name || uDef.key)}`, `Spawned ${n} × ${tr(uDef.name || uDef.key)}`) : L('刷兵失败', 'Spawn failed'));
  }

  function spawnAtCamera() {
    const cam = window.__dbg && window.__dbg.cam;
    const cx = cam && Number.isFinite(cam.tx) ? cam.tx : (cam && Number.isFinite(cam.mx) ? cam.mx : 0);
    const cz = cam && Number.isFinite(cam.tz) ? cam.tz : (cam && Number.isFinite(cam.mz) ? cam.mz : 0);
    spawnAtWorld(cx, cz);
  }

  function rallySide() {
    let n = 0;
    for (const u of M.Sb || []) {
      if (u && u.team === teamIdx && u.alive && !u.gone) {
        u.hp = u.hpMax || u.hp;
        u.mor = 100;
        if (u.morS === 'wavering' || u.morS === 'broken') u.morS = 'steady';
        n++;
      }
    }
    setMsg(L(`已集结 ${n} 人`, `Rallied ${n} units`));
  }

  function render() {
    updateCursorClass();
    panel.style.display = open ? 'flex' : 'none';
    if (!open) { panel.innerHTML = ''; return; }

    ensureArmy();
    const armies = getArmiesList();
    const units = getFilteredUnits();
    if (!units.some(u => u.key === unitKey)) {
      unitKey = units[0] ? units[0].key : '';
    }

    const ub = M.ub || [];
    const sideBtns = (ub.length ? ub : [{ team: 0 }, { team: 1 }])
      .map((A, i) => {
        if (!A) return '';
        const t = A.team != null ? A.team : i;
        const label = tr((A.D && (A.D.short || A.D.name)) || `阵营 ${t + 1}`);
        const col = (A.D && A.D.hud) || (t === 0 ? '#6a8ad8' : '#d8604a');
        return `<button class="sp-btn ${teamIdx === t ? 'on' : ''}" data-team="${t}" style="border-left:3px solid ${col};">${label}</button>`;
      })
      .join('');

    const countBtns = [1, 5, 10, 25, 50, 100]
      .map(n => `<button class="sp-btn ${count === n ? 'on' : ''}" data-cnt="${n}">${n}</button>`)
      .join('');

    const formBtns = [
      ['line', L('横队', 'Line')],
      ['column', L('纵队', 'Column')],
      ['square', L('方阵', 'Square')],
      ['scatter', L('零散', 'Scatter')],
    ]
      .map(([k, lbl]) => `<button class="sp-btn ${form === k ? 'on' : ''}" data-form="${k}">${lbl}</button>`)
      .join('');

    const sideKey = getSideArmyKey(teamIdx);
    const armyOpts = armies
      .map(k => {
        const prefix = k === sideKey ? '* ' : '';
        return `<option value="${k}" ${k === armyKey ? 'selected' : ''}>${prefix}${tr(M.wt[k].name || k)}</option>`;
      })
      .join('');

    const listHtml = units.length
      ? units
          .map(
            u => `
          <div class="sp-it ${u.key === unitKey ? 'sel' : ''}" data-unit="${u.key}">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${tr(u.name || u.key)}</span>
            <span class="sp-tag">${unitTag(u)}</span>
          </div>`,
          )
          .join('')
      : `<div class="sp-it" style="justify-content:center;color:#787664;">${L('没有兵种', 'No units')}</div>`;

    panel.innerHTML = headerHtml() + `
      <div class="sp-bd">
        <div class="sp-lbl">${L('阵营', 'Side')}</div>
        <div class="sp-row">${sideBtns}</div>

        <div class="sp-lbl">${L('军队', 'Army')}</div>
        <select class="sp-sel" id="sp-army">${armyOpts}</select>

        <input class="sp-in" id="sp-q" type="text" placeholder="${L('筛选兵种…', 'Filter units…')}" value="${search.replace(/"/g, '&quot;')}" />
        <div class="sp-list">${listHtml}</div>

        <div class="sp-lbl">${L('数量', 'Count')}</div>
        <div class="sp-row">${countBtns}</div>

        <div class="sp-lbl">${L('阵形', 'Formation')}</div>
        <div class="sp-row">${formBtns}</div>

        <div class="sp-div"></div>
        <div class="sp-row">
          <button class="sp-btn ${placeMode ? 'place-on' : ''}" data-act="place">${placeMode ? L('放置: 开', 'Place: ON') : L('放置: 关', 'Place: OFF')}</button>
          <button class="sp-btn" data-act="cam">${L('镜头处 [B]', 'At Camera [B]')}</button>
        </div>
        <button class="sp-btn" data-act="rally">${L('集结并治疗本方', 'Rally & Heal Side')}</button>

        <div class="sp-msg">${msg}</div>
        <div class="sp-hint">${L('左键点地面: 刷兵 &nbsp;|&nbsp; F10: 开关菜单 &nbsp;|&nbsp; F9: 性能与清理', 'LMB on ground: spawn &nbsp;|&nbsp; F10: toggle menu &nbsp;|&nbsp; F9: performance & cleanup')}</div>
      </div>
    `;
    bindShell();

    panel.querySelector('[data-act="place"]').onclick = () => {
      placeMode = !placeMode;
      setMsg(placeMode ? L('点击地面刷兵', 'Click the ground to spawn') : L('鼠标放置已关闭', 'Click-to-spawn OFF'));
    };
    panel.querySelector('[data-act="cam"]').onclick = () => spawnAtCamera();
    panel.querySelector('[data-act="rally"]').onclick = () => rallySide();

    panel.querySelector('#sp-army').onchange = e => {
      armyKey = e.target.value;
      search = '';
      render();
    };

    const inp = panel.querySelector('#sp-q');
    inp.oninput = e => {
      search = e.target.value;
      const pos = inp.selectionStart;
      render();
      const next = panel.querySelector('#sp-q');
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch (_) {}
      }
    };

    panel.querySelectorAll('[data-team]').forEach(b => {
      b.onclick = () => {
        teamIdx = Number(b.dataset.team) || 0;
        const sKey = getSideArmyKey(teamIdx);
        if (sKey && M.wt && M.wt[sKey]) {
          armyKey = sKey;
          search = '';
        }
        render();
      };
    });

    panel.querySelectorAll('[data-cnt]').forEach(b => {
      b.onclick = () => {
        count = Number(b.dataset.cnt) || 1;
        render();
      };
    });

    panel.querySelectorAll('[data-form]').forEach(b => {
      b.onclick = () => {
        form = b.dataset.form;
        render();
      };
    });

    panel.querySelectorAll('[data-unit]').forEach(el => {
      el.onclick = () => {
        unitKey = el.dataset.unit;
        render();
      };
    });
  }

  // Click-to-spawn directly on the battlefield ground under cursor
  window.addEventListener('pointerdown', e => {
    if (!open || !placeMode || e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('#smm-sp, #smm-tb, #hudb, #hudtop, #hudtr, #minimap, #nap-hud-root')) return;
    if (!M.bX || (M.bX.phase !== 'fight' && M.bX.phase !== 'deploy')) return;
    const hit = screenToGround(M, e.clientX, e.clientY);
    if (!hit) return;
    e.stopPropagation();
    e.preventDefault();
    spawnAtWorld(hit.x, hit.z);
  }, true);

  function onMenuKey(e) {
    const ae = document.activeElement;
    const tag = ae && ae.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (ae && ae.isContentEditable);
    if (e.code === 'F10' || (e.altKey && e.code === 'KeyS')) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      open = !open;
      if (open) {
        const t = window.__smmToolboxAPI;
        if (t && typeof t.close === 'function') t.close();
        render();
      } else {
        render();
      }
      return true;
    }
    if (open && e.code === 'Escape') {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      open = false;
      render();
      return true;
    }
    if (open && !typing && e.code === 'KeyB') {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      spawnAtCamera();
      return true;
    }
    return false;
  }
  // The game installs window keydown capture listeners that swallow many keys (F10, Escape,
  // Space, letters...) before a late mod listener can see them. The patched index.html puts an
  // early capture listener in <head> that forwards to this hook, so the menu gets the first look.
  // Chain onto any previous hook so F9 (toolbox) and F10 (this menu) both keep working.
  if (window.__smmKeyHook) {
    const prev = window.__smmEarlyKey;
    window.__smmEarlyKey = function (e) {
      if (onMenuKey(e)) return;
      if (typeof prev === 'function') prev(e);
    };
  } else {
    window.addEventListener('keydown', onMenuKey);
  }

  // API for tests / other mods
  window.__smmMenu = {
    open() { open = true; render(); },
    close() { open = false; render(); },
    isOpen() { return open; },
  };

  console.log('[SMM-SpawnMenu] Ready (F10 / Alt+S spawn menu).');
}

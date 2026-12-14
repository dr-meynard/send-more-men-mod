// Cleanup mod for SEND MORE MEN.
// Optional timed despawn of dead bodies / vehicle wrecks / dropped weapons /
// limbs & debris, plus one-click clearing of each category (and blood decals).
// Nothing here changes unit sprites or battle rules; protected corpses that the
// game may raise again (zombies, vampires, necromancer targets) are never removed
// automatically, so those mechanics keep working.
//
// Settings live in localStorage key "smm-clean-cfg" (seconds, 0 = off).
// The UI is the 清理 / Cleanup tab of the F9 Performance & Cleanup menu (toolbox mod).

function isZh() {
  try { return String(document.documentElement.lang || '').toLowerCase().startsWith('zh'); } catch (_) { return true; }
}
function L(zh, en) { return isZh() ? zh : en; }

const CFG_KEY = 'smm-clean-cfg';

const DEFAULTS = { corpse: 0, wreck: 0, drops: 0, scraps: 0, blood: 0 };

const ITEMS = [
  { id: 'corpse', label: L('尸体', 'Corpses') },
  { id: 'wreck', label: L('载具残骸', 'Vehicle Wrecks') },
  { id: 'drops', label: L('掉落武器', 'Dropped Weapons') },
  { id: 'scraps', label: L('残肢/碎屑', 'Limbs & Debris') },
  { id: 'blood', label: L('地面血迹', 'Ground Blood') },
];

function loadCfg() {
  const cfg = Object.assign({}, DEFAULTS);
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (raw) {
      const obj = JSON.parse(raw);
      for (const k of Object.keys(DEFAULTS)) {
        const v = Number(obj && obj[k]);
        if (Number.isFinite(v) && v > 0) cfg[k] = Math.min(9999, Math.floor(v));
      }
    }
  } catch (_) {}
  return cfg;
}

function saveCfg(cfg) {
  try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
}

let cfg = loadCfg();

// ---------------------------------------------------------------- helpers

function isProtected(u) {
  return !!(u.zombie || u.zRise != null || u.zRiseH != null || u.vRise != null || u.raised || u.skelRisen);
}

function isWreckUnit(u) {
  const T = u.T || {};
  return !!(T.vehicle || T.chariot || T.ship || T.siege);
}

function removeUnit(u, wreck) {
  try {
    const game = window.__smmClean;
    if (wreck && u.chObst) {
      if (game && game.removeObst) game.removeObst(u.chObst);
      u.chObst = null;
    }
    u.gone = true;
    return true;
  } catch (_) {
    return false;
  }
}

function killPart(p) {
  if (!p || p.dying) return false;
  try {
    if (p.claim) {
      const c = p.claim;
      if (c && c.pick === p) c.pick = null;
      p.claim = null;
    }
    const game = window.__smmClean;
    if (game && game.killPart) {
      const ok = game.killPart(p);
      if (!ok) return false;
    } else {
      p.dying = true;
      p.fade = 0;
    }
    return true;
  } catch (_) {
    return false;
  }
}

function partKind(p) {
  if (!p || p.dying) return null;
  if (p.pick === 'w' || p.pick === 'sh') return 'drops';
  return 'scraps';
}

function clearMg(t) {
  if (!t || t.taken) return false;
  try {
    t.taken = true;
    if (t.claim) {
      if (t.claim.mgGo === t) t.claim.mgGo = null;
      t.claim = null;
    }
    if (t.q) killPart(t.q);
    return true;
  } catch (_) {
    return false;
  }
}

function clearBlood() {
  try {
    const game = window.__smmClean;
    if (!game || typeof game.resetGround !== 'function') return false;
    return !!game.resetGround();
  } catch (_) {
    return false;
  }
}

// ---------------------------------------------------------------- scanning

const seenU = new WeakMap(); // unit -> { t }
const seenP = new WeakMap(); // part -> { born, t }
const seenM = new WeakMap(); // mgdrop -> { t }

let clock = 0;
let lastScan = 0;
let lastBlood = 0;
let lastBattle = -1;
let lastBloodFailAt = -10;

function tick(dt) {
  clock += dt;
  const dbg = window.__dbg;
  const bg = dbg && dbg.battle;
  if (bg && bg.n !== lastBattle) {
    lastBattle = bg.n;
    lastBlood = clock;
  }
  if (clock - lastScan < 0.25) return;
  lastScan = clock;

  const units = (dbg && dbg.units) || [];
  const parts = (dbg && dbg.parts) || [];
  const mgs = (dbg && dbg.mgdrops) || [];

  if (cfg.blood > 0 && clock - lastBlood >= cfg.blood && clock - lastBloodFailAt > 2) {
    if (clearBlood()) lastBlood = clock;
    else lastBloodFailAt = clock;
  }

  if (cfg.corpse > 0 || cfg.wreck > 0) {
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u || u.gone || u.alive || isProtected(u)) continue;
      const wreck = isWreckUnit(u);
      const secs = wreck ? cfg.wreck : cfg.corpse;
      if (!(secs > 0)) continue;
      let rec = seenU.get(u);
      if (!rec) {
        seenU.set(u, { t: clock });
        continue;
      }
      if (clock - rec.t >= secs) {
        if (removeUnit(u, wreck)) seenU.delete(u);
      }
    }
  }

  if (cfg.drops > 0 || cfg.scraps > 0) {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const kind = partKind(p);
      if (!kind) continue;
      const secs = cfg[kind];
      if (!(secs > 0)) continue;
      let rec = seenP.get(p);
      if (!rec || rec.born !== p.born) {
        seenP.set(p, { born: p.born, t: clock });
        continue;
      }
      if (clock - rec.t >= secs && p.rest) {
        if (killPart(p)) seenP.delete(p);
      }
    }
  }

  if (cfg.drops > 0) {
    for (let i = 0; i < mgs.length; i++) {
      const t = mgs[i];
      if (!t || t.taken) continue;
      let rec = seenM.get(t);
      if (!rec) {
        seenM.set(t, { t: clock });
        continue;
      }
      if (clock - rec.t >= cfg.drops) {
        if (clearMg(t)) seenM.delete(t);
      }
    }
  }
}

// ---------------------------------------------------------------- API

function counts() {
  const dbg = window.__dbg || {};
  const units = dbg.units || [];
  const parts = dbg.parts || [];
  const mgs = dbg.mgdrops || [];
  let corpse = 0, wreck = 0, drops = 0, scraps = 0;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (!u || u.gone || u.alive || isProtected(u)) continue;
    if (isWreckUnit(u)) wreck++; else corpse++;
  }
  for (let i = 0; i < parts.length; i++) {
    const kind = partKind(parts[i]);
    if (kind === 'drops') drops++;
    else if (kind === 'scraps') scraps++;
  }
  for (let i = 0; i < mgs.length; i++) {
    const t = mgs[i];
    if (t && !t.taken) drops++;
  }
  let blood = 'std';
  try {
    const game = window.__smmClean;
    if (game && game.groundMode) blood = game.groundMode;
  } catch (_) {}
  return { corpse, wreck, drops, scraps, blood };
}

function clearKind(kind) {
  const dbg = window.__dbg || {};
  const units = dbg.units || [];
  const parts = dbg.parts || [];
  const mgs = dbg.mgdrops || [];
  let n = 0;
  if (kind === 'blood') {
    const ok = clearBlood();
    if (ok) lastBlood = clock;
    return ok ? 1 : 0;
  }
  if (kind === 'corpse' || kind === 'wreck') {
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u || u.gone || u.alive || isProtected(u)) continue;
      const w = isWreckUnit(u);
      if ((kind === 'wreck') !== w) continue;
      if (removeUnit(u, w)) { seenU.delete(u); n++; }
    }
    return n;
  }
  if (kind === 'drops') {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (partKind(p) === 'drops' && killPart(p)) { seenP.delete(p); n++; }
    }
    for (let i = 0; i < mgs.length; i++) {
      if (clearMg(mgs[i])) { seenM.delete(mgs[i]); n++; }
    }
    return n;
  }
  if (kind === 'scraps') {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (partKind(p) === 'scraps' && killPart(p)) { seenP.delete(p); n++; }
    }
    return n;
  }
  return 0;
}

function setCfg(patch) {
  for (const k of Object.keys(DEFAULTS)) {
    if (!(k in patch)) continue;
    const v = Number(patch[k]);
    cfg[k] = Number.isFinite(v) && v > 0 ? Math.min(9999, Math.floor(v)) : 0;
  }
  saveCfg(cfg);
  return Object.assign({}, cfg);
}

function resetCfg() {
  cfg = Object.assign({}, DEFAULTS);
  saveCfg(cfg);
  return Object.assign({}, cfg);
}

export function init(M, registry) {
  if (registry && Array.isArray(registry.stepHooks)) {
    registry.stepHooks.push(function cleanupStep(dt) {
      if (dt > 0) tick(dt);
    });
  }
  window.__smmCleanupAPI = {
    DEFAULTS,
    ITEMS,
    cfg: () => Object.assign({}, cfg),
    setCfg,
    resetCfg,
    counts,
    clear: clearKind,
  };
  console.log('[SMM-Cleanup] Ready.');
}

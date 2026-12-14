// Performance settings API for SEND MORE MEN.
// The UI lives in the F9 performance & cleanup menu (toolbox mod); this module only stores
// and applies settings. It never changes unit sprites or battle rules: every
// option is either a "look only" visual setting the game itself ships, render
// resolution/quality, the frame limiter, or the optional replay-recording skip
// (engine patch). Settings are stored under the same localStorage keys the game
// uses; presets/apply reload the page so the game re-reads them exactly as if
// they were changed in Settings. The replay toggle applies immediately.

function isZh() {
  try { return String(document.documentElement.lang || '').toLowerCase().startsWith('zh'); } catch (_) { return true; }
}
function L(zh, en) { return isZh() ? zh : en; }

function readKey(key, def) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? def : v;
  } catch (_) {
    return def;
  }
}

function setKey(key, val) {
  try { localStorage.setItem(key, val); } catch (_) {}
}

function clearKey(key) {
  try { localStorage.removeItem(key); } catch (_) {}
}

const SETTINGS = [
  { key: 'lv-quality', label: L('画质', 'Quality'), def: 'auto', opts: [[ 'auto', L('自动', 'Auto')], ['0', 'HIGH'], ['1', 'MEDIUM'], ['2', 'LOW'], ['3', 'LOWEST']] },
  { key: 'lv-rscale', label: L('渲染比例', 'Render Scale'), def: 'auto', opts: [[ 'auto', L('自动', 'Auto')], ['100', '100%'], ['75', '75%'], ['60', '60%'], ['50', '50%']] },
  { key: 'smm-shadows', label: L('阴影', 'Shadows'), def: 'on', opts: [[ 'on', L('开', 'On')], ['off', L('关', 'Off')]] },
  { key: 'smm-weather', label: L('天气', 'Weather'), def: 'on', opts: [[ 'on', L('开', 'On')], ['off', L('关', 'Off')]] },
  { key: 'smm-tilt', label: L('深度模糊', 'Depth Blur'), def: 'medium', opts: [[ 'off', L('关', 'Off')], ['low', L('低', 'Low')], ['medium', L('中', 'Medium')], ['high', L('高', 'High')]] },
  { key: 'smm-gore', label: L('血腥', 'Gore'), def: 'full', opts: [['full', L('完整', 'Full')], ['low', L('少', 'Low')], ['off', L('关', 'Off')]] },
  { key: 'smm-blood', label: L('血迹颜色', 'Blood Color'), def: 'normal', opts: [['normal', L('默认', 'Normal')], ['off', L('关', 'Off')]] },
  { key: 'smm-vision', label: L('视野标记', 'Vision Markers'), def: 'auto', opts: [[ 'auto', L('自动', 'Auto')], ['on', L('开', 'On')], ['off', L('关', 'Off')]] },
  { key: 'smm-fpscap', label: L('帧率上限', 'Frame Cap'), def: 'auto', opts: [['auto', L('自动', 'Auto')], ['max', L('无上限', 'Unlimited')], ['60', '60'], ['120', '120']] },
];

const REPLAY_KEY = 'smm-perf-noreplay';

// Presets. "温和优化" only turns off things the game labels "a look only";
// "极致性能" additionally locks a lower quality/render scale and stops replay recording.
const PRESETS = {
  gentle: {
    name: L('温和优化', 'Light'),
    hint: L('只关掉光影/天气/景深/流血等纯外观项；单位、战斗规则不变', 'Turns off look-only effects (shadows, weather, depth blur, gore level). Units and battle rules are unchanged.'),
    values: {
      'lv-quality': 'auto', 'lv-rscale': 'auto', 'smm-shadows': 'off', 'smm-weather': 'off',
      'smm-tilt': 'off', 'smm-gore': 'low', 'smm-blood': 'normal', 'smm-vision': 'auto',
      'smm-fpscap': 'auto',
    },
    noreplay: false,
  },
  extreme: {
    name: L('极致性能', 'Extreme'),
    hint: L('再锁定 LOWEST 画质 + 75% 渲染比例 + 不限帧，并停止回放录制', 'Also locks LOWEST quality + 75% render scale + unlimited FPS and stops replay recording.'),
    values: {
      'lv-quality': '3', 'lv-rscale': '75', 'smm-shadows': 'off', 'smm-weather': 'off',
      'smm-tilt': 'off', 'smm-gore': 'off', 'smm-blood': 'off', 'smm-vision': 'off',
      'smm-fpscap': 'max',
    },
    noreplay: true,
  },
};

function currentState() {
  const st = {};
  for (const s of SETTINGS) st[s.key] = readKey(s.key, s.def);
  st[REPLAY_KEY] = readKey(REPLAY_KEY, 'off');
  return st;
}

function ensureBridge() {
  window.__smmPerf = window.__smmPerf || {};
  window.__smmPerf.noreplay = readKey(REPLAY_KEY, 'off') === 'on';
}

function gpuInfo() {
  try {
    const c = document.getElementById('gl');
    if (!c) return L('未知', 'unknown');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return L('未知', 'unknown');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch (_) {
    return L('未知', 'unknown');
  }
}

function perfInfo() {
  try {
    const p = window.__perf && window.__perf();
    if (!p) return '';
    return L(`FPS ${Math.round(p.fps)} · 模拟 ${Math.round(p.sim)}ms · 绘制 ${(p.rig || 0).toFixed(1)}ms · 单位 ${p.units} · 可见 ${p.vis}`, `FPS ${Math.round(p.fps)} | sim ${Math.round(p.sim)}ms | draw ${(p.rig || 0).toFixed(1)}ms | units ${p.units} | visible ${p.vis}`);
  } catch (_) {
    return '';
  }
}

function applyState(st, noreplay) {
  for (const s of SETTINGS) setKey(s.key, st[s.key]);
  setKey(REPLAY_KEY, noreplay ? 'on' : 'off');
  window.__smmPerf = window.__smmPerf || {};
  window.__smmPerf.noreplay = !!noreplay;
}

function resetAll() {
  for (const s of SETTINGS) clearKey(s.key);
  clearKey(REPLAY_KEY);
  window.__smmPerf = window.__smmPerf || {};
  window.__smmPerf.noreplay = false;
}

export function init() {
  ensureBridge();
  window.__smmPerfAPI = {
    SETTINGS,
    REPLAY_KEY,
    PRESETS,
    readKey,
    setKey,
    clearKey,
    currentState,
    applyState,
    resetAll,
    gpuInfo,
    perfInfo,
  };
  console.log('[SMM-Perf] Settings API ready.');
}

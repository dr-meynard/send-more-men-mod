// F9 menu for SEND MORE MEN: performance settings + map cleanup.
// Perf and cleanup modules expose their settings through window.__smmPerfAPI and
// window.__smmCleanupAPI; this module only draws the UI.

function isZh() {
  try { return String(document.documentElement.lang || '').toLowerCase().startsWith('zh'); } catch (_) { return true; }
}
function L(zh, en) { return isZh() ? zh : en; }

function initMenu() {
  const style = document.createElement('style');
  style.id = 'smm-tb-style';
  style.textContent = `
    #smm-tb {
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
    #smm-tb * { box-sizing: border-box; font-family: inherit; }

    .tb-hd {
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
    .tb-tabs {
      display: flex;
      gap: 4px;
      padding: 6px 9px;
      background: #12160f;
      border-bottom: 1px solid #333228;
    }
    .tb-tabs .tb-btn { flex: 1; }
    .tb-bd {
      padding: 8px 9px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      overflow-y: auto;
    }
    .tb-lbl {
      color: #8f8d7a;
      font-size: 9px;
      letter-spacing: 0.08em;
      margin-bottom: -4px;
    }
    .tb-row { display: flex; gap: 4px; }
    .tb-sel {
      width: 128px;
      flex: none;
      background: #090b08;
      color: #e6deca;
      border: 1px solid #3b392e;
      padding: 5px 6px;
      font-size: 10px;
      outline: none;
    }
    .tb-sel:focus { border-color: #c8a855; }
    .tb-btn {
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
    .tb-btn:hover { background: #262b20; border-color: #8d7a4a; color: #f2ead4; }
    .tb-btn.on { background: #2f2a1a; border-color: #c8a855; color: #f3d680; }
    .tb-btn.close { flex: none; width: 22px; padding: 2px 0; }
    .tb-div { height: 1px; background: #2a2c24; }
    .tb-msg {
      min-height: 12px;
      font-size: 9px;
      color: #d8ba68;
      text-align: center;
    }
    .tb-hint {
      font-size: 8px;
      color: #7c7a69;
      text-align: center;
      line-height: 1.4;
    }
    .tb-kv {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 9px;
      color: #cfc7b2;
    }
    .tb-kv > span:first-child { flex: 1; min-width: 0; }
    .tb-num {
      width: 58px;
      flex: none;
      background: #090b08;
      color: #e6deca;
      border: 1px solid #3b392e;
      padding: 4px 5px;
      font-size: 10px;
      text-align: right;
      outline: none;
    }
    .tb-num:focus { border-color: #c8a855; }
    .tb-ro {
      flex: none;
      width: 42px;
      text-align: right;
      color: #8b8770;
      font-size: 9px;
    }
    .tb-flat {
      padding: 5px 6px;
      font-size: 9px;
      color: #8f8d7a;
      line-height: 1.5;
      background: #0b0e0a;
      border: 1px solid #262a21;
    }
    .tb-flat b { color: #d8ba68; font-weight: normal; }
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'smm-tb';
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  panel.addEventListener('click', e => e.stopPropagation());
  panel.addEventListener('wheel', e => e.stopPropagation());
  document.body.appendChild(panel);

  let open = false;
  let tab = 'perf';
  let perfState = null;
  let perfMsg = '';
  let cleanMsg = '';
  let liveTimer = null;

  function headerHtml() {
    const tabs = [['perf', L('性能', 'Perf')], ['clean', L('清理', 'Cleanup')]]
      .map(([k, l]) => `<button class="tb-btn ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`)
      .join('');
    return `
      <div class="tb-hd">
        <span>${L('性能与清理', 'Performance & Cleanup')}</span>
        <button class="tb-btn close" data-act="close">X</button>
      </div>
      <div class="tb-tabs">${tabs}</div>`;
  }

  function bindShell() {
    const c = panel.querySelector('[data-act="close"]');
    if (c) c.onclick = () => { open = false; render(); };
    panel.querySelectorAll('[data-tab]').forEach(b => {
      b.onclick = () => {
        tab = b.dataset.tab;
        if (tab !== 'perf') perfState = null;
        perfMsg = '';
        render();
      };
    });
  }

  function stopLive() {
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
  }

  function startLive() {
    stopLive();
    liveTimer = setInterval(() => {
      if (!open) return;
      if (tab === 'perf') {
        const el = panel.querySelector('#tb-perf-live');
        const api = window.__smmPerfAPI;
        if (el && api) el.textContent = api.perfInfo();
      } else if (tab === 'clean') {
        refreshCleanupCounts();
      }
    }, 500);
  }

  // ---------------------------------------------------------------- perf tab

  function renderPerf() {
    const api = window.__smmPerfAPI;
    if (!api) {
      panel.innerHTML = headerHtml() + `<div class="tb-bd"><div class="tb-flat">${L('性能模块未加载。', 'Perf module not loaded.')}</div></div>`;
      bindShell();
      return;
    }
    if (!perfState) perfState = api.currentState();
    const st = perfState;

    const rows = api.SETTINGS.map(s => {
      const opts = s.opts.map(([v, l]) => `<option value="${v}" ${String(st[s.key]) === v ? 'selected' : ''}>${l}</option>`).join('');
      return `<div class="tb-kv"><span>${s.label}</span><select class="tb-sel" data-pkey="${s.key}">${opts}</select></div>`;
    }).join('');

    const presets = Object.entries(api.PRESETS)
      .map(([k, p]) => `<button class="tb-btn" data-preset="${k}" title="${p.hint}">${p.name}</button>`)
      .join('');

    const replayOn = st[api.REPLAY_KEY] === 'on';

    panel.innerHTML = headerHtml() + `
      <div class="tb-bd">
        <div class="tb-flat">
          <div id="tb-perf-gpu" style="word-break:break-all;">${api.gpuInfo()}</div>
          <div id="tb-perf-live" style="margin-top:4px;">${api.perfInfo() || '—'}</div>
        </div>
        <div class="tb-lbl">${L('一键预设', 'Quick Presets')}</div>
        <div class="tb-row">${presets}</div>
        <button class="tb-btn" data-act="reset">${L('恢复游戏默认', 'Reset to Game Defaults')}</button>
        <div class="tb-hint">${L('预设与细项点“应用并重载”后生效（会回到主菜单）', 'Presets & options take effect after Apply & Reload (returns to the title screen)')}</div>
        <div class="tb-div"></div>
        <div class="tb-lbl">${L('细项', 'Options')}</div>
        ${rows}
        <div class="tb-kv">
          <span>${L('回放录制', 'Replay Recording')}</span>
          <select class="tb-sel" id="tb-replay">
            <option value="off" ${!replayOn ? 'selected' : ''}>${L('开', 'On')}</option>
            <option value="on" ${replayOn ? 'selected' : ''}>${L('关（省一点 CPU）', 'Off (saves some CPU)')}</option>
          </select>
        </div>
        <button class="tb-btn" data-act="apply">${L('应用并重载', 'Apply & Reload')}</button>
        <div class="tb-msg">${perfMsg}</div>
        <div class="tb-hint">${L('画质/渲染比例/阴影/天气/景深/血腥均为游戏自带设置；单位贴图与战斗规则不变', 'Quality, render scale, shadows, weather, depth blur and gore are the game\'s own settings; unit sprites and battle rules are unchanged')}</div>
      </div>
    `;
    bindShell();

    panel.querySelectorAll('[data-pkey]').forEach(sel => {
      sel.onchange = () => {
        perfState[sel.dataset.pkey] = sel.value;
        perfMsg = '';
      };
    });

    const rsel = panel.querySelector('#tb-replay');
    if (rsel) {
      rsel.onchange = () => {
        const v = rsel.value === 'on' ? 'on' : 'off';
        perfState[api.REPLAY_KEY] = v;
        api.setKey(api.REPLAY_KEY, v);
        window.__smmPerf = window.__smmPerf || {};
        window.__smmPerf.noreplay = v === 'on';
        perfMsg = v === 'on' ? L('回放录制：已关闭（立即生效）', 'Replay recording: OFF (applied immediately)') : L('回放录制：已开启（立即生效）', 'Replay recording: ON (applied immediately)');
        render();
      };
    }

    panel.querySelectorAll('[data-preset]').forEach(b => {
      b.onclick = () => {
        const p = api.PRESETS[b.dataset.preset];
        if (!p) return;
        api.applyState(p.values, p.noreplay);
        location.reload();
      };
    });

    const resetBtn = panel.querySelector('[data-act="reset"]');
    if (resetBtn) {
      resetBtn.onclick = () => {
        api.resetAll();
        location.reload();
      };
    }

    const applyBtn = panel.querySelector('[data-act="apply"]');
    if (applyBtn) {
      applyBtn.onclick = () => {
        api.applyState(perfState, perfState[api.REPLAY_KEY] === 'on');
        location.reload();
      };
    }
  }

  // ---------------------------------------------------------------- cleanup tab

  function refreshCleanupCounts() {
    const api = window.__smmCleanupAPI;
    if (!api) return;
    let c;
    try { c = api.counts(); } catch (_) { return; }
    for (const it of api.ITEMS) {
      const el = panel.querySelector('#tb-cl-c-' + it.id);
      if (!el) continue;
      if (it.id === 'blood') {
        el.textContent = c.blood === 'big' ? L('大图', 'Big map') : (c.blood === 'one' ? L('单缓冲', 'Single buffer') : L('标准', 'Standard'));
      } else {
        el.textContent = String(c[it.id] != null ? c[it.id] : 0);
      }
    }
  }

  function renderClean() {
    const api = window.__smmCleanupAPI;
    if (!api) {
      panel.innerHTML = headerHtml() + `<div class="tb-bd"><div class="tb-flat">${L('清理模块未加载。', 'Cleanup module not loaded.')}</div></div>`;
      bindShell();
      return;
    }
    let cfg = {};
    try { cfg = api.cfg(); } catch (_) {}

    const rows = api.ITEMS.map(it => {
      if (it.id === 'blood') {
        return `<div class="tb-kv" style="margin-top:2px;">
          <span>${it.label}</span>
          <span class="tb-ro" id="tb-cl-c-blood">—</span>
          <button class="tb-btn" style="flex:none;width:78px" data-clear="blood">${L('一键清除', 'Clear All')}</button>
        </div>`;
      }
      return `<div class="tb-kv">
        <span>${it.label}</span>
        <span class="tb-ro" id="tb-cl-c-${it.id}">…</span>
        <input class="tb-num" type="number" min="0" max="9999" step="1" value="${Number(cfg[it.id]) || 0}" data-cid="${it.id}" title="秒（0 = 不自动消失）" />
        <button class="tb-btn" style="flex:none;width:62px" data-clear="${it.id}">${L('清除', 'Clear')}</button>
      </div>`;
    }).join('');

    panel.innerHTML = headerHtml() + `
      <div class="tb-bd">
        <div class="tb-flat">
          ${L('自动消失时间（秒，<b>0 = 不自动</b>，改完立即生效，无需重载）。<br>\n          游戏会复活/召唤的尸体（僵尸、吸血鬼、死灵目标）始终保留，不影响玩法。', 'Auto-remove time (seconds, <b>0 = off</b>; applied immediately, no reload).<br>\n          Corpses the game can revive/summon (zombies, vampires, necromancer targets) are always kept.')}

        </div>
        ${rows}
        <div class="tb-div"></div>
        <div class="tb-row">
          <button class="tb-btn" data-act="clreset">${L('关闭所有自动清理', 'Turn Off All Auto-Cleanup')}</button>
        </div>
        <div class="tb-msg" id="tb-cl-msg">${cleanMsg}</div>
        <div class="tb-hint">${L('“清除”立即移除地图上对应对象；“地面血迹”一键还原地表', 'Clear removes matching objects from the map now; Ground Blood resets the terrain')}</div>
      </div>
    `;
    bindShell();
    refreshCleanupCounts();

    panel.querySelectorAll('[data-cid]').forEach(inp => {
      inp.onchange = () => {
        const id = inp.dataset.cid;
        let v = parseInt(inp.value, 10);
        if (!Number.isFinite(v) || v < 0) v = 0;
        if (v > 9999) v = 9999;
        inp.value = v;
        try { api.setCfg({ [id]: v }); } catch (_) {}
        const it = api.ITEMS.find(x => x.id === id);
        const label = it ? it.label : id;
        cleanMsg = L(`已保存：${label} = ${v > 0 ? v + ' 秒' : '不自动'}`, `Saved: ${label} = ${v > 0 ? v + ' s' : 'off'}`);
        const m = panel.querySelector('#tb-cl-msg');
        if (m) m.textContent = cleanMsg;
      };
    });

    panel.querySelectorAll('[data-clear]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.clear;
        let n = 0;
        try { n = api.clear(id); } catch (_) {}
        const it = api.ITEMS.find(x => x.id === id);
        const label = it ? it.label : id;
        if (id === 'blood') cleanMsg = n > 0 ? L('已清除地面血迹', 'Ground blood cleared') : L('无法清除地面血迹（本图不支持还原）', 'Cannot clear ground blood (not supported on this map)');
        else cleanMsg = L(`已清除 ${n} 个${label}`, `Cleared ${n} × ${label}`);
        renderClean();
      };
    });

    const resetBtn = panel.querySelector('[data-act="clreset"]');
    if (resetBtn) {
      resetBtn.onclick = () => {
        try { api.resetCfg(); } catch (_) {}
        cleanMsg = L('已关闭所有自动清理', 'All auto-cleanup turned off');
        renderClean();
      };
    }
  }

  // ---------------------------------------------------------------- shell

  function render() {
    panel.style.display = open ? 'flex' : 'none';
    stopLive();
    if (!open) return;
    if (tab === 'perf') renderPerf();
    else renderClean();
    startLive();
  }

  function onToolKey(e) {
    if (e.code === 'F9' || (e.altKey && e.code === 'KeyP')) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      open = !open;
      if (open) {
        const m = window.__smmMenu;
        if (m && typeof m.close === 'function') m.close();
      }
      render();
      return true;
    }
    if (open && e.code === 'Escape') {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      open = false;
      render();
      return true;
    }
    return false;
  }

  // Chain onto the early key hook so both menus (F10 spawn, F9 perf/cleanup) work.
  if (window.__smmKeyHook) {
    const prev = window.__smmEarlyKey;
    window.__smmEarlyKey = function (e) {
      if (onToolKey(e)) return;
      if (typeof prev === 'function') prev(e);
    };
  } else {
    window.addEventListener('keydown', onToolKey);
  }

  window.__smmToolboxAPI = {
    open() { open = true; const m = window.__smmMenu; if (m && typeof m.close === 'function') m.close(); render(); },
    close() { open = false; render(); },
    setTab(t) { tab = t; if (t !== 'perf') perfState = null; if (open) render(); },
    isOpen() { return open; },
    get tab() { return tab; },
  };

  console.log('[SMM-Toolbox] Ready (F9 / Alt+P: perf + cleanup).');
}

export function init() {
  initMenu();
}

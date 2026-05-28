// =============================================================
// Dashboard top + bottom nav. Auto-injects into any page with:
//     <script src="topbar.js" defer></script>
// Bottom tabs: Weight (index.html) · Nutrition · Gym
// =============================================================
(function () {
  'use strict';

  const SUPABASE_URL = 'https://dqohptjwutswjbywutiv.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxb2hwdGp3dXRzd2pieXd1dGl2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MDkzODIsImV4cCI6MjA5NTQ4NTM4Mn0.DSF7Jc1Z9IiSwLliXEDBQoExWyEeCBnF1UaWRJJzZns';

  // -------- CSS --------
  const css = `
.bottombar {
  position: fixed; bottom: 0; left: 0; right: 0; z-index: 40;
  display: flex; justify-content: space-around; align-items: stretch;
  padding: 6px 0 calc(6px + env(safe-area-inset-bottom));
  background: #0a0a0b;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
}
.bottombar-tab {
  flex: 1;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 3px; padding: 6px 0 4px;
  text-decoration: none; color: rgba(255, 255, 255, 0.35);
  font-size: 10px; font-weight: 600; letter-spacing: 0.05em;
  -webkit-tap-highlight-color: transparent; transition: color 0.15s;
}
.bottombar-tab-icon {
  font-size: 23px; line-height: 1;
  filter: grayscale(100%) brightness(1.1); opacity: 0.45;
  transition: opacity 0.15s, filter 0.15s, transform 0.10s;
}
.bottombar-tab.active { color: #FAFAFA; }
.bottombar-tab.active .bottombar-tab-icon {
  filter: grayscale(0%) brightness(1.1); opacity: 1;
}
.bottombar-tab:active .bottombar-tab-icon { transform: scale(0.9); }
body.has-bottombar {
  padding-bottom: calc(72px + env(safe-area-inset-bottom)) !important;
}

/* === Mobile lockdown === */
html, body { -webkit-text-size-adjust: 100%; }
@media (max-width: 768px) {
  html { touch-action: pan-y; }
  ::-webkit-scrollbar { width: 0; height: 0; display: none; }
  html, body { scrollbar-width: none; -ms-overflow-style: none; }
}
.modal-bg, .modal, .po-modal-bg, .po-modal, .wt-overlay, .wt-viewer {
  overscroll-behavior: contain;
}
body.topbar-modal-open { overflow: hidden; touch-action: none; }
@media (max-width: 480px) {
  .modal-bg, .po-modal-bg {
    padding: 0 !important;
    align-items: stretch !important;
    justify-content: stretch !important;
  }
  .modal, .po-modal {
    width: 100% !important; max-width: 100% !important;
    max-height: 100vh !important; height: 100vh !important;
    border-radius: 0 !important;
    padding-top: max(20px, env(safe-area-inset-top)) !important;
    padding-bottom: max(28px, env(safe-area-inset-bottom)) !important;
    overflow-y: auto !important; overscroll-behavior: contain;
  }
}
`;

  const bottombarHtml = `
<nav class="bottombar" id="bottombar" role="navigation" aria-label="Main tabs">
  <a href="index.html" class="bottombar-tab" data-page="weight">
    <span class="bottombar-tab-icon">⚖️</span>
    <span>Weight</span>
  </a>
  <a href="nutrition.html" class="bottombar-tab" data-page="nutrition">
    <span class="bottombar-tab-icon">🥗</span>
    <span>Nutrition</span>
  </a>
  <a href="gym.html" class="bottombar-tab" data-page="gym">
    <span class="bottombar-tab-icon">💪</span>
    <span>Gym</span>
  </a>
</nav>`;

  function isEmbedded() { try { return window.self !== window.top; } catch (e) { return true; } }

  function currentPageKey() {
    const p = (window.location.pathname || '').toLowerCase();
    if (p.endsWith('nutrition.html')) return 'nutrition';
    if (p.endsWith('gym.html'))       return 'gym';
    return 'weight';
  }

  function inject() {
    if (document.getElementById('bottombar')) return;
    if (isEmbedded()) return;

    const style = document.createElement('style');
    style.id = 'topbar-style';
    style.textContent = css;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.innerHTML = bottombarHtml.trim();
    document.body.appendChild(wrap.firstChild);

    const active = currentPageKey();
    document.querySelectorAll('.bottombar-tab').forEach(t => {
      t.classList.toggle('active', t.getAttribute('data-page') === active);
    });
    document.body.classList.add('has-bottombar');
  }

  // -------- Mobile gesture lockdown --------
  function lockGestures() {
    const blockGesture = e => e.preventDefault();
    document.addEventListener('gesturestart',  blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('gestureend',    blockGesture, { passive: false });
    let lastTouch = 0;
    document.addEventListener('touchend', e => {
      const now = Date.now();
      if (now - lastTouch <= 300) e.preventDefault();
      lastTouch = now;
    }, { passive: false });
  }

  function startModalLock() {
    const SELECTORS = ['.modal-bg', '.po-modal-bg', '.wt-overlay', '.wt-viewer', '.wt-cam'];
    function anyOpen() {
      for (const sel of SELECTORS) {
        for (const el of document.querySelectorAll(sel)) {
          if (el.classList.contains('show') || el.classList.contains('is-open')) return true;
        }
      }
      return false;
    }
    function sync() { document.body.classList.toggle('topbar-modal-open', anyOpen()); }
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
    sync();
  }

  // -------- Water quick-add (works from any page, syncs to Supabase) --------
  function calendarDateKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  }
  function defaultWaterState() {
    return { unit:'bottle', bottleMl:500, glassMl:250, weightUnit:'kg',
      profile:{weightKg:75,age:25,sex:'m',activityHrsPerWeek:5},
      caffeineMgPerDay:200, substances:[], logs:{} };
  }
  async function pushWaterToSupabase(state) {
    if (!window.supabase || !SUPABASE_URL || !SUPABASE_KEY) return;
    try {
      const supa = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      const { data } = await supa.from('app_state').select('data').eq('key','health').maybeSingle();
      const current = (data && data.data) || {};
      await supa.from('app_state').upsert(
        { key:'health', data: Object.assign({}, current, { po_water_v1: state }), updated_at: new Date().toISOString() },
        { onConflict: 'key' }
      );
    } catch (e) {}
  }
  function addWater() {
    let state = null;
    try { state = JSON.parse(localStorage.getItem('po_water_v1')); } catch (e) {}
    if (!state || typeof state !== 'object') state = defaultWaterState();
    state.logs = state.logs || {};
    const k = calendarDateKey();
    state.logs[k] = (state.logs[k] || 0) + 1;
    try { localStorage.setItem('po_water_v1', JSON.stringify(state)); } catch (e) {}
    const p = (window.location.pathname || '').toLowerCase();
    const onHealthPage = p.endsWith('health.html') || p.endsWith('po-water.html');
    if (!onHealthPage) pushWaterToSupabase(state);
  }

  // -------- Boot --------
  function boot() {
    inject();
    lockGestures();
    startModalLock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();

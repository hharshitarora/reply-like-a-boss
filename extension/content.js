(function init() {
  if (window.__bossdial_injected__) return;
  window.__bossdial_injected__ = true;

  const style = document.createElement('style');
  style.textContent = `
    .bd-fab {
      position: fixed;
      z-index: 2147483646;
      width: 42px;
      height: 42px;
      border-radius: 21px;
      box-shadow: 0 8px 20px rgba(0,0,0,.18);
      background: #4F46E5;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      transition: transform .12s ease, box-shadow .12s ease;
      right: 16px;
      bottom: 16px;
    }
    .bd-fab:hover { transform: translateY(-1px); box-shadow: 0 10px 24px rgba(0,0,0,.22); }
    .bd-pop {
      position: fixed;
      right: 16px;
      bottom: 66px;
      width: 320px;
      background: #fff;
      border-radius: 12px;
      border: 1px solid #E5E7EB;
      box-shadow: 0 16px 40px rgba(0,0,0,.18);
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      color: #111827;
      overflow: hidden;
    }
    .bd-hdr { padding: 10px 12px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #F3F4F6; }
    .bd-hdr h1 { margin: 0; font-size: 14px; font-weight: 700; }
    .bd-modes { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; padding: 12px; }
    .bd-chip { border: 1px solid #E5E7EB; border-radius: 8px; padding: 8px; font-size: 12px; text-align: center; cursor: pointer; user-select: none; }
    .bd-chip[data-sel="1"] { border-color: #4F46E5; background: #EEF2FF; }
    .bd-actions { display: flex; gap: 8px; padding: 12px; border-top: 1px solid #F3F4F6; }
    .bd-btn { flex: 1; background: #4F46E5; color: #fff; border: 0; border-radius: 8px; padding: 10px; font-weight: 600; cursor: pointer; }
    .bd-btn.secondary { background: #F3F4F6; color: #111827; }
  `;
  document.documentElement.appendChild(style);

  const fab = document.createElement('button');
  fab.className = 'bd-fab';
  fab.title = 'Rewrite with Boss Dial';
  fab.textContent = 'BD';

  const pop = document.createElement('div');
  pop.className = 'bd-pop';
  pop.style.display = 'none';
  pop.innerHTML = `
    <div class="bd-hdr"><h1>Choose your tone</h1></div>
    <div class="bd-modes">
      <div class="bd-chip" data-mode="polite-firm">Polite Firm</div>
      <div class="bd-chip" data-mode="confident" data-sel="1">Confident</div>
      <div class="bd-chip" data-mode="no-nonsense">No‑Nonsense</div>
    </div>
    <div class="bd-actions">
      <button class="bd-btn secondary" data-act="cancel">Cancel</button>
      <button class="bd-btn" data-act="rewrite">Rewrite</button>
    </div>
  `;

  let selectedMode = 'confident';
  pop.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.classList.contains('bd-chip')) {
      selectedMode = t.getAttribute('data-mode');
      pop.querySelectorAll('.bd-chip').forEach(c => c.removeAttribute('data-sel'));
      t.setAttribute('data-sel', '1');
    }
    if (t.matches('[data-act="cancel"]')) {
      pop.style.display = 'none';
    }
    if (t.matches('[data-act="rewrite"]')) {
      // Placeholder UX
      alert(`Would rewrite in: ${selectedMode}`);
    }
  });

  fab.addEventListener('click', () => {
    pop.style.display = pop.style.display === 'none' ? 'block' : 'none';
  });

  document.documentElement.appendChild(fab);
  document.documentElement.appendChild(pop);
})();



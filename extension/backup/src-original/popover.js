import { getSelectedText, replaceSelectedText } from './selection';
import { mockRewrite } from './rewriteMock';
import { isSlack, replaceSelectionInSlack } from './slackAdapter';
import { fetchRewrites } from './api';
import { incrementUsage, isAtOrOverLimit, remainingString, readUsage } from './usage';
const VIEWPORT_MARGIN = 8;
export function openPopover({ anchorEl, targetEl }) {
    closePopover();
    const root = document.createElement('div');
    root.className = 'bossdial-popover';
    Object.assign(root.style, {
        position: 'fixed',
        maxWidth: `${Math.max(260, Math.min(320, window.innerWidth - VIEWPORT_MARGIN * 2))}px`,
        width: 'calc(min(320px, 100vw - 16px))',
        background: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        boxShadow: '0 12px 28px rgba(0,0,0,0.14)',
        padding: '12px',
        zIndex: '2147483647',
        visibility: 'hidden'
    });
    root.innerHTML = renderSkeleton();
    document.body.appendChild(root);
    // Options rendering and actions (define before mode selection to avoid TDZ)
    const optAText = root.querySelector('[data-opt="A-text"]');
    const optBText = root.querySelector('[data-opt="B-text"]');
    const btnAReplace = root.querySelector('[data-opt="A-replace"]');
    const btnBReplace = root.querySelector('[data-opt="B-replace"]');
    const btnACopy = root.querySelector('[data-opt="A-copy"]');
    const btnBCopy = root.querySelector('[data-opt="B-copy"]');
    const btnAUndo = root.querySelector('[data-opt="A-undo"]');
    const btnBUndo = root.querySelector('[data-opt="B-undo"]');
    async function renderOptions() {
        const selected = getSelectedText(targetEl);
        const cardA = optAText?.closest('.bd-card');
        const cardB = optBText?.closest('.bd-card');
        cardA?.classList.add('loading');
        cardB?.classList.add('loading');
        const errorA = cardA?.querySelector('.bd-error');
        const errorB = cardB?.querySelector('.bd-error');
        if (errorA)
            errorA.remove();
        if (errorB)
            errorB.remove();
        let options;
        try {
            options = await fetchRewrites(selected, currentMode);
        }
        catch {
            options = mockRewrite(selected, currentMode);
            // show retry note when API configured but failed
            if (import.meta.env.VITE_REWRITE_API_URL) {
                [cardA, cardB].forEach((card) => {
                    const div = document.createElement('div');
                    div.className = 'bd-error';
                    div.textContent = 'Network error. Showing mock. Retry?';
                    card?.appendChild(div);
                });
            }
        }
        const [a, b] = options;
        if (optAText)
            optAText.textContent = a;
        if (optBText)
            optBText.textContent = b;
        cardA?.classList.remove('loading');
        cardB?.classList.remove('loading');
        const hasSel = selected.trim().length > 0;
        [btnAReplace, btnBReplace].forEach((b) => b && (b.disabled = !hasSel));
    }
    async function handleCopy(text) {
        try {
            await navigator.clipboard.writeText(text);
        }
        catch { }
    }
    function updateUsageBadge() {
        const badge = root.querySelector('.bd-usage');
        if (badge)
            badge.textContent = remainingString();
    }
    function maybeWarn() {
        const u = readUsage();
        const warnZone = u.session >= u.sessionLimit - 1 || u.day >= u.dayLimit - 5;
        if (warnZone) {
            const area = root.querySelector('.bd-warnings');
            if (area && !area.querySelector('.bd-warn')) {
                const div = document.createElement('div');
                div.className = 'bd-warn';
                div.textContent = isAtOrOverLimit() ? 'Limit reached. Upgrade coming soon.' : 'Approaching limit.';
                area.appendChild(div);
            }
        }
    }
    function handleReplace(text, which) {
        if (isAtOrOverLimit()) {
            alert('Daily/session limit reached.');
            updateUsageBadge();
            maybeWarn();
            return;
        }
        const undo = isSlack() ? replaceSelectionInSlack(text) : replaceSelectedText(targetEl, text);
        lastUndo = undo;
        if (which === 'A' && btnAUndo)
            btnAUndo.disabled = !undo;
        if (which === 'B' && btnBUndo)
            btnBUndo.disabled = !undo;
        incrementUsage();
        updateUsageBadge();
        maybeWarn();
    }
    btnACopy?.addEventListener('click', () => optAText && handleCopy(optAText.textContent || ''));
    btnBCopy?.addEventListener('click', () => optBText && handleCopy(optBText.textContent || ''));
    btnAReplace?.addEventListener('click', () => optAText && handleReplace(optAText.textContent || '', 'A'));
    btnBReplace?.addEventListener('click', () => optBText && handleReplace(optBText.textContent || '', 'B'));
    btnAUndo?.addEventListener('click', () => { lastUndo?.undo(); if (btnAUndo)
        btnAUndo.disabled = true; });
    btnBUndo?.addEventListener('click', () => { lastUndo?.undo(); if (btnBUndo)
        btnBUndo.disabled = true; });
    // Wiring: chip selection and meter update (after options defined)
    const gauge = root.querySelector('.bd-gauge');
    const needle = root.querySelector('.bd-gauge .needle');
    const chips = Array.from(root.querySelectorAll('.bd-chip'));
    const modeToAngle = {
        'polite-firm': -35,
        'confident': 0,
        // Aim for the rightmost end of the arc (avoid going downward)
        'no-nonsense': 85,
    };
    let currentMode = 'confident';
    let lastUndo = null;
    const selectMode = (id) => {
        chips.forEach(c => c.classList.toggle('selected', c.dataset.mode === id));
        const angle = modeToAngle[id] ?? 0;
        if (needle)
            needle.style.transform = `rotate(${angle}deg)`;
        if (gauge)
            gauge.classList.toggle('fire-on', id === 'no-nonsense');
        currentMode = id || 'confident';
        renderOptions();
    };
    chips.forEach((chip) => {
        chip.addEventListener('click', () => selectMode(chip.dataset.mode || 'confident'));
    });
    // default selected
    selectMode('confident');
    const reposition = () => {
        const rect = anchorEl.getBoundingClientRect();
        // Recompute width responsively each time in case of resize
        const { bottom: bottomInset, right: rightInset } = getFixedInsets();
        const maxWidth = Math.max(260, Math.min(320, window.innerWidth - rightInset - VIEWPORT_MARGIN * 2));
        root.style.maxWidth = `${maxWidth}px`;
        const popW = Math.min(root.offsetWidth, maxWidth);
        const popH = root.offsetHeight;
        const available = {
            top: rect.top - VIEWPORT_MARGIN,
            bottom: window.innerHeight - rect.bottom - VIEWPORT_MARGIN - bottomInset,
            left: rect.left - VIEWPORT_MARGIN,
            right: window.innerWidth - rect.right - VIEWPORT_MARGIN,
        };
        // Prefer placing below; fallback to above; else clamp
        let top;
        if (available.bottom >= popH) {
            top = rect.bottom + VIEWPORT_MARGIN;
        }
        else if (available.top >= popH) {
            top = rect.top - popH - VIEWPORT_MARGIN;
        }
        else {
            // Clamp within viewport considering bottom inset
            const desired = rect.bottom + VIEWPORT_MARGIN;
            const maxTop = window.innerHeight - popH - VIEWPORT_MARGIN - bottomInset;
            top = Math.max(VIEWPORT_MARGIN, Math.min(desired, maxTop));
        }
        // Horizontal alignment: right edge of anchor to right-align popover, clamped to viewport
        let left = rect.right - popW;
        left = Math.max(VIEWPORT_MARGIN, Math.min(left, window.innerWidth - rightInset - popW - VIEWPORT_MARGIN));
        root.style.top = `${Math.round(top)}px`;
        root.style.left = `${Math.round(left)}px`;
        root.style.visibility = 'visible';
    };
    reposition();
    updateUsageBadge();
    maybeWarn();
    const onDocClick = (ev) => {
        if (!root.contains(ev.target) && ev.target !== anchorEl) {
            closePopover();
            document.removeEventListener('click', onDocClick, true);
            window.removeEventListener('scroll', reposition, true);
            window.removeEventListener('resize', reposition, true);
        }
    };
    document.addEventListener('click', onDocClick, true);
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition, true);
    const onKey = (e) => {
        if (e.key === 'Escape') {
            closePopover();
            document.removeEventListener('keydown', onKey, true);
            window.removeEventListener('scroll', reposition, true);
            window.removeEventListener('resize', reposition, true);
        }
    };
    document.addEventListener('keydown', onKey, true);
    // Basic keyboard navigation
    const focusables = Array.from(root.querySelectorAll('.bd-chip, .btn'));
    let focusIndex = 0;
    function focusAt(i) {
        focusIndex = Math.max(0, Math.min(i, focusables.length - 1));
        focusables[focusIndex]?.focus();
    }
    root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            focusAt(focusIndex + 1);
        }
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            focusAt(focusIndex - 1);
        }
        if (e.key === 'Tab') {
            e.preventDefault();
            const dir = e.shiftKey ? -1 : 1;
            focusAt(focusIndex + dir);
        }
        if (e.key === 'Enter') {
            const el = focusables[focusIndex];
            if (el instanceof HTMLButtonElement)
                el.click();
        }
    });
}
export function closePopover() {
    document.querySelectorAll('.bossdial-popover').forEach((n) => n.remove());
}
function getFixedInsets() {
    // Detect fixed UI elements near bottom/right (e.g., Slack floating controls) and reserve space
    let bottom = 0;
    let right = 0;
    const elements = Array.from(document.body.querySelectorAll('*'));
    for (const el of elements) {
        const style = window.getComputedStyle(el);
        if (style.position === 'fixed' && style.visibility !== 'hidden' && style.display !== 'none') {
            const r = el.getBoundingClientRect();
            const fromBottom = window.innerHeight - r.top;
            const fromRight = window.innerWidth - r.left;
            // Consider only elements in a 240px band from edges
            if (fromBottom > 0 && r.top >= window.innerHeight - 240) {
                bottom = Math.max(bottom, Math.min(fromBottom, 240));
            }
            if (fromRight > 0 && r.left >= window.innerWidth - 240) {
                right = Math.max(right, Math.min(fromRight, 240));
            }
        }
    }
    return { bottom, right };
}
function renderSkeleton() {
    return `
  <div class="bd-header">
    <div class="bd-title">Choose your tone</div>
    <div class="bd-badge">MVP</div>
  <div class="bd-usage" title="Remaining rewrites">–</div>
  </div>
  <div class="bd-controls">
    <div class="bd-modes">
      <button data-mode="polite-firm" class="bd-chip pf">Polite Firm</button>
      <button data-mode="confident" class="bd-chip cf">Confident</button>
      <button data-mode="no-nonsense" class="bd-chip nn">No‑Nonsense</button>
    </div>
    <div class="bd-gauge" aria-hidden="true">
      <svg width="140" height="80" viewBox="0 0 140 80" xmlns="http://www.w3.org/2000/svg">
        <!-- Base ring -->
        <path class="ring" d="M20 70 A50 50 0 0 1 120 70" fill="none" stroke="#E5E7EB" stroke-width="10"/>
        <!-- Gradient arc -->
        <defs>
          <linearGradient id="bdgrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stop-color="#14B8A6"/>
            <stop offset="50%" stop-color="#4F46E5"/>
            <stop offset="100%" stop-color="#F97316"/>
          </linearGradient>
        </defs>
        <path d="M28 70 A42 42 0 0 1 112 70" fill="none" stroke="url(#bdgrad)" stroke-width="10" stroke-linecap="round"/>
        <!-- Fire overlay path (same arc) -->
        <path class="fire" d="M28 70 A42 42 0 0 1 112 70" fill="none" stroke="#F97316" stroke-linecap="round"/>
        <!-- Ticks -->
        <g class="tick">
          <line x1="28" y1="70" x2="38" y2="68"/>
          <line x1="70" y1="62" x2="70" y2="56"/>
          <line x1="112" y1="70" x2="102" y2="68"/>
        </g>
        <!-- Needle -->
        <g class="needle" transform="rotate(0 70 70)">
          <line x1="70" y1="70" x2="70" y2="38" stroke="#111827" stroke-width="5" stroke-linecap="round"/>
          <circle class="cap" cx="70" cy="70" r="6" />
        </g>
      </svg>
    </div>
  </div>
  <div class="bd-options">
    <div class="bd-card">
      <div class="bd-card-title">Option A</div>
      <div class="bd-card-text" data-opt="A-text">Select text in the field to generate rewrites.</div>
      <div class="bd-card-actions">
        <button disabled class="btn secondary" data-opt="A-replace">Replace</button>
        <button class="btn" data-opt="A-copy">Copy</button>
        <button class="btn secondary" data-opt="A-undo" disabled>Undo</button>
      </div>
    </div>
    <div class="bd-card">
      <div class="bd-card-title">Option B</div>
      <div class="bd-card-text" data-opt="B-text">Select text in the field to generate rewrites.</div>
      <div class="bd-card-actions">
        <button disabled class="btn secondary" data-opt="B-replace">Replace</button>
        <button class="btn" data-opt="B-copy">Copy</button>
        <button class="btn secondary" data-opt="B-undo" disabled>Undo</button>
      </div>
    </div>
  </div>
  <div class="bd-warnings" style="margin-top:6px"></div>
  `;
}

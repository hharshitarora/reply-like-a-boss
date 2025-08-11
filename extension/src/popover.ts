type OpenPopoverArgs = {
  anchorEl: HTMLElement;
  targetEl: HTMLElement;
};

const VIEWPORT_MARGIN = 8;

export function openPopover({ anchorEl, targetEl }: OpenPopoverArgs) {
  closePopover();

  const root = document.createElement('div');
  root.className = 'bossdial-popover';
  Object.assign(root.style, {
    position: 'fixed',
    width: '280px',
    background: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '12px',
    boxShadow: '0 12px 28px rgba(0,0,0,0.14)',
    padding: '12px',
    zIndex: '2147483647',
    visibility: 'hidden'
  } as CSSStyleDeclaration);

  root.innerHTML = renderSkeleton();
  document.body.appendChild(root);

  const reposition = () => {
    const rect = anchorEl.getBoundingClientRect();
    const popW = root.offsetWidth;
    const popH = root.offsetHeight;
    const bottomInset = getFixedBottomInset();

    const available = {
      top: rect.top - VIEWPORT_MARGIN,
      bottom: window.innerHeight - rect.bottom - VIEWPORT_MARGIN - bottomInset,
      left: rect.left - VIEWPORT_MARGIN,
      right: window.innerWidth - rect.right - VIEWPORT_MARGIN,
    };

    // Prefer placing below; fallback to above; else clamp
    let top: number;
    if (available.bottom >= popH) {
      top = rect.bottom + VIEWPORT_MARGIN;
    } else if (available.top >= popH) {
      top = rect.top - popH - VIEWPORT_MARGIN;
    } else {
      // Clamp within viewport considering bottom inset
      const desired = rect.bottom + VIEWPORT_MARGIN;
      const maxTop = window.innerHeight - popH - VIEWPORT_MARGIN - bottomInset;
      top = Math.max(VIEWPORT_MARGIN, Math.min(desired, maxTop));
    }

    // Horizontal alignment: right edge of anchor to right-align popover, clamped to viewport
    let left = rect.right - popW;
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, window.innerWidth - popW - VIEWPORT_MARGIN));

    root.style.top = `${Math.round(top)}px`;
    root.style.left = `${Math.round(left)}px`;
    root.style.visibility = 'visible';
  };

  reposition();

  const onDocClick = (ev: MouseEvent) => {
    if (!root.contains(ev.target as Node) && ev.target !== anchorEl) {
      closePopover();
      document.removeEventListener('click', onDocClick, true);
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition, true);
    }
  };
  document.addEventListener('click', onDocClick, true);
  window.addEventListener('scroll', reposition, true);
  window.addEventListener('resize', reposition, true);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      closePopover();
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition, true);
    }
  };
  document.addEventListener('keydown', onKey, true);
}

export function closePopover() {
  document.querySelectorAll('.bossdial-popover').forEach((n) => n.remove());
}

function getFixedBottomInset(): number {
  // Detect fixed elements at the bottom (like Slack banners) and reserve space
  let inset = 0;
  const elements = Array.from(document.body.querySelectorAll('*')) as HTMLElement[];
  for (const el of elements) {
    const style = window.getComputedStyle(el);
    if (style.position === 'fixed') {
      const r = el.getBoundingClientRect();
      const heightFromBottom = window.innerHeight - r.top;
      if (heightFromBottom > 0 && r.top >= window.innerHeight - 200) {
        inset = Math.max(inset, Math.min(heightFromBottom, 200));
      }
    }
  }
  return inset;
}

function renderSkeleton(): string {
  return `
  <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px">
    <div style="font-weight:600; color:#111827">Choose your tone</div>
    <div style="margin-left:auto; font-size:12px; color:#6B7280">MVP</div>
  </div>
  <div style="display:flex; gap:8px; margin-bottom:12px">
    <button data-mode="polite-firm" class="mode-chip" style="background:#14B8A6; color:#062925;">Polite Firm</button>
    <button data-mode="confident" class="mode-chip" style="background:#4F46E5; color:#EEF2FF;">Confident</button>
    <button data-mode="no-nonsense" class="mode-chip" style="background:#F97316; color:#1F2937;">No‑Nonsense</button>
  </div>
  <div class="options" style="display:grid; gap:8px">
    <div class="card" style="border:1px solid #E5E7EB; border-radius:10px; padding:10px">
      <div style="font-weight:600; color:#111827; margin-bottom:6px">Option A</div>
      <div style="color:#374151; font-size:14px">Select text in the field to generate rewrites.</div>
      <div style="display:flex; gap:8px; margin-top:8px">
        <button disabled class="btn">Replace</button>
        <button class="btn">Copy</button>
      </div>
    </div>
    <div class="card" style="border:1px solid #E5E7EB; border-radius:10px; padding:10px">
      <div style="font-weight:600; color:#111827; margin-bottom:6px">Option B</div>
      <div style="color:#374151; font-size:14px">Select text in the field to generate rewrites.</div>
      <div style="display:flex; gap:8px; margin-top:8px">
        <button disabled class="btn">Replace</button>
        <button class="btn">Copy</button>
      </div>
    </div>
  </div>
  `;
}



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
    maxWidth: `${Math.max(260, Math.min(320, window.innerWidth - VIEWPORT_MARGIN * 2))}px`,
    width: 'calc(min(320px, 100vw - 16px))',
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
    // Recompute width responsively each time in case of resize
    const maxWidth = Math.max(260, Math.min(320, window.innerWidth - VIEWPORT_MARGIN * 2));
    root.style.maxWidth = `${maxWidth}px`;
    const popW = Math.min(root.offsetWidth, maxWidth);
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
  <div class="bd-header">
    <div class="bd-title">Choose your tone</div>
    <div class="bd-badge">MVP</div>
  </div>
  <div class="bd-modes">
    <button data-mode="polite-firm" class="bd-chip pf">Polite Firm</button>
    <button data-mode="confident" class="bd-chip cf">Confident</button>
    <button data-mode="no-nonsense" class="bd-chip nn">No‑Nonsense</button>
  </div>
  <div class="bd-options">
    <div class="bd-card">
      <div class="bd-card-title">Option A</div>
      <div class="bd-card-text">Select text in the field to generate rewrites.</div>
      <div class="bd-card-actions">
        <button disabled class="btn secondary">Replace</button>
        <button class="btn">Copy</button>
      </div>
    </div>
    <div class="bd-card">
      <div class="bd-card-title">Option B</div>
      <div class="bd-card-text">Select text in the field to generate rewrites.</div>
      <div class="bd-card-actions">
        <button disabled class="btn secondary">Replace</button>
        <button class="btn">Copy</button>
      </div>
    </div>
  </div>
  `;
}



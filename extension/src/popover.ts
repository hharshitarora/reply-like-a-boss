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

  // Wiring: chip selection and meter update
  const fill = root.querySelector<HTMLDivElement>('.bd-meter .fill');
  const chips = Array.from(root.querySelectorAll<HTMLButtonElement>('.bd-chip'));
  const modeToProgress: Record<string, number> = {
    'polite-firm': 0.33,
    'confident': 0.66,
    'no-nonsense': 1.0,
  };
  const selectMode = (id: string) => {
    chips.forEach(c => c.classList.toggle('selected', c.dataset.mode === id));
    const pct = Math.round((modeToProgress[id] ?? 0.66) * 100);
    if (fill) fill.style.width = `${pct}%`;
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
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, window.innerWidth - rightInset - popW - VIEWPORT_MARGIN));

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

function getFixedInsets(): { bottom: number; right: number } {
  // Detect fixed UI elements near bottom/right (e.g., Slack floating controls) and reserve space
  let bottom = 0;
  let right = 0;
  const elements = Array.from(document.body.querySelectorAll('*')) as HTMLElement[];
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

function renderSkeleton(): string {
  return `
  <div class="bd-header">
    <div class="bd-title">Choose your tone</div>
    <div class="bd-badge">MVP</div>
  </div>
  <div class="bd-controls">
    <div class="bd-modes">
      <button data-mode="polite-firm" class="bd-chip pf">Polite Firm</button>
      <button data-mode="confident" class="bd-chip cf">Confident</button>
      <button data-mode="no-nonsense" class="bd-chip nn">No‑Nonsense</button>
    </div>
    <div class="bd-meter" aria-hidden="true">
      <div class="track"><div class="fill" style="width:66%"></div></div>
      <div class="labels"><span>Soft</span><span>Boss</span><span>Max</span></div>
    </div>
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



type OpenPopoverArgs = {
  anchorRect: DOMRect;
  targetEl: HTMLElement;
};

export function openPopover({ anchorRect, targetEl }: OpenPopoverArgs) {
  closePopover();

  const root = document.createElement('div');
  root.className = 'bossdial-popover';
  Object.assign(root.style, {
    position: 'fixed',
    top: `${anchorRect.bottom + 8}px`,
    left: `${Math.min(window.innerWidth - 320, anchorRect.right - 280)}px`,
    width: '280px',
    background: '#FFFFFF',
    border: '1px solid #E5E7EB',
    borderRadius: '12px',
    boxShadow: '0 12px 28px rgba(0,0,0,0.14)',
    padding: '12px',
    zIndex: '2147483647',
  } as CSSStyleDeclaration);

  root.innerHTML = renderSkeleton();

  document.body.appendChild(root);

  const onDocClick = (ev: MouseEvent) => {
    if (!root.contains(ev.target as Node)) {
      closePopover();
      document.removeEventListener('click', onDocClick, true);
    }
  };
  document.addEventListener('click', onDocClick, true);
}

export function closePopover() {
  document.querySelectorAll('.bossdial-popover').forEach((n) => n.remove());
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



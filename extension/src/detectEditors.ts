export type FocusHandler = (el: HTMLTextAreaElement | HTMLInputElement | HTMLElement) => void;

export function detectEditors(opts: { onFocus: FocusHandler }) {
  console.log('[Boss Dial] Setting up editor detection');
  
  const handleFocus = (ev: Event) => {
    const target = ev.target as HTMLElement | null;
    const type = (target as any)?.type;
    console.log('[Boss Dial] Focus event on:', target?.tagName, type, target);
    if (!target) return;

    if (isEditable(target)) {
      console.log('[Boss Dial] Element is editable, calling onFocus');
      opts.onFocus(target as any);
    } else {
      console.log('[Boss Dial] Element is not editable');
    }
  };

  document.addEventListener('focusin', handleFocus, true);

  // Initial scan for already-focused element
  const active = document.activeElement as HTMLElement | null;
  const activeType = (active as any)?.type;
  console.log('[Boss Dial] Currently active element:', active?.tagName, activeType, active);
  if (active && isEditable(active)) {
    console.log('[Boss Dial] Active element is editable, calling onFocus');
    opts.onFocus(active as any);
  }

  return () => {
    document.removeEventListener('focusin', handleFocus, true);
  };
}

function isEditable(el: HTMLElement): boolean {
  if (el instanceof HTMLTextAreaElement) return true;
  if (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'search' || el.type === 'email')) return true;

  const contentEditable = el.getAttribute('contenteditable');
  if (contentEditable && contentEditable !== 'false') return true;

  return false;
}



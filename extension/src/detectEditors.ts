export type FocusHandler = (el: HTMLTextAreaElement | HTMLInputElement | HTMLElement) => void;

export function detectEditors(opts: { onFocus: FocusHandler }) {
  const handleFocus = (ev: Event) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    if (isEditable(target)) {
      opts.onFocus(target as any);
    }
  };

  document.addEventListener('focusin', handleFocus, true);

  // Initial scan for already-focused element
  const active = document.activeElement as HTMLElement | null;
  if (active && isEditable(active)) {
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



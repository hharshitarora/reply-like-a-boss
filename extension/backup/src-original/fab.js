import { openPopover } from './popover';
import { ensureSignedInUI } from './signinOverlay';
import { auth } from './auth';
const FAB_CLASS = 'bossdial-fab';
export function injectFab(targetEl) {
    console.log('[Boss Dial] injectFab called for element:', targetEl.tagName, targetEl);
    removeExistingFab();
    const rect = targetEl.getBoundingClientRect();
    console.log('[Boss Dial] Target element rect:', rect);
    const fab = document.createElement('button');
    fab.className = FAB_CLASS;
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Rewrite with Boss Dial');
    fab.innerHTML = needleSvg();
    Object.assign(fab.style, {
        position: 'fixed',
        top: `${Math.max(0, rect.bottom - 36)}px`,
        left: `${Math.min(window.innerWidth - 44, rect.right - 36)}px`,
        width: '32px',
        height: '32px',
        borderRadius: '16px',
        border: '1px solid #E5E7EB',
        background: '#FFFFFF',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        zIndex: '2147483646',
    });
    const onClick = (ev) => {
        ev.stopPropagation();
        // Check if user is signed in
        if (auth().currentUser) {
            // User is signed in, open popover directly
            openPopover({ anchorEl: fab, targetEl });
        }
        else {
            // User not signed in, show sign-in UI first
            ensureSignedInUI(() => {
                openPopover({ anchorEl: fab, targetEl });
            });
        }
    };
    fab.addEventListener('click', onClick, { passive: true });
    document.body.appendChild(fab);
    console.log('[Boss Dial] FAB injected and appended to body');
    const reposition = () => {
        const r = targetEl.getBoundingClientRect();
        fab.style.top = `${Math.max(0, r.bottom - 36)}px`;
        fab.style.left = `${Math.min(window.innerWidth - 44, r.right - 36)}px`;
    };
    const obs = new ResizeObserver(reposition);
    obs.observe(targetEl);
    window.addEventListener('scroll', reposition, true);
    return () => {
        obs.disconnect();
        window.removeEventListener('scroll', reposition, true);
        fab.removeEventListener('click', onClick);
        fab.remove();
    };
}
function removeExistingFab() {
    document.querySelectorAll(`.${FAB_CLASS}`).forEach((n) => n.remove());
}
function needleSvg() {
    return `
<svg width="18" height="18" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="64" cy="64" r="44" fill="none" stroke="#E5E7EB" stroke-width="10"/>
  <path d="M28 80 A44 44 0 0 1 100 80" fill="none" stroke="#4F46E5" stroke-width="10" stroke-linecap="round"/>
  <g transform="rotate(-25 64 64)">
    <line x1="64" y1="64" x2="64" y2="30" stroke="#4F46E5" stroke-width="6" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="7" fill="#4F46E5"/>
  </g>
</svg>`;
}

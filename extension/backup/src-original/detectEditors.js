export function detectEditors(opts) {
    console.log('[Boss Dial] Setting up editor detection');
    const handleFocus = (ev) => {
        const target = ev.target;
        const type = target?.type;
        console.log('[Boss Dial] Focus event on:', target?.tagName, type, target);
        if (!target)
            return;
        if (isEditable(target)) {
            console.log('[Boss Dial] Element is editable, calling onFocus');
            opts.onFocus(target);
        }
        else {
            console.log('[Boss Dial] Element is not editable');
        }
    };
    document.addEventListener('focusin', handleFocus, true);
    // Initial scan for already-focused element
    const active = document.activeElement;
    const activeType = active?.type;
    console.log('[Boss Dial] Currently active element:', active?.tagName, activeType, active);
    if (active && isEditable(active)) {
        console.log('[Boss Dial] Active element is editable, calling onFocus');
        opts.onFocus(active);
    }
    return () => {
        document.removeEventListener('focusin', handleFocus, true);
    };
}
function isEditable(el) {
    if (el instanceof HTMLTextAreaElement)
        return true;
    if (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'search' || el.type === 'email'))
        return true;
    const contentEditable = el.getAttribute('contenteditable');
    if (contentEditable && contentEditable !== 'false')
        return true;
    return false;
}

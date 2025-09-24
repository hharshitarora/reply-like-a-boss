export function getSelectedText(targetEl) {
    if (targetEl instanceof HTMLTextAreaElement || targetEl instanceof HTMLInputElement) {
        const start = targetEl.selectionStart ?? 0;
        const end = targetEl.selectionEnd ?? 0;
        return (targetEl.value || '').slice(start, end);
    }
    const sel = document.getSelection();
    if (!sel || sel.rangeCount === 0)
        return '';
    const range = sel.getRangeAt(0);
    if (!targetEl.contains(range.commonAncestorContainer))
        return '';
    return range.toString();
}
export function replaceSelectedText(targetEl, newText) {
    if (targetEl instanceof HTMLTextAreaElement || targetEl instanceof HTMLInputElement) {
        const start = targetEl.selectionStart ?? 0;
        const end = targetEl.selectionEnd ?? 0;
        const original = targetEl.value;
        const before = original.slice(0, start);
        const after = original.slice(end);
        targetEl.value = before + newText + after;
        const newCaret = before.length + newText.length;
        targetEl.selectionStart = targetEl.selectionEnd = newCaret;
        targetEl.dispatchEvent(new Event('input', { bubbles: true }));
        return { undo: () => { targetEl.value = original; targetEl.dispatchEvent(new Event('input', { bubbles: true })); } };
    }
    const sel = document.getSelection();
    if (!sel || sel.rangeCount === 0)
        return null;
    const range = sel.getRangeAt(0);
    if (!targetEl.contains(range.commonAncestorContainer))
        return null;
    const originalHtml = targetEl.innerHTML;
    range.deleteContents();
    const node = document.createTextNode(newText);
    range.insertNode(node);
    sel.removeAllRanges();
    const newRange = document.createRange();
    newRange.setStartAfter(node);
    newRange.collapse(true);
    sel.addRange(newRange);
    return { undo: () => { targetEl.innerHTML = originalHtml; } };
}

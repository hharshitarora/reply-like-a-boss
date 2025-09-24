export function isSlack() {
    return location.host.endsWith('slack.com');
}
export function getActiveEditor() {
    // Slack web editor may be contenteditable inside a div within an iframe or main DOM
    const selectorCandidates = [
        '[data-qa="message_input"] [contenteditable="true"]',
        '[data-qa="message_input"] div[role="textbox"]',
        'div.p-message_input_field [contenteditable="true"]'
    ];
    for (const sel of selectorCandidates) {
        const el = document.querySelector(sel);
        if (el)
            return el;
    }
    return null;
}
export function replaceSelectionInSlack(newText) {
    const editor = getActiveEditor();
    if (!editor)
        return null;
    const originalHTML = editor.innerHTML;
    try {
        // Prefer execCommand for contenteditable to trigger Slack's handlers
        const done = document.execCommand('insertText', false, newText);
        if (!done) {
            // fallback to manual range replace
            const sel = document.getSelection();
            if (!sel || sel.rangeCount === 0)
                return null;
            const range = sel.getRangeAt(0);
            range.deleteContents();
            range.insertNode(document.createTextNode(newText));
        }
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        return { undo: () => { editor.innerHTML = originalHTML; editor.dispatchEvent(new Event('input', { bubbles: true })); } };
    }
    catch {
        return null;
    }
}

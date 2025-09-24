export function mockRewrite(input, mode) {
    const trimmed = input.trim();
    if (!trimmed)
        return [
            'Select text to rewrite.',
            'Select text to rewrite.'
        ];
    switch (mode) {
        case 'polite-firm':
            return [
                soften(`${rewriteCore(trimmed)} Please confirm.`),
                soften(`Let’s proceed: ${rewriteCore(trimmed)} Thanks.`)
            ];
        case 'confident':
            return [
                `${rewriteCore(trimmed)} Please confirm by EOD.`,
                `Action: ${rewriteCore(trimmed)}.`
            ];
        case 'no-nonsense':
            return [
                `${rewriteCore(trimmed)}. Send by 5pm.`,
                `${rewriteCore(trimmed)}. No blockers.`
            ];
    }
}
function rewriteCore(text) {
    // Extremely simple mock transformation
    return text
        .replace(/\bjust\b/gi, '')
        .replace(/\bsorry\b/gi, '')
        .replace(/\bI think\b/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
}
function soften(text) {
    return text.replace(/\.$/, '') + ', please.';
}

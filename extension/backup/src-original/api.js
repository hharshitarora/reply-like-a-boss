import { getIdToken } from './auth';
const API_URL = import.meta.env?.VITE_REWRITE_API_URL;
export async function fetchRewrites(input, mode, signal) {
    if (!API_URL)
        throw new Error('API not configured');
    // Assume caller already ensured sign-in via overlay gating.
    const token = await getIdToken();
    if (!token)
        throw new Error('Not authenticated');
    const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    };
    // Invite header intentionally omitted; server auto‑assigns.
    const res = await fetch(API_URL.replace(/\/$/, '') + '/api/rewrite', {
        method: 'POST',
        headers,
        body: JSON.stringify({ input, mode }),
        signal,
    });
    if (!res.ok) {
        // Simple error mapping
        const data = await res.json().catch(() => ({}));
        const code = data.code;
        if (code === 'INVALID_INVITE' || code === 'INVITE_REQUIRED') {
            // No local retry UI yet (server now auto‑assigns). Could surface a toast.
        }
        throw new Error(data.error || 'Bad response');
    }
    const data = await res.json();
    if (!Array.isArray(data?.options) || data.options.length < 2)
        throw new Error('Invalid payload');
    return [String(data.options[0]), String(data.options[1])];
}

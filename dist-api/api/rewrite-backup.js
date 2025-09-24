export const config = { runtime: 'nodejs' };
// Simple Response polyfill for Node.js environments
if (typeof globalThis.Response === 'undefined') {
    globalThis.Response = class Response {
        body;
        init;
        constructor(body, init = {}) {
            this.body = body;
            this.init = init;
        }
        async json() { return JSON.parse(this.body); }
        get status() { return this.init.status || 200; }
        get headers() { return new Map(Object.entries(this.init.headers || {})); }
    };
}
import { getAuth, getDb } from './_firebaseAdmin.js';
const DAY_LIMIT = 50; // simple per-user per-day request cap
function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization'
        }
    });
}
export default async function handler(req) {
    if (req.method === 'OPTIONS')
        return json({}, 204);
    if (req.method !== 'POST')
        return json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405);
    const bypass = process.env.LOCAL_DEV_BYPASS === '1';
    if (!process.env.OPENAI_API_KEY && !bypass)
        return json({ error: 'Missing OPENAI_API_KEY', code: 'CONFIG_ERROR' }, 500);
    if (!process.env.FIREBASE_SERVICE_ACCOUNT && !bypass)
        return json({ error: 'Missing FIREBASE_SERVICE_ACCOUNT', code: 'CONFIG_ERROR' }, 500);
    // Auth
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token)
        return json({ error: 'Unauthorized', code: 'UNAUTHENTICATED' }, 401);
    let decoded;
    if (bypass && token === 'dev') {
        decoded = { uid: 'local-dev', email: 'dev@example.com' };
    }
    else {
        try {
            const auth = getAuth();
            decoded = await auth.verifyIdToken(token);
        }
        catch (e) {
            console.warn('Firebase auth failed:', e.message);
            return json({ error: 'Authentication failed', code: 'AUTH_FAILED' }, 401);
        }
    }
    const uid = decoded.uid;
    const email = decoded.email;
    let db = null;
    if (!bypass) {
        try {
            db = getDb();
        }
        catch (e) {
            console.warn('Firebase not configured, usage tracking disabled:', e.message);
            // Continue without database - don't fail the request
        }
    }
    // Parse body
    let body = null;
    try {
        body = await req.json();
    }
    catch { }
    const input = (body?.input || '').toString();
    const mode = (body?.mode || 'confident');
    if (!input)
        return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);
    // Usage tracking (non-atomic simple counter) with timeout protection
    let count = 0;
    if (!bypass && db) {
        try {
            // Add timeout to prevent hanging
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Usage tracking timeout')), 5000));
            const dayKey = new Date().toISOString().slice(0, 10);
            const usageRef = db.collection('usageDaily').doc(`${uid}_${dayKey}`);
            const trackingPromise = (async () => {
                const usageSnap = await usageRef.get();
                count = usageSnap.exists ? (usageSnap.data()?.count || 0) : 0;
                if (count >= DAY_LIMIT)
                    return json({ error: 'Daily limit reached', code: 'LIMIT_EXCEEDED' }, 429);
                await usageRef.set({ uid, date: dayKey, count: count + 1 }, { merge: true });
                return null;
            })();
            const result = await Promise.race([trackingPromise, timeoutPromise]);
            if (result)
                return result; // Return early if limit exceeded
        }
        catch (e) {
            console.warn('Usage tracking failed, continuing without limit:', e.message);
            count = 0; // No limit enforcement if tracking fails
        }
    }
    try {
        const options = await generateWithOpenAI(input, mode, bypass);
        const remaining = bypass ? DAY_LIMIT : Math.max(0, DAY_LIMIT - (count + 1));
        return json({ options, remaining });
    }
    catch (err) {
        return json({ error: 'Upstream error', code: 'UPSTREAM', detail: err.message || 'unknown' }, 502);
    }
}
async function generateWithOpenAI(input, mode, bypass = false) {
    if (bypass) {
        return [
            `[DEV MOCK ${mode}] ${input}`,
            `[DEV MOCK ALT ${mode}] ${input}`
        ];
    }
    const apiKey = process.env.OPENAI_API_KEY;
    const system = buildSystemPrompt(mode);
    const user = `Rewrite this message. Keep meaning, be ${label(mode)}.\n\n"""${input}"""`;
    // Add timeout protection for OpenAI API call
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('OpenAI API timeout')), 20000));
    const apiPromise = fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            temperature: 0.6,
            n: 2,
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }]
        })
    });
    const res = await Promise.race([apiPromise, timeoutPromise]);
    if (!res.ok)
        throw new Error(`OpenAI ${res.status}`);
    const data = await res.json();
    const choices = (data?.choices || []);
    const a = (choices[0]?.message?.content || '').trim();
    const b = (choices[1]?.message?.content || a).trim();
    return [a, b];
}
function buildSystemPrompt(mode) {
    const base = 'You are a professional communication assistant. Rewrite messages to be clearer and more effective while preserving the original meaning and intent.';
    const rules = {
        'polite-firm': 'Be polite but assertive. Use professional language that conveys confidence without being aggressive.',
        'confident': 'Be direct and confident. Use clear, authoritative language that shows expertise and decisiveness.',
        'no-nonsense': 'Be extremely direct and to-the-point. Remove all unnecessary pleasantries and get straight to the core message.'
    };
    return `${base}\n\nStyle: ${rules[mode]}`;
}
function label(mode) { return mode === 'polite-firm' ? 'polite but firm' : mode; }

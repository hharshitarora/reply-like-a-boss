export const config = { runtime: 'edge' };
// Helper function for JSON responses
function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        }
    });
}
export default async function handler(req) {
    try {
        // Handle CORS preflight
        if (req.method === 'OPTIONS') {
            return json({}, 204);
        }
        if (req.method !== 'POST') {
            return json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405);
        }
        // Check environment variables
        if (!process.env.OPENAI_API_KEY) {
            return json({ error: 'Missing OPENAI_API_KEY', code: 'CONFIG_ERROR' }, 500);
        }
        // Invite code validation removed - API is now open
        // For now, skip Firebase auth to get basic functionality working
        // const authHeader = req.headers.get('authorization') || '';
        // const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
        // if (!token) return json({ error: 'Unauthorized', code: 'UNAUTHENTICATED' }, 401);
        // Parse request body
        let body = null;
        try {
            body = (await req.json());
        }
        catch { }
        const input = (body?.input || '').toString();
        const mode = (body?.mode || 'confident');
        if (!input)
            return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);
        // Generate response
        const options = await generateWithOpenAI(input, mode);
        return json({ options }, 200);
    }
    catch (err) {
        return json({
            error: 'Server error',
            code: 'INTERNAL_ERROR',
            detail: err instanceof Error ? err.message : 'Unknown error'
        }, 500);
    }
}
async function generateWithOpenAI(input, mode) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey)
        throw new Error('Missing OPENAI_API_KEY');
    const system = buildSystemPrompt(mode);
    const user = `Rewrite this message. Keep meaning, be ${label(mode)}.\n\n"""${input}"""`;
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            temperature: 0.6,
            n: 2,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: user },
            ],
        }),
    });
    if (!res.ok) {
        const body = await res.text();
        throw new Error(`OpenAI ${res.status}: ${body}`);
    }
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
        'no-nonsense': 'Be extremely direct and to-the-point. Remove all unnecessary pleasantries and get straight to the core message.',
    };
    return `${base}\n\nStyle: ${rules[mode]}`;
}
function label(mode) {
    return mode === 'polite-firm' ? 'polite but firm' : mode;
}

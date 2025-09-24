export const config = { runtime: 'nodejs' };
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
    // Parse body
    let body = null;
    try {
        body = await req.json();
    }
    catch (e) {
        return json({ error: 'Invalid JSON', code: 'BAD_REQUEST' }, 400);
    }
    const input = (body?.input || '').toString();
    const mode = (body?.mode || 'confident');
    if (!input)
        return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);
    // Simple mock response without Firebase or OpenAI
    const options = [
        `[${mode.toUpperCase()}] ${input}`,
        `[${mode.toUpperCase()} ALT] ${input}`
    ];
    return json({ options, remaining: 50 });
}

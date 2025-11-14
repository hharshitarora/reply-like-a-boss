// Use Node.js runtime for better compatibility and debugging
// Edge runtime can be enabled if needed later
// export const config = { runtime: 'edge' };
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
    const user = buildUserPrompt(input, mode);
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            temperature: 0.8, // Increased for more diversity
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
    const base = `You are an expert communication coach specializing in professional messaging. Your goal is to transform tentative, unclear, or weak messages into powerful, confident communication.

CRITICAL INSTRUCTIONS:
1. Generate TWO DISTINCTLY DIFFERENT rewrites - vary sentence structure, word choice, and approach
2. Each version should feel unique while maintaining the same core message
3. Use diverse vocabulary - avoid repeating the same adjectives or phrases between versions
4. Experiment with different sentence structures (active vs passive, short vs compound, etc.)
5. Return ONLY the rewritten text - no quotes, no explanations, no meta-commentary
6. Keep the same level of formality as the original context`;
    const modeGuidelines = {
        'polite-firm': `POLITE-FIRM MODE:
- Balance warmth with authority
- Use phrases like "I'd appreciate," "Let's," "I recommend," "It would be helpful"
- Maintain respect while being assertive
- Include collaborative language but show clear boundaries
- Vary between diplomatic requests and gentle directives
- Examples of tone: "I need this by Friday" → "I'd appreciate having this by Friday to keep us on track" OR "Let's plan to have this completed by Friday"`,
        'confident': `CONFIDENT MODE:
- Project natural authority and expertise
- Use declarative statements and active voice
- Choose strong, decisive verbs (ensure, implement, establish, confirm)
- Remove hedging language (maybe, perhaps, I think, possibly)
- Vary between direct statements and strategic questions
- Examples of tone: "Can you maybe look into this?" → "Please investigate this and report back by EOD" OR "I need your analysis on this by end of day"`,
        'no-nonsense': `NO-NONSENSE MODE:
- Cut all fluff - maximum impact, minimum words
- Use imperative voice and action-oriented language
- Remove pleasantries, qualifiers, and softeners entirely
- Get straight to the point with zero ambiguity
- Vary between ultra-brief commands and terse explanations
- Examples of tone: "I was wondering if you could possibly..." → "Send me the report by 3pm" OR "Need the report. 3pm deadline"`
    };
    return `${base}\n\n${modeGuidelines[mode]}\n\nREMEMBER: Create two DIFFERENT versions with varied vocabulary and structure.`;
}
function buildUserPrompt(input, mode) {
    const examples = {
        'polite-firm': [
            'Original: "maybe we could try to do this differently?"\nVersion 1: "I recommend we take a different approach here"\nVersion 2: "Let\'s explore an alternative strategy for this"',
            'Original: "I think there might be an issue"\nVersion 1: "I\'ve identified a concern that needs attention"\nVersion 2: "There\'s an issue we should address"'
        ],
        'confident': [
            'Original: "I was thinking we should probably consider..."\nVersion 1: "We need to implement this change immediately"\nVersion 2: "This requires our immediate action"',
            'Original: "maybe you could look into this?"\nVersion 1: "Please investigate and report back by EOD"\nVersion 2: "I need your analysis on this today"'
        ],
        'no-nonsense': [
            'Original: "I was wondering if you might be able to..."\nVersion 1: "Send the files by noon"\nVersion 2: "Need files. Noon deadline"',
            'Original: "it would be great if we could possibly..."\nVersion 1: "Complete this today"\nVersion 2: "Finish by EOD"'
        ]
    };
    return `Transform this message using ${mode} style. Create TWO distinctly different versions with varied vocabulary and sentence structures.

Examples of the diversity I expect:
${examples[mode].join('\n\n')}

Now rewrite this message:
"""${input}"""

Provide two different versions - make them feel unique from each other.`;
}
function label(mode) {
    return mode === 'polite-firm' ? 'polite but firm' : mode;
}

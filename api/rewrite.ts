export const config = { runtime: 'nodejs' };

type Body = { input: string; mode: 'polite-firm' | 'confident' | 'no-nonsense' };

// Helper function for JSON responses
function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-invite-code',
    }
  });
}

export default async function handler(req: Request): Promise<Response> {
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

    // Simple invite code validation using environment variable list
    const providedInvite = (req.headers.get('x-invite-code') || '').trim();
    if (!providedInvite) return json({ error: 'Missing invite', code: 'INVITE_REQUIRED' }, 403);
    
    const validCodes = (process.env.INVITE_CODES || '').split(',').map(code => code.trim());
    if (!validCodes.includes(providedInvite)) {
      return json({ error: 'Invalid invite', code: 'INVALID_INVITE' }, 403);
    }

    // For now, skip Firebase auth to get basic functionality working
    // const authHeader = req.headers.get('authorization') || '';
    // const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    // if (!token) return json({ error: 'Unauthorized', code: 'UNAUTHENTICATED' }, 401);

    // Parse request body
    let body: Body | null = null;
    try { body = (await req.json()) as Body; } catch {}
    const input = (body?.input || '').toString();
    const mode = (body?.mode || 'confident') as Body['mode'];
    if (!input) return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);

    // Generate response
    const options = await generateWithOpenAI(input, mode);
    return json({ options }, 200);
    
  } catch (err) {
    return json({ 
      error: 'Server error', 
      code: 'INTERNAL_ERROR',
      detail: err instanceof Error ? err.message : 'Unknown error'
    }, 500);
  }
}

async function generateWithOpenAI(input: string, mode: Body['mode']): Promise<[string, string]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY');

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
  const choices = (data?.choices || []) as Array<{ message?: { content?: string } }>;
  const a = (choices[0]?.message?.content || '').trim();
  const b = (choices[1]?.message?.content || a).trim();
  return [a, b];
}

function buildSystemPrompt(mode: Body['mode']): string {
  const base = 'You are a professional communication assistant. Rewrite messages to be clearer and more effective while preserving the original meaning and intent.';
  const rules: Record<Body['mode'], string> = {
    'polite-firm': 'Be polite but assertive. Use professional language that conveys confidence without being aggressive.',
    'confident': 'Be direct and confident. Use clear, authoritative language that shows expertise and decisiveness.',
    'no-nonsense': 'Be extremely direct and to-the-point. Remove all unnecessary pleasantries and get straight to the core message.',
  };
  return `${base}\n\nStyle: ${rules[mode]}`;
}

function label(mode: Body['mode']): string {
  return mode === 'polite-firm' ? 'polite but firm' : mode;
}

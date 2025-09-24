export const config = { runtime: 'nodejs' };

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
  if (req.method === 'OPTIONS') return json({}, 204);
  if (req.method !== 'POST') return json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405);

  const bypass = process.env.LOCAL_DEV_BYPASS === '1';
  if (!process.env.OPENAI_API_KEY && !bypass) return json({ error: 'Missing OPENAI_API_KEY', code: 'CONFIG_ERROR' }, 500);

  // Simple auth bypass for now - just check for any token
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return json({ error: 'Unauthorized', code: 'UNAUTHENTICATED' }, 401);

  // Parse body
  let body = null;
  try { body = await req.json(); } catch {}
  const input = (body?.input || '').toString();
  const mode = (body?.mode || 'confident');
  if (!input) return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);

  try {
    const options = await generateWithOpenAI(input, mode, bypass);
    const remaining = bypass ? DAY_LIMIT : DAY_LIMIT; // No usage tracking for now
    return json({ options, remaining });
  } catch (err) {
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
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('OpenAI API timeout')), 20000)
  );
  
  const apiPromise = fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.6,
      n: 2,
      messages: [ { role: 'system', content: system }, { role: 'user', content: user } ]
    })
  });
  
  const res = await Promise.race([apiPromise, timeoutPromise]);
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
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
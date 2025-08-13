export const config = { runtime: 'edge' };

type Body = { input: string; mode: 'polite-firm' | 'confident' | 'no-nonsense' };

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export default async function handler(req: Request): Promise<Response> {
  // Optional invite code gate
  const inviteEnv = ((globalThis as any)?.process?.env?.INVITE_CODES as string | undefined) || '';
  if (inviteEnv) {
    const provided = req.headers.get('x-invite-code') || '';
    const allowedSet = new Set(inviteEnv.split(',').map((s) => s.trim()).filter(Boolean));
    if (!allowedSet.has(provided)) {
      return json({ error: 'Forbidden' }, 403);
    }
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  let body: Body | null = null;
  try { body = (await req.json()) as Body; } catch {}
  const input = (body?.input || '').toString();
  const mode = (body?.mode || 'confident') as Body['mode'];
  if (!input) return json({ error: 'Missing input' }, 400);

  try {
    const options = await generateWithOpenAI(input, mode);
    return json({ options }, 200);
  } catch (err) {
    return json({ error: 'Upstream error', detail: (err as Error)?.message || 'unknown' }, 502);
  }
}

async function generateWithOpenAI(input: string, mode: Body['mode']): Promise<[string, string]> {
  // Edge runtime may not have Node typings; read from globalThis to avoid TS errors
  const apiKey = (globalThis as any)?.process?.env?.OPENAI_API_KEY as string | undefined;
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
  const b = (choices[1]?.message?.content || '').trim();
  return [a, b];
}

function buildSystemPrompt(mode: Body['mode']): string {
  const base = `You are Boss Dial, a workplace-safe rewrite assistant.\n- Keep original meaning.\n- No insults, no identity terms, no profanity.\n- Prefer active voice, strong verbs, short sentences.\n- Never invent facts or commitments.`;
  const rules: Record<Body['mode'], string> = {
    'polite-firm': `Tone: warm but direct. Allow please/thanks. Remove hedging (just, sorry, I think).`,
    'confident': `Tone: crisp and professional. Remove softeners and qualifiers. Lead with outcome.`,
    'no-nonsense': `Tone: highly concise and assertive. Zero fluff. State decision and next step.`,
  };
  return `${base}\n${rules[mode]}`;
}

function label(mode: Body['mode']): string {
  switch (mode) {
    case 'polite-firm': return 'polite but firm';
    case 'confident': return 'confident and direct';
    case 'no-nonsense': return 'no‑nonsense and highly concise';
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
}



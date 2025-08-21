export const config = { runtime: 'nodejs18.x' };
import { getAuth, getDb } from './_firebaseAdmin';

type Body = { input: string; mode: 'polite-firm' | 'confident' | 'no-nonsense' };

// Include custom invite header in CORS allow list so the extension can pass it
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-invite-code',
};

export default async function handler(req: Request): Promise<Response> {
  // Auth (secure via firebase-admin verifyIdToken)
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return json({ error: 'Unauthorized', code: 'UNAUTHENTICATED' }, 401);
  let decoded: any;
  try { decoded = await getAuth().verifyIdToken(token); } catch { return json({ error: 'Unauthorized', code: 'UNAUTHENTICATED' }, 401); }
  const uid: string = decoded.uid;
  const email: string | undefined = decoded.email;

  // Firestore invite claim / validation
  const db = getDb();
  const providedInvite = (req.headers.get('x-invite-code') || '').trim();
  if (!providedInvite) return json({ error: 'Missing invite', code: 'INVITE_REQUIRED' }, 403);
  const inviteRef = db.collection('invites').doc(providedInvite);
  const snap = await inviteRef.get();
  if (!snap.exists) return json({ error: 'Invalid invite', code: 'INVALID_INVITE' }, 403);
  const data = snap.data() as any;
  if (data.status === 'revoked') return json({ error: 'Invite revoked', code: 'INVITE_REVOKED' }, 403);
  const assigned = data.assignedToEmail as string | undefined;
  // If unassigned, claim it with this email (if email present)
  if (!assigned && email) {
    await inviteRef.set({ ...data, assignedToEmail: email, claimedAt: Date.now(), status: 'active' }, { merge: true });
  } else if (assigned && email && assigned !== email) {
    return json({ error: 'Invite belongs to another user', code: 'INVITE_MISMATCH' }, 403);
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405);
  }

  let body: Body | null = null;
  try { body = (await req.json()) as Body; } catch {}
  const input = (body?.input || '').toString();
  const mode = (body?.mode || 'confident') as Body['mode'];
  if (!input) return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);

  try {
    // Usage enforcement (simple non-atomic counter)
    const dayKey = new Date().toISOString().slice(0,10);
    const usageRef = db.collection('usageDaily').doc(`${uid}_${dayKey}`);
    const usageSnap = await usageRef.get();
    let count = usageSnap.exists ? (usageSnap.data()?.count || 0) : 0;
    const DAY_LIMIT = 50;
    if (count >= DAY_LIMIT) return json({ error: 'Daily limit reached', code: 'LIMIT_EXCEEDED' }, 429);
    await usageRef.set({ uid, date: dayKey, count: count + 1 }, { merge: true });
    const options = await generateWithOpenAI(input, mode);
    return json({ options, remaining: Math.max(0, DAY_LIMIT - (count + 1)) }, 200);
  } catch (err) {
  return json({ error: 'Upstream error', code: 'UPSTREAM', detail: (err as Error)?.message || 'unknown' }, 502);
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
    default: return 'confident and direct';
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
}



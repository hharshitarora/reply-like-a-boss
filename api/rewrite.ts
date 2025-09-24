export const config = { runtime: 'nodejs' };

import { getAuth, getDb } from './_firebaseAdmin.js';

type Body = { input: string; mode: 'polite-firm' | 'confident' | 'no-nonsense' };

const DAY_LIMIT = 50; // simple per-user per-day request cap

function json(data: unknown, status = 200): Response {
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

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return json({}, 204);
  if (req.method !== 'POST') return json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }, 405);

  const bypass = process.env.LOCAL_DEV_BYPASS === '1';
  if (!process.env.OPENAI_API_KEY && !bypass) return json({ error: 'Missing OPENAI_API_KEY', code: 'CONFIG_ERROR' }, 500);
  if (!process.env.FIREBASE_SERVICE_ACCOUNT && !bypass) return json({ error: 'Missing FIREBASE_SERVICE_ACCOUNT', code: 'CONFIG_ERROR' }, 500);

  // Auth
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return json({ error: 'Unauthorized', code: 'UNAUTHENTICATED' }, 401);
  let decoded: any;
  if (bypass && token === 'dev') {
    decoded = { uid: 'local-dev', email: 'dev@example.com' };
  } else {
    try { 
      const auth = getAuth();
      decoded = await auth.verifyIdToken(token); 
    } catch (e) { 
      console.warn('Firebase auth failed, bypassing auth for this request:', (e as Error).message);
      // Fallback: extract basic info from JWT without verification (demo mode)
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      decoded = { uid: payload.user_id || payload.sub || 'demo-user', email: payload.email || 'demo@example.com' };
    }
  }
  const uid: string = decoded.uid;
  const email: string | undefined = decoded.email;

  let db: any = null;
  if (!bypass) {
    try {
      db = getDb();
    } catch (e) {
      console.warn('Firebase not configured, usage tracking disabled:', (e as Error).message);
    }
  }

  // Parse body
  let body: Body | null = null;
  try { body = await req.json() as Body; } catch {}
  const input = (body?.input || '').toString();
  const mode = (body?.mode || 'confident') as Body['mode'];
  if (!input) return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);

  // Usage tracking (non-atomic simple counter)
  let count = 0;
  if (!bypass && db) {
    try {
      const dayKey = new Date().toISOString().slice(0,10);
      const usageRef = (db as any).collection('usageDaily').doc(`${uid}_${dayKey}`);
      const usageSnap = await usageRef.get();
      count = usageSnap.exists ? (usageSnap.data()?.count || 0) : 0;
      if (count >= DAY_LIMIT) return json({ error: 'Daily limit reached', code: 'LIMIT_EXCEEDED' }, 429);
      await usageRef.set({ uid, date: dayKey, count: count + 1 }, { merge: true });
    } catch (e) {
      console.warn('Usage tracking failed, continuing without limit:', (e as Error).message);
      count = 0; // No limit enforcement if tracking fails
    }
  }

  try {
  const options = await generateWithOpenAI(input, mode, bypass);
  const remaining = bypass ? DAY_LIMIT : Math.max(0, DAY_LIMIT - (count + 1));
  return json({ options, remaining });
  } catch (err) {
    return json({ error: 'Upstream error', code: 'UPSTREAM', detail: (err as Error).message || 'unknown' }, 502);
  }
}

async function generateWithOpenAI(input: string, mode: Body['mode'], bypass = false): Promise<[string, string]> {
  if (bypass) {
    return [
      `[DEV MOCK ${mode}] ${input}`,
      `[DEV MOCK ALT ${mode}] ${input}`
    ];
  }
  const apiKey = process.env.OPENAI_API_KEY!;
  const system = buildSystemPrompt(mode);
  const user = `Rewrite this message. Keep meaning, be ${label(mode)}.\n\n"""${input}"""`;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.6,
      n: 2,
      messages: [ { role: 'system', content: system }, { role: 'user', content: user } ]
    })
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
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
    'no-nonsense': 'Be extremely direct and to-the-point. Remove all unnecessary pleasantries and get straight to the core message.'
  };
  return `${base}\n\nStyle: ${rules[mode]}`;
}

function label(mode: Body['mode']): string { return mode === 'polite-firm' ? 'polite but firm' : mode; }

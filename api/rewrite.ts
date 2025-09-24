export const config = { runtime: 'nodejs' };

type Body = { input: string; mode: 'polite-firm' | 'confident' | 'no-nonsense' };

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

  // Parse body
  let body: Body | null = null;
  try { 
    body = await req.json() as Body; 
  } catch (e) {
    return json({ error: 'Invalid JSON', code: 'BAD_REQUEST' }, 400);
  }
  
  const input = (body?.input || '').toString();
  const mode = (body?.mode || 'confident') as Body['mode'];
  if (!input) return json({ error: 'Missing input', code: 'BAD_REQUEST' }, 400);

  // Simple mock response without Firebase or OpenAI
  const options = [
    `[${mode.toUpperCase()}] ${input}`,
    `[${mode.toUpperCase()} ALT] ${input}`
  ];
  
  return json({ options, remaining: 50 });
}

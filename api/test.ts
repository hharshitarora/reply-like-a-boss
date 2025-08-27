export const config = { runtime: 'nodejs' };

export default async function handler(req: Request): Promise<Response> {
  const hasFirebaseEnv = !!process.env.FIREBASE_SERVICE_ACCOUNT;
  const hasOpenAIEnv = !!process.env.OPENAI_API_KEY;
  
  return new Response(JSON.stringify({
    status: 'ok',
    env: {
      firebase: hasFirebaseEnv,
      openai: hasOpenAIEnv,
    },
    method: req.method,
  }), {
    headers: { 'Content-Type': 'application/json' }
  });
}

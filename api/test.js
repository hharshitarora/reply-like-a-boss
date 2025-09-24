export const config = { runtime: 'edge' };
export default async function handler(req) {
    try {
        const hasFirebaseEnv = !!process.env.FIREBASE_SERVICE_ACCOUNT;
        const hasOpenAIEnv = !!process.env.OPENAI_API_KEY;
        return new Response(JSON.stringify({
            status: 'ok',
            env: {
                firebase: hasFirebaseEnv,
                openai: hasOpenAIEnv,
                nodeVersion: process.version,
            },
            method: req.method,
            timestamp: new Date().toISOString(),
        }), {
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            }
        });
    }
    catch (error) {
        return new Response(JSON.stringify({
            error: 'Handler error',
            message: error instanceof Error ? error.message : 'Unknown error'
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}

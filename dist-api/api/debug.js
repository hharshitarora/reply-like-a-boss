export const config = { runtime: 'nodejs' };
export default async function handler(req) {
    try {
        const hasOpenAI = !!process.env.OPENAI_API_KEY;
        const hasInviteCodes = !!process.env.INVITE_CODES;
        const inviteCodesValue = process.env.INVITE_CODES ? process.env.INVITE_CODES.substring(0, 50) + '...' : 'undefined';
        return new Response(JSON.stringify({
            status: 'ok',
            env: {
                openai: hasOpenAI,
                inviteCodes: hasInviteCodes,
                inviteCodesPreview: inviteCodesValue,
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

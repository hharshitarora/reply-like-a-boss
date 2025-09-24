export const config = { runtime: 'nodejs' };
export default async function handler(req) {
    try {
        // Test Firebase Admin import
        const { getAuth, getDb } = await import('./_firebaseAdmin.js');
        // Test basic Firebase operations
        const auth = getAuth();
        const db = getDb();
        return new Response(JSON.stringify({
            status: 'Firebase Admin loaded successfully',
            authApp: !!auth.app,
            dbConnected: !!db,
        }), {
            headers: { 'Content-Type': 'application/json' }
        });
    }
    catch (error) {
        return new Response(JSON.stringify({
            error: 'Firebase Admin failed',
            message: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}

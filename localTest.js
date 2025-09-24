// Local end-to-end style test using bypass mode (no real Firebase/OpenAI needed)
// Usage: npx ts-node localTest.ts
process.env.LOCAL_DEV_BYPASS = '1';
process.env.INVITE_CODES = 'ALPHA,BETA,GAMMA';
// OPENAI key not required in bypass
import handler from './api/rewrite.ts';
async function run() {
    const body = { input: 'Can you hop on a quick call later today?', mode: 'confident' };
    const req = new Request('http://localhost/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer dev' },
        body: JSON.stringify(body)
    });
    const res = await handler(req);
    console.log('Status:', res.status);
    const json = await res.json();
    console.log('Response:', json);
}
run().catch(e => { console.error(e); process.exit(1); });

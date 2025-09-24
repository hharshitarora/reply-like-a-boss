// Local end-to-end style test using bypass mode (no real Firebase/OpenAI needed)
// Run: node localTest.mjs

process.env.LOCAL_DEV_BYPASS = '1';
process.env.INVITE_CODES = 'ALPHA,BETA,GAMMA';

import handler from './dist-api/api/rewrite.js';

const body = { input: 'Can you hop on a quick call later today?', mode: 'confident' };
// Mock Request for Node.js
const req = {
  method: 'POST',
  headers: {
    get: (key) => {
      const map = { 'content-type': 'application/json', 'authorization': 'Bearer dev' };
      return map[key.toLowerCase()];
    }
  },
  json: async () => body,
  url: 'http://localhost/api/rewrite'
};
const res = await handler(req);
console.log('Status:', res.status);
const json = await res.json();
console.log('Response:', json);
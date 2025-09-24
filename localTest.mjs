// Local end-to-end style test for edge runtime API
// Run: node localTest.mjs

process.env.OPENAI_API_KEY = 'test-key';

// Mock Response for Node.js
globalThis.Response = class Response {
  constructor(body, init = {}) {
    this.body = body;
    this.init = init;
  }
  async json() { return JSON.parse(this.body); }
  get status() { return this.init.status || 200; }
  get headers() { return new Map(Object.entries(this.init.headers || {})); }
};

// Mock fetch for Node.js
globalThis.fetch = async (url, options) => {
  // Mock OpenAI API response
  return {
    ok: true,
    status: 200,
    json: async () => ({
      choices: [
        { message: { content: `[MOCK ${options.body.includes('confident') ? 'CONFIDENT' : 'POLITE'}] Can you hop on a quick call later today?` } },
        { message: { content: `[MOCK ALT ${options.body.includes('confident') ? 'CONFIDENT' : 'POLITE'}] Can you hop on a quick call later today?` } }
      ]
    })
  };
};

import handler from './dist-api/api/rewrite.js';

const body = { input: 'Can you hop on a quick call later today?', mode: 'confident' };
// Mock Request for Node.js
const req = {
  method: 'POST',
  headers: {
    get: (key) => {
      const map = { 
        'content-type': 'application/json'
      };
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
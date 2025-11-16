// Local development server for API testing
import http from 'http';
import handler from './api/rewrite.js';

// Set a test OpenAI key to test if endpoint is reachable
if (!process.env.OPENAI_API_KEY) {
  process.env.OPENAI_API_KEY = 'sk-test-dummy';
}

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);
  
  // Route API calls to handler
  if (req.url.startsWith('/api/rewrite')) {
    handler(req, res);
  } else {
    res.statusCode = 404;
    res.end('Not found');
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`✅ Local API server running on http://localhost:${PORT}`);
  console.log(`Test: curl -X POST http://localhost:${PORT}/api/rewrite -H "Content-Type: application/json" -d '{"input":"test","mode":"confident"}'`);
});


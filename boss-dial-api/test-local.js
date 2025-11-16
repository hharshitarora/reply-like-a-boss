// Local test server for the API
import http from 'http';
import url from 'url';

// Mock OpenAI response for testing
async function mockOpenAI() {
  return ['We need to implement this approach immediately', 'Let\'s move forward with this strategy'];
}

// Simple JSON response helper
function sendJson(res, data, status = 200) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

// Main handler
async function handleRequest(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Test endpoint
  if (pathname === '/api/test') {
    sendJson(res, { message: 'Test endpoint working!', method: req.method });
    return;
  }

  // Rewrite endpoint
  if (pathname === '/api/rewrite' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const input = data.input || '';
        const mode = data.mode || 'confident';

        if (!input) {
          sendJson(res, { error: 'Missing input' }, 400);
          return;
        }

        console.log(`Processing: "${input}" in "${mode}" mode`);
        
        // For testing, just return mock data
        const options = await mockOpenAI();
        sendJson(res, { options }, 200);
      } catch (err) {
        console.error('Error:', err.message);
        sendJson(res, { error: err.message }, 500);
      }
    });
    return;
  }

  // 404
  sendJson(res, { error: 'Not found' }, 404);
}

// Create and start server
const server = http.createServer(handleRequest);
const PORT = 3000;

server.listen(PORT, () => {
  console.log(`✅ Local API server running on http://localhost:${PORT}`);
  console.log('Test endpoints:');
  console.log('  GET  http://localhost:3000/api/test');
  console.log('  POST http://localhost:3000/api/rewrite');
});


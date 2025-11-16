// Test the actual compiled handler
import http from 'http';
import url from 'url';
import handler from './api/rewrite.js';

// Mock environment
process.env.OPENAI_API_KEY = 'sk-test';

// Create a simple wrapper
function createServer() {
  return http.createServer((req, res) => {
    console.log(`${req.method} ${req.url}`);
    handler(req, res);
  });
}

const server = createServer();
const PORT = 3001;

server.listen(PORT, () => {
  console.log(`✅ Real handler test server running on http://localhost:${PORT}`);
  console.log('Test with:');
  console.log('  curl -X POST http://localhost:3001/api/rewrite \\');
  console.log('    -H "Content-Type: application/json" \\');
  console.log('    -d \'{"input":"test","mode":"confident"}\'');
});


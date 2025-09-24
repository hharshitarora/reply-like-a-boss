import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const extensionDir = join(__dirname, '..');
const distDir = join(extensionDir, 'dist');

// Load environment variables
const envPath = join(extensionDir, '.env');
let envVars = {};
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
      envVars[key.trim()] = value.trim().replace(/['"]/g, '');
    }
  });
}

// Copy popup.html to dist
const popupHtmlSrc = join(extensionDir, 'popup.html');
const popupHtmlDist = join(distDir, 'popup.html');

if (existsSync(popupHtmlSrc)) {
  copyFileSync(popupHtmlSrc, popupHtmlDist);
  console.log('✅ Copied popup.html to dist');
} else {
  console.warn('⚠️ popup.html not found in extension directory');
}

// Keep manifest.json unchanged so Chrome Identity can use the declared oauth2 client
try {
  const manifestPath = join(distDir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log('✅ Manifest.json preserved for Chrome Identity');
} catch (error) {
  console.error('❌ Failed to verify manifest.json:', error);
}

// NOTE: Vite now bundles src/popup.ts to dist/popup.js. Do not overwrite it here.
// Keeping manifest adjustments only.

console.log('✅ Build process complete');

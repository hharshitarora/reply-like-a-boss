import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const extensionDir = join(__dirname, '..');
const distDir = join(extensionDir, 'dist');

// ============================================
// OAuth Client ID Configuration
// ============================================
// DEV: For local development (extension ID: ecjjndbgnglkpagglcogcepjpjnbpmhh)
const OAUTH_CLIENT_ID_DEV = '441870357878-bicgbrfup4lsk08g8m635jmc71m5mjfn.apps.googleusercontent.com';

// PROD: For published Chrome Web Store extension
const OAUTH_CLIENT_ID_PROD = '441870357878-ersh7melu0v4j9remlbgues0ausbjcai.apps.googleusercontent.com';

// Extension keys (control extension ID). Keep prod key out of source; pass via env.
const EXTENSION_KEY_DEV = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAj3hKR5AEAdBNbBFK+lQGSblOOPPG42h3Uxjk/bllrdmRQOTvd8/gQH9ST/V6s0CXUe+0+jbg5dn7TL3MHdo0v39nI44NsZWPqPlb9y1+XAF/rKedt6cfvo8lTBgmzGr/NqQUhNlUVr8cn4hsnRmZe2XxfTLni4FHEnLVYrwjLwaaagBNGSY/vg5foNQoBoIVW2nzIj9NvsTbHftpsN70pVzTvygfW2fR3uj8C36K4oySQPHDPB2St3pY9NzUYoCSEdIqIJvaj2LG4OWy4UaD2I0yg4Nu1vBqU0N2um8qEDd3r0RvUPX+A3aNVn9+UaLWNony7vwvbddTBiCgvHY//QIDAQAB';
const EXTENSION_KEY_PROD = process.env.EXTENSION_KEY_PROD || '';

// Set build environment: 'dev' or 'prod'
// Can be passed as: npm run build:dev OR npm run build:prod
// Or: node scripts/build-popup.mjs dev|prod
const BUILD_ENV = process.argv[2] || process.env.BUILD_ENV || 'dev';
// ============================================

const OAUTH_CLIENT_ID = BUILD_ENV === 'prod' ? OAUTH_CLIENT_ID_PROD : OAUTH_CLIENT_ID_DEV;

console.log(`🔧 Building for: ${BUILD_ENV.toUpperCase()}`);
console.log(`🔑 Using OAuth Client ID: ${OAUTH_CLIENT_ID.substring(0, 20)}...`);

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

// Update manifest.json with correct OAuth client ID based on BUILD_ENV
try {
  const manifestPath = join(distDir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
  
  // Update the OAuth client ID
  if (manifest.oauth2) {
    manifest.oauth2.client_id = OAUTH_CLIENT_ID;
  }

  // Inject the correct extension key per environment
  if (BUILD_ENV === 'dev') {
    manifest.key = EXTENSION_KEY_DEV;
    console.log('✅ Applied DEV extension key (dev ID preserved)');
  } else if (EXTENSION_KEY_PROD) {
    manifest.key = EXTENSION_KEY_PROD;
    console.log('✅ Applied PROD extension key from EXTENSION_KEY_PROD');
  } else {
    delete manifest.key;
    console.log('ℹ️ No PROD key provided; key removed for prod build');
  }
  
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`✅ Manifest.json updated with ${BUILD_ENV.toUpperCase()} OAuth client ID`);
} catch (error) {
  console.error('❌ Failed to update manifest.json:', error);
}

// NOTE: Vite now bundles src/popup.ts to dist/popup.js. Do not overwrite it here.
// Keeping manifest adjustments only.

console.log('✅ Build process complete');

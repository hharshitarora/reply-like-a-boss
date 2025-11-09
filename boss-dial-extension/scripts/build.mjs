// Inject minimal crypto.getRandomValues polyfill before importing Vite CLI
import * as nodeCrypto from 'node:crypto';

function ensureGetRandomValues(target) {
  if (!target || typeof target.getRandomValues === 'function') return;
  target.getRandomValues = (typedArray) => {
    if (!typedArray || typeof typedArray !== 'object' || !('byteLength' in typedArray)) {
      throw new TypeError('Expected an ArrayBufferView');
    }
    nodeCrypto.randomFillSync(typedArray);
    return typedArray;
  };
}

if (typeof globalThis.crypto === 'undefined') {
  globalThis.crypto = {};
}
ensureGetRandomValues(globalThis.crypto);
if (!nodeCrypto.webcrypto) {
  // @ts-ignore
  nodeCrypto.webcrypto = {};
}
ensureGetRandomValues(nodeCrypto.webcrypto);

// Now run Vite build programmatically
import { build } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const viteConfigTsPath = resolve(__dirname, '..', 'vite.config.ts');
let userConfigFactory;
try {
  // Naive transpile: strip type annotations (very limited) for this controlled file
  let src = readFileSync(viteConfigTsPath, 'utf8')
    .replace(/: \w+\s*(?=[=,)}])/g, '') // remove simple type annotations
    .replace(/import type[^;]+;\n/g, '');
  // Write to a temp .mjs in memory via data URL
  const dataUrl = 'data:text/javascript;base64,' + Buffer.from(src, 'utf8').toString('base64');
  const mod = await import(dataUrl);
  userConfigFactory = mod.default;
} catch (e) {
  console.error('Failed to load vite.config.ts', e);
  process.exit(1);
}

const finalConfig = userConfigFactory({ mode: process.env.NODE_ENV || 'production' });
build(finalConfig)
  .catch((err) => { console.error(err); process.exit(1); });

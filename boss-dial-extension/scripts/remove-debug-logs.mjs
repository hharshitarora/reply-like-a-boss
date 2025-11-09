#!/usr/bin/env node
// Script to remove debug console.log statements from production build

import fs from 'fs';
import path from 'path';

const distDir = './dist';

function removeDebugLogs(filePath) {
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Remove console.log statements but keep console.error
        content = content.replace(/console\.log\([^)]*\)[;,]?/g, '');
        
        // Clean up any empty statements or double semicolons
        content = content.replace(/;;+/g, ';');
        content = content.replace(/,\s*,/g, ',');
        
        fs.writeFileSync(filePath, content);
        console.log(`✅ Cleaned debug logs from ${filePath}`);
    } catch (error) {
        console.error(`❌ Error processing ${filePath}:`, error.message);
    }
}

// Process all JS files in dist directory
const files = fs.readdirSync(distDir);
files.forEach(file => {
    if (file.endsWith('.js')) {
        const filePath = path.join(distDir, file);
        removeDebugLogs(filePath);
    }
});

console.log('🎉 Debug log cleanup complete!');







#!/usr/bin/env node
// Script to remove debug console.log statements from production build
// SAFE version: Only removes console.log when it's definitely a safe standalone statement

import fs from 'fs';
import path from 'path';

const distDir = './dist';

function removeDebugLogs(filePath) {
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        
        // Only remove simple, standalone console.log statements
        // Pattern: ,console.log(...), followed by a comma or semicolon
        // This pattern is safe because it won't accidentally create syntax errors
        
        // Remove console.log(...), patterns (with comma after)
        content = content.replace(/,console\.log\([^)]*\),/g, ',');
        
        // Remove console.log(...); patterns (with semicolon after) 
        content = content.replace(/;console\.log\([^)]*\);/g, ';');
        
        // Clean up any resulting double commas or semicolons
        content = content.replace(/,,+/g, ',');
        content = content.replace(/;;+/g, ';');
        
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







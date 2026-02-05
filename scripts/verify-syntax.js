const fs = require('fs');
const code = fs.readFileSync('scraper.ts', 'utf-8');
console.log('File length:', code.length);
console.log('Lines:', code.split('\n').length);
console.log('First 200 chars:', code.substring(0, 200));

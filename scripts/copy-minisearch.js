const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '../node_modules/minisearch/dist/umd/index.js');
const dest = path.join(__dirname, '../public/minisearch.min.js');

if (!fs.existsSync(src)) {
  console.error('MiniSearch not found. Run `npm install` first.');
  process.exit(1);
}

fs.copyFileSync(src, dest);
const size = (fs.statSync(dest).size / 1024).toFixed(1);
console.log(`✓ MiniSearch copied to public/minisearch.min.js (${size} KB)`);

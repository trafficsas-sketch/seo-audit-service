const fs = require('fs');
const path = require('path');

const tempFiles = ['move-all.js', 'move-frontend.js', 'move-src.js', 'copy-src.js',
  'check.js', 'final-deploy-test.js', 'find_token.js', 'gen_scanner_p1.js',
  'wait-final.js', '_clean.js', 'cleanup.js', 'gen.js', 'convert.py',
  'cleanup-all.js'];
tempFiles.forEach(f => {
  const p = path.join(__dirname, f);
  if (fs.existsSync(p)) { fs.unlinkSync(p); console.log('Deleted:', f); }
});
console.log('Cleanup complete');

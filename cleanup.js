const fs = require('fs');
const d = 'frontend';
['test.js', 'test_api.js'].forEach(f => {
  try { fs.unlinkSync(d + '/' + f); } catch (e) {}
});
console.log('cleaned');
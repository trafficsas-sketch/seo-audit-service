const fs = require('fs');
try { fs.unlinkSync('vercel.json'); console.log('removed vercel.json'); } catch(e) { console.log('error:', e.message); }
try { fs.unlinkSync('package.json'); console.log('removed package.json'); } catch(e) { console.log('error:', e.message); }
try { fs.unlinkSync('get_logs.js'); console.log('removed get_logs.js'); } catch(e) { console.log('error:', e.message); }
try { fs.unlinkSync('deploy.js'); console.log('removed deploy.js'); } catch(e) { console.log('error:', e.message); }
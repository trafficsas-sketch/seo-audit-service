const https = require('https');
const data = JSON.stringify({ url: 'https://leads.su', depth: 1 });
const opts = {
  hostname: 'seo-audit-xi-five.vercel.app',
  path: '/api/scan',
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
};
const req = https.request(opts, (res) => {
  console.log('Status:', res.statusCode);
  let d = '';
  res.on('data', (c) => d += c);
  res.on('end', () => {
    try {
      const j = JSON.parse(d);
      console.log('Score:', j.result?.overall_score);
      console.log('Sections:', j.result?.sections?.map(s => s.section + ':' + s.score).join(', '));
      console.log('OK!');
    } catch {
      console.log('Body:', d.substring(0, 500));
    }
  });
});
req.on('error', (e) => console.log('Error:', e.message));
req.on('timeout', () => { console.log('Timeout'); req.destroy(); });
req.setTimeout(25000);
req.write(data);
req.end();
const https = require('https');

// Test main site
https.get('https://seo-audit-xi-five.vercel.app', res => {
  console.log('Site status:', res.statusCode);
  res.resume();
}).on('error', e => {
  console.log('Site error:', e.message);
});

// Test API
const data = JSON.stringify({ url: 'https://example.com', depth: 1 });
const req = https.request('https://seo-audit-xi-five.vercel.app/api/scan', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
}, res => {
  console.log('API status:', res.statusCode);
  let body = '';
  res.on('data', c => body += c);
  res.on('end', () => {
    try {
      const r = JSON.parse(body);
      if (r.result) {
        console.log('Score:', r.result.overall_score);
        r.result.sections.forEach(s => {
          const ids = s.issues.map(i => i.id);
          const dupes = ids.filter((id, idx) => ids.indexOf(id) !== idx);
          console.log(`[${s.section}] ${s.issues.length} issues, dups: ${dupes.length ? [...new Set(dupes)].join(', ') : 'none'}`);
        });
      } else {
        console.log('Error:', r.error);
      }
    } catch(e) {
      console.log('Raw:', body.substring(0, 500));
    }
    process.exit(0);
  });
});
req.on('error', e => { console.error('API error:', e.message); process.exit(1); });
req.setTimeout(30000, () => { console.log('API timeout'); process.exit(1); });
req.write(data);
req.end();

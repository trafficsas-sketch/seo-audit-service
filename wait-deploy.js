const https = require('https');

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function test() {
  console.log('Waiting 15min for Vercel deploy...');
  await sleep(900000);
  console.log('Testing...');
  
  const data = JSON.stringify({ url: 'https://leads.su', depth: 1 });
  const req = https.request('https://seo-audit-xi-five.vercel.app/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
  }, res => {
    let body = '';
    res.on('data', c => body += c);
    res.on('end', () => {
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
      process.exit(0);
    });
  });
  req.on('error', e => { console.error(e.message); process.exit(1); });
  req.setTimeout(35000, () => { console.log('Timeout'); process.exit(1); });
  req.write(data);
  req.end();
}

test().catch(e => console.error(e.message));

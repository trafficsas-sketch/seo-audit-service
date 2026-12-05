const https = require('https');

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function test() {
  console.log('Testing depth=1...');
  const data1 = JSON.stringify({ url: 'https://leads.su', depth: 1 });
  const result1 = await new Promise((resolve, reject) => {
    const req = https.request('https://seo-audit-xi-five.vercel.app/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data1) }
    }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject);
    req.setTimeout(35000, () => reject(new Error('Timeout')));
    req.write(data1);
    req.end();
  });

  console.log('\n=== depth=1 ===');
  if (result1.result) {
    result1.result.sections.forEach(s => {
      const ids = s.issues.map(i => i.id);
      const dupes = ids.filter((id, idx) => ids.indexOf(id) !== idx);
      console.log(`[${s.section}] ${s.issues.length} issues, dups: ${dupes.length ? [...new Set(dupes)].join(', ') : 'none'}`);
    });
  }

  console.log('\nWaiting 10s for depth=50...');
  await sleep(10000);

  console.log('\nTesting depth=50...');
  const data50 = JSON.stringify({ url: 'https://leads.su', depth: 50 });
  const result50 = await new Promise((resolve, reject) => {
    const req = https.request('https://seo-audit-xi-five.vercel.app/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data50) }
    }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve(JSON.parse(body)));
    });
    req.on('error', reject);
    req.setTimeout(35000, () => reject(new Error('Timeout')));
    req.write(data50);
    req.end();
  });

  console.log('\n=== depth=50 ===');
  if (result50.result) {
    result50.result.sections.forEach(s => {
      const ids = s.issues.map(i => i.id);
      const dupes = ids.filter((id, idx) => ids.indexOf(id) !== idx);
      console.log(`[${s.section}] ${s.issues.length} issues, dups: ${dupes.length ? [...new Set(dupes)].join(', ') : 'none'}`);
    });
  }
}

test().catch(e => console.error(e.message));

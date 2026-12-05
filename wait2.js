const https = require('https');

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function test() {
  console.log('Waiting 5min...');
  await sleep(300000);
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
        console.log('Pages count:', r.result.pages_count);
        console.log('Pages:', r.result.pages?.length || 0);
        console.log('Aggregated sections:', r.result.aggregated_sections?.length || 0);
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

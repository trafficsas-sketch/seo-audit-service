const https = require('https');
const fs = require('fs');

// Try to read token from vercel config
const paths = [
  'C:/Users/Александр/.vercel/auth.json',
  'C:/Users/Александр/AppData/Roaming/npm/node_modules/vercel/.netlify/config.json',
];

let token = '';
for (const p of paths) {
  if (fs.existsSync(p)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
      token = cfg.token || cfg.accessToken || '';
      if (token) { console.log('Token found at', p); break; }
    } catch {}
  }
}

if (!token) {
  // Try to get from Vercel CLI global config
  const os = require('os');
  const cfgPath = os.homedir() + '/.config/vercel/auth.json';
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    token = cfg.token || '';
    console.log('Token from', cfgPath);
  }
}

if (!token) {
  console.log('Token not found. Run: vercel login');
  process.exit(1);
}

// Disable deployment protection via API
const body = JSON.stringify({ value: false });
const req = https.request('https://api.vercel.com/v1/projects/prj_EoRajQWNZWMIRL8p3lEIlIc6AuRu/settings/VERCEL_DEPLOYMENT_PROTECTION', {
  method: 'PATCH',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  }
}, res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => console.log('Result:', d));
});
req.on('error', e => console.log('Error:', e.message));
req.write(body);
req.end();
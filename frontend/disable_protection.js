const https = require('https');
const fs = require('fs');
const os = require('os');

// Get token from Vercel CLI config
const configPath = os.homedir() + '\\AppData\\Local\\vercel\\auth.json';
const token = fs.readFileSync(configPath, 'utf8').trim();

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
  res.on('end', () => console.log(d));
});
req.write(body);
req.end();
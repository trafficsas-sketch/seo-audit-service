const https = require('https');
const fs = require('fs');
const os = require('os');

// Try to find Vercel token
const paths = [
  os.homedir() + '/.netlify/config.json',
  os.homedir() + '/.config/vercel/config.json',
  os.homedir() + '/.vercel/auth.json',
  os.homedir() + '/AppData/Roaming/npm/node_modules/vercel/.netlify/config.json',
];

// Also try to read from Vercel CLI cache
const cachePath = os.homedir() + '/Library/Caches/vercel';
const winCache = 'C:/Users/Александр/AppData/Local/vercel';

console.log('Cache paths:', cachePath, winCache);

// Try reading from vercel CLI config
try {
  const cfgPath = os.homedir() + '/.config/vercel/auth.json';
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    console.log('Token found:', cfg.token ? cfg.token.substring(0, 10) + '...' : 'none');
  } else {
    console.log('No config found at', cfgPath);
  }
} catch(e) {
  console.log('Error:', e.message);
}
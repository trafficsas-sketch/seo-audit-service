const fs = require('fs');
const p = 'src/app/api/scan/scanner.ts';
let c = fs.readFileSync(p, 'utf8');

// The issue: cheerio load() doesn't throw, but $() selectors throw "Unexpected type of selector"
// Fix: wrap the ENTIRE function body in try/catch

const oldFn = c.indexOf('function parseHTML(html: string, url: string)');
if (oldFn === -1) { console.log('ERROR'); process.exit(1); }

// Find the end of parseHTML (next function or export)
let endFn = c.indexOf('function calculateScore', oldFn);
if (endFn === -1) { console.log('ERROR: no calculateScore'); process.exit(1); }

const fnBody = c.substring(oldFn, endFn);

// Wrap in try/catch and fallback
const newFn = `function parseHTML(html: string, url: string) {
  try {
${fnBody.replace('function parseHTML(html: string, url: string) {', '').replace(/^  const \$ = load(html);/m, `let $: any;
  try { $ = load(html); } catch {
    // cheerio failed, use fallback
    return parseHTMLFallback(html, url);
  }`)}
  } catch (err: any) {
    console.error('Cheerio parse error:', err?.message || err);
    return parseHTMLFallback(html, url);
  }
}`;

c = c.substring(0, oldFn) + newFn + c.substring(endFn);
fs.writeFileSync(p, c);

// Also make sure fallback exists
const fallbackIdx = c.indexOf('function parseHTMLFallback');
if (fallbackIdx === -1) {
  // Read the original backup if it exists
  console.log('ERROR: parseHTMLFallback not found');
  process.exit(1);
}

console.log('wrapped parseHTML in try/catch');
const fs = require('fs');
const p = 'src/app/api/scan/scanner.ts';
let c = fs.readFileSync(p, 'utf8');

// Add try/catch around cheerio load
c = c.replace(
  'function parseHTML(html: string, url: string) {\n  const $ = load(html);',
  'function parseHTML(html: string, url: string) {\n  try {'
);
c = c.replace(
  'const getText = (s: string) => $(s).text().trim();',
  'const getText = (s: string) => { try { return $(s).text().trim(); } catch { return \'\'; } };'
);
c = c.replace(
  'const getAllText = (s: string) => Array.from($(s)).map((_: any, el: any) => $(el).text().trim()).filter(Boolean);',
  'const getAllText = (s: string) => { try { return Array.from($(s)).map((_: any, el: any) => $(el).text().trim()).filter(Boolean); } catch { return []; } };'
);
c = c.replace(
  'const getAttr = (s: string, a: string) => $(s).attr(a) || "";',
  'const getAttr = (s: string, a: string) => { try { return $(s).attr(a) || \'\'; } catch { return \'\'; } };'
);
c = c.replace(
  'const getMeta = (n: string) => $(`meta[name="${n}"], meta[property="${n}"]`).attr("content") || "";',
  'const getMeta = (n: string) => { try { return $(`meta[name="${n}"], meta[property="${n}"]`).attr("content") || \'\'; } catch { return \'\'; } };'
);

// Wrap the rest in try/catch
const ahrefIdx = c.indexOf('  $("a[href]").each((_: any, a: any) => {');
if (ahrefIdx !== -1) {
  c = c.substring(0, ahrefIdx) + '  try {\n' + c.substring(ahrefIdx);
  // Find the end of getLinks function and close try
  const getLinksEnd = c.indexOf('  });\n  const getImages', ahrefIdx);
  if (getLinksEnd !== -1) {
    c = c.substring(0, getLinksEnd + 2) + '  } catch (e: any) {\n    console.error("cheerio error:", e?.message || e);\n    return parseHTMLFallback(html, url);\n  }\n' + c.substring(getLinksEnd + 2);
  }
}

// Add fallback parser before calculateScore
const calcIdx = c.indexOf('function calculateScore');
if (calcIdx !== -1) {
  const fallback = `
function parseHTMLFallback(html: string, url: string) {
  const get = (tag: string) => {
    const m = html.match(new RegExp('<' + tag + '[^>]*>([\\\\s\\\\S]*?)</' + tag + '>', 'i'));
    return m ? m[1].replace(/<[^>]*>/g, '').trim() : '';
  };
  const getAll = (tag: string) => {
    const re = new RegExp('<' + tag + '[^>]*>([\\\\s\\\\S]*?)</' + tag + '>', 'gi');
    const r: string[] = []; let m;
    while ((m = re.exec(html)) !== null) { const t = m[1].replace(/<[^>]*>/g, '').trim(); if (t) r.push(t); }
    return r;
  };
  const getMeta = (n: string) => {
    const re = new RegExp('<meta[^>]*?(?:name|property)=["\\']' + n + '["\\'][^>]*?content=["\\']([^"\\']*)["\\']', 'i');
    const m = html.match(re);
    return m ? m[1] : '';
  };
  const getAttr = (tag: string, cond: string, attr: string) => {
    let p = '<' + tag;
    const eqMatch = cond.match(/=([\\'"])([^\\'"]+)\\1/);
    if (eqMatch) {
      const val = eqMatch[2];
      const key = cond.replace(/=[\\'"]([^\\'"]+)[\\'"]/, '');
      p += '[^>]*?' + key + '=["\\']' + val + '["\\']';
    }
    p += '[^>]*?' + attr + '=["\\']([^"\\']*)["\\']';
    const m = html.match(new RegExp(p, 'i'));
    return m ? m[2] || '' : '';
  };
  const getAttrWildcard = (tag: string, cond: string, attr: string) => {
    const m = cond.match(/=([\\'"])([^\\'"]+)\\1/);
    if (!m) return '';
    const val = m[2];
    const key = cond.replace(/=[\\'"]([^\\'"]+)[\\'"]/, '');
    const re = new RegExp('<' + tag + '[^>]*?' + key + '=["\\'][^"\\']*' + val + '[^"\\']*["\\'][^>]*?' + attr + '=["\\']([^"\\']*)["\\']', 'i');
    const rm = html.match(re);
    return rm ? rm[2] || '' : '';
  };
  const links: { href: string; text: string; nofollow: boolean }[] = [];
  const lre = new RegExp('<a[^>]*?href=["\\']([^"\\']*)["\\'][^>]*>([\\\\s\\\\S]*?)<\\\\/a>', 'gi');
  let lm;
  while ((lm = lre.exec(html)) !== null) {
    const href = lm[1];
    try { links.push({ href: new URL(href, url).href, text: lm[2].replace(/<[^>]*>/g, '').trim(), nofollow: html.substring(lm.index, Math.min(lm.index + 300, html.length)).includes('nofollow') }); }
    catch { links.push({ href, text: lm[2].replace(/<[^>]*>/g, '').trim(), nofollow: false }); }
  }
  const images: { src: string; alt: string; hasAlt: boolean }[] = [];
  const ire = new RegExp('<img[^>]*?src=["\\']([^"\\']*)["\\'][^>]*?(?:alt=["\\']([^"\\']*)["\\'])?[^>]*?>', 'gi');
  let im;
  while ((im = ire.exec(html)) !== null) images.push({ src: im[1], alt: im[2] || '', hasAlt: !!im[2]?.trim() });
  const scripts: string[] = [];
  const sre = new RegExp('<script[^>]*?src=["\\']([^"\\']*)["\\'][^>]*?>', 'gi');
  let sm;
  while ((sm = sre.exec(html)) !== null) scripts.push(sm[1]);
  return {
    title: get('title'), description: getMeta('description'),
    h1: getAll('h1'), h2: getAll('h2'), h3: getAll('h3'),
    canonical: getAttr('link', 'rel="canonical"', 'href'),
    viewport: getMeta('viewport'),
    charset: getAttr('meta', 'charset', 'charset') || getAttr('meta', 'http-equiv="Content-Type"', 'content'),
    language: getAttr('html', '', 'lang'),
    ogTitle: getMeta('og:title'), ogDescription: getMeta('og:description'), ogImage: getMeta('og:image'),
    twitterCard: getMeta('twitter:card'),
    favicon: getAttrWildcard('link', 'rel*="icon"', 'href'),
    links, images, scripts, hasNoscript: /<noscript/i.test(html),
    robotsMeta: getMeta('robots'),
  };
}
`;
  c = c.substring(0, calcIdx) + fallback + c.substring(calcIdx);
}

// Limit depth in route.ts
const routeP = 'src/app/api/scan/route.ts';
let route = fs.readFileSync(routeP, 'utf8');
route = route.replace('const depth = body.depth || 1;', 'const depth = Math.min(body.depth || 1, 5);');
fs.writeFileSync(routeP, route);

fs.writeFileSync(p, c);
console.log('fixed with try/catch + fallback');
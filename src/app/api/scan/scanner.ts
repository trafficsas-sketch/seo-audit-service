// No external dependencies - pure regex HTML parser

export interface AuditIssue {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning" | "info" | "pass";
  status: "fail" | "warn" | "pass" | "na";
  recommendation?: string;
  details?: string;
  pageUrl?: string; // URL страницы, к которой относится проблема
}

export interface SectionResult {
  section: string;
  issues: AuditIssue[];
  score: number;
  summary: string;
}

export interface PageResult {
  url: string;
  score: number;
  sections: SectionResult[];
}

export interface ScanResult {
  url: string;
  scanned_at: string;
  overall_score: number;
  pages_count: number;
  pages: PageResult[]; // Результаты по каждой странице
  aggregated_sections: SectionResult[]; // Агрегированные результаты (для общего просмотра)
}

export interface ScanRequest {
  url: string;
  depth?: number;
}

export interface ScanResponse {
  scan_id: string;
  url: string;
  status: "completed" | "failed";
  result?: ScanResult;
  error?: string;
}

function parseHTML(html: string, url: string) {
  const get = (tag: string) => {
    const m = html.match(new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>', 'i'));
    return m ? m[1].replace(/<[^>]*>/g, '').trim() : '';
  };
  const getAll = (tag: string) => {
    const re = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>', 'gi');
    const r: string[] = []; let m;
    while ((m = re.exec(html)) !== null) { const t = m[1].replace(/<[^>]*>/g, '').trim(); if (t) r.push(t); }
    return r;
  };
  const getMeta = (n: string) => {
    const re = new RegExp('<meta[^>]*?(?:name|property)=["\\x27]' + n + '["\\x27][^>]*?content=["\\x27]([^"\\x27]*)["\\x27]', 'i');
    const m = html.match(re);
    return m ? m[1] : '';
  };
  const getAttr = (tag: string, cond: string, attr: string) => {
    let p = '<' + tag;
    const eqMatch = cond.match(/=([\\'"])([^\\'"]+)\\1/);
    if (eqMatch) {
      const val = eqMatch[2];
      const key = cond.replace(/=[\\'"]([^\\'"]+)[\\'"]/, '');
      p += '[^>]*?' + key + '=["\\x27]' + val + '["\\x27]';
    }
    p += '[^>]*?' + attr + '=["\\x27]([^"\\x27]*)["\\x27]';
    const m = html.match(new RegExp(p, 'i'));
    return m ? m[2] || '' : '';
  };
  const getAttrWildcard = (tag: string, cond: string, attr: string) => {
    const m = cond.match(/=([\\'"])([^\\'"]+)\\1/);
    if (!m) return '';
    const val = m[2];
    const key = cond.replace(/=[\\'"]([^\\'"]+)[\\'"]/, '');
    const re = new RegExp('<' + tag + '[^>]*?' + key + '=["\\x27][^"\\x27]*' + val + '[^"\\x27]*["\\x27][^>]*?' + attr + '=["\\x27]([^"\\x27]*)["\\x27]', 'i');
    const rm = html.match(re);
    return rm ? rm[2] || '' : '';
  };
  const links: { href: string; text: string; nofollow: boolean }[] = [];
  const lre = new RegExp('<a[^>]*?href=["\\x27]([^"\\x27]*)["\\x27][^>]*>([\\s\\S]*?)<\\/a>', 'gi');
  let lm;
  while ((lm = lre.exec(html)) !== null) {
    const href = lm[1];
    try { links.push({ href: new URL(href, url).href, text: lm[2].replace(/<[^>]*>/g, '').trim(), nofollow: html.substring(lm.index, Math.min(lm.index + 300, html.length)).includes('nofollow') }); }
    catch { links.push({ href, text: lm[2].replace(/<[^>]*>/g, '').trim(), nofollow: false }); }
  }
  const images: { src: string; alt: string; hasAlt: boolean }[] = [];
  const ire = new RegExp('<img[^>]*?src=["\\x27]([^"\\x27]*)["\\x27][^>]*?(?:alt=["\\x27]([^"\\x27]*)["\\x27])?[^>]*?>', 'gi');
  let im;
  while ((im = ire.exec(html)) !== null) images.push({ src: im[1], alt: im[2] || '', hasAlt: !!im[2]?.trim() });
  const scripts: string[] = [];
  const sre = new RegExp('<script[^>]*?src=["\\x27]([^"\\x27]*)["\\x27][^>]*?>', 'gi');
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

function calculateScore(issues: AuditIssue[]): number {
  if (issues.length === 0) return 100;
  let penalty = 0;
  issues.forEach((issue: AuditIssue) => {
    if (issue.status === "fail") {
      if (issue.severity === "critical") penalty += 15;
      else if (issue.severity === "warning") penalty += 5;
    }
  });
  return Math.max(0, Math.min(100, 100 - penalty));
}

function generateSummary(issues: AuditIssue[], name: string): string {
  const critical = issues.filter((i: AuditIssue) => i.severity === "critical" && i.status === "fail").length;
  const warnings = issues.filter((i: AuditIssue) => i.severity === "warning" && i.status === "warn").length;
  const passed = issues.filter((i: AuditIssue) => i.status === "pass").length;
  const parts: string[] = [];
  if (critical > 0) parts.push(`${critical} критических проблем`);
  if (warnings > 0) parts.push(`${warnings} предупреждений`);
  if (passed > 0) parts.push(`${passed} проверок пройдено`);
  if (parts.length === 0) return `${name}: нет данных`;
  return `${name}: ${parts.join(", ")}`;
}


function checkTitle(title: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!title) {
    issues.push({ id: "2.1.1", title: "Отсутствует title", description: "На странице не найден тег <title>.", severity: "critical" as const, status: "fail" as const, recommendation: "Добавьте уникальный title (50-60 символов)" });
    return issues;
  }
  const len = title.length;
  if (len < 30) issues.push({ id: "2.1.3", title: `Title слишком короткий: ${len} символов`, description: "Title короче оптимальной длины.", severity: "warning" as const, status: "warn" as const, recommendation: "Оптимальная длина: 50-60 символов" });
  else if (len > 70) issues.push({ id: "2.1.3", title: `Title слишком длинный: ${len} символов`, description: "Title длиннее оптимальной длины.", severity: "warning" as const, status: "warn" as const, recommendation: "Оптимальная длина: 50-60 символов" });
  else issues.push({ id: "2.1", title: `Title в порядке (${len} символов)`, description: "Title имеет оптимальную длину.", severity: "info" as const, status: "pass" as const });
  return issues;
}
function checkDescription(desc: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!desc) {
    issues.push({ id: "2.2.1", title: "Отсутствует meta description", description: "Не найден meta description.", severity: "warning" as const, status: "fail" as const, recommendation: "Добавьте meta description (150-160 символов)" });
    return issues;
  }
  const len = desc.length;
  if (len < 120) issues.push({ id: "2.2.3", title: `Description слишком короткий: ${len} символов`, description: "Description короче оптимальной длины.", severity: "info" as const, status: "warn" as const, recommendation: "Оптимальная длина: 150-160 символов" });
  else if (len > 170) issues.push({ id: "2.2.3", title: `Description слишком длинный: ${len} символов`, description: "Description длиннее оптимальной длины.", severity: "info" as const, status: "warn" as const, recommendation: "Оптимальная длина: 150-160 символов" });
  else issues.push({ id: "2.2", title: `Description в порядке (${len} символов)`, description: "Description имеет оптимальную длину.", severity: "info" as const, status: "pass" as const });
  return issues;
}
function checkHeadings(h1: string[], h2: string[], h3: string[]): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (h1.length === 0) issues.push({ id: "2.3.1", title: "Отсутствует H1", description: "Не найден главный заголовок H1.", severity: "critical" as const, status: "fail" as const, recommendation: "Добавьте ровно один H1" });
  else if (h1.length > 1) issues.push({ id: "2.3.1", title: `Несколько H1 (${h1.length})`, description: "Больше одного H1 размывает семантику.", severity: "warning" as const, status: "warn" as const, recommendation: "Используйте ровно один H1" });
  else issues.push({ id: "2.3.1", title: "H1 присутствует", description: "На странице ровно один H1.", severity: "info" as const, status: "pass" as const });
  if (h2.length === 0) issues.push({ id: "2.3.4", title: "Отсутствуют H2", description: "Нет подзаголовков H2.", severity: "info" as const, status: "warn" as const, recommendation: "Структурируйте контент H2/H3" });
  else issues.push({ id: "2.3", title: `H1=${h1.length}, H2=${h2.length}, H3=${h3.length}`, description: "Иерархия корректна.", severity: "info" as const, status: "pass" as const });
  return issues;
}
function checkCanonical(canonical: string, url: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!canonical) issues.push({ id: "1.3.1", title: "Отсутствует canonical", description: "Не найден link rel=canonical.", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте link rel=canonical" });
  else if (canonical !== url) issues.push({ id: "1.3.2", title: `Canonical: ${canonical}`, description: "Canonical не совпадает с текущим URL.", severity: "warning" as const, status: "warn" as const, recommendation: "Canonical должен вести на саму страницу" });
  else issues.push({ id: "1.3", title: "Canonical настроен", description: "Canonical указывает на текущую страницу.", severity: "info" as const, status: "pass" as const });
  return issues;
}
function checkOpenGraph(meta: any): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!meta.ogTitle) issues.push({ id: "2.5.1", title: "Отсутствует og:title", description: "Не найден og:title.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте meta property=\\\"og:title\\\"" });
  if (!meta.ogDescription) issues.push({ id: "2.5.2", title: "Отсутствует og:description", description: "Не найден og:description.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте meta property=\\\"og:description\\\"" });
  if (!meta.ogImage) issues.push({ id: "2.5.3", title: "Отсутствует og:image", description: "Не найден og:image (мин 1200x630px).", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте meta property=\\\"og:image\\\"" });
  if (!issues.length) issues.push({ id: "2.5", title: "Open Graph теги есть", description: "Основные OG теги настроены.", severity: "info" as const, status: "pass" as const });
  return issues;
}
function checkImages(images: { src: string; alt: string; hasAlt: boolean }[]): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!images.length) { issues.push({ id: "2.6.1", title: "Нет изображений", description: "Изображений не найдено.", severity: "info" as const, status: "na" as const }); return issues; }
  const missing = images.filter((img: any) => !img.hasAlt).length;
  if (missing > 0) issues.push({ id: "2.6.1", title: `${missing}/${images.length} без alt`, description: "У изображений отсутствуют alt-тексты.", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте alt-тексты" });
  else issues.push({ id: "2.6", title: `Все ${images.length} с alt`, description: "Все изображения имеют alt.", severity: "info" as const, status: "pass" as const });
  return issues;
}
function checkViewport(viewport: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!viewport) issues.push({ id: "1.5.2", title: "Отсутствует viewport", description: "Страница не мобильная.", severity: "critical" as const, status: "fail" as const, recommendation: "Добавьте meta viewport" });
  else issues.push({ id: "1.5.2", title: "Viewport настроен", description: "Есть meta viewport.", severity: "info" as const, status: "pass" as const });
  return issues;
}
function checkJSRendering(scripts: string[], hasNoscript: boolean): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!hasNoscript) issues.push({ id: "1.6.1", title: "Нет noscript", description: "Нет fallback для браузеров без JS.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте <noscript>" });
  if (!scripts.length) issues.push({ id: "1.6.3", title: "Нет JS файлов", description: "JS-скрипты не найдены.", severity: "info" as const, status: "warn" as const, recommendation: "Проверьте подключение JS" });
  if (!issues.length) issues.push({ id: "1.6", title: "JS-рендеринг ОК", description: "Проверка завершена.", severity: "info" as const, status: "pass" as const });
  return issues;
}

export async function scanURL(url: string, maxDepth: number = 1): Promise<ScanResponse> {
  const scanId = `scan_${Date.now()}`;
  const visited = new Set<string>();
  const pageResults: PageResult[] = [];
  const queue: string[] = [url];
  const normalizeUrl = (u: string) => { try { const p = new URL(u); p.hash = ''; return p.href.replace(/\/$/, ''); } catch { return u; } };
  const sameHost = (u1: string, u2: string) => { try { return new URL(u1).hostname === new URL(u2).hostname; } catch { return false; } };
  try {
    while (queue.length > 0 && visited.size < Math.max(maxDepth, 1)) {
      const currentUrl = queue.shift()!;
      const normalized = normalizeUrl(currentUrl);
      if (visited.has(normalized)) continue;
      visited.add(normalized);
      try {
        const response = await fetch(currentUrl, {
          headers: { "User-Agent": "SEO-Audit-Scanner/1.0" },
          signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) continue;
        const html = await response.text();
        const meta = parseHTML(html, currentUrl);
        const technicalIssues: AuditIssue[] = [];
        technicalIssues.push(...checkViewport(meta.viewport));
        technicalIssues.push(...checkCanonical(meta.canonical, currentUrl));
        technicalIssues.push(...checkJSRendering(meta.scripts, meta.hasNoscript));
        const onpageIssues: AuditIssue[] = [];
        onpageIssues.push(...checkTitle(meta.title));
        onpageIssues.push(...checkDescription(meta.description));
        onpageIssues.push(...checkHeadings(meta.h1, meta.h2, meta.h3));
        onpageIssues.push(...checkOpenGraph(meta));
        onpageIssues.push(...checkImages(meta.images));
        const contentIssues: AuditIssue[] = [];
        if (meta.title && meta.description) contentIssues.push({ id: "3.1", title: "Контент присутствует", description: "Есть title и description.", severity: "info" as const, status: "pass" as const });
        else contentIssues.push({ id: "3.1", title: "Нет базового контента", description: "Нет title или description.", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте title и meta description" });
        const architectureIssues: AuditIssue[] = [];
        const internalLinks = meta.links.filter((l: any) => sameHost(l.href, currentUrl) && !visited.has(normalizeUrl(l.href)));
        const externalLinks = meta.links.filter((l: any) => !sameHost(l.href, currentUrl));
        if (!internalLinks.length) architectureIssues.push({ id: "4.1.1", title: "Нет внутренних ссылок", description: "Не найдено внутренних ссылок.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте внутренние ссылки" });
        else architectureIssues.push({ id: "4.1", title: `Внутренние ссылки: ${internalLinks.length}`, description: "Перелинковка присутствует.", severity: "info" as const, status: "pass" as const });
        if (externalLinks.length) architectureIssues.push({ id: "4.2", title: `Внешние ссылки: ${externalLinks.length}`, description: "Найдены внешние ссылки.", severity: "info" as const, status: "pass" as const });
        if (visited.size < maxDepth) internalLinks.slice(0, maxDepth).forEach((link: any) => { const lu = normalizeUrl(link.href); if (!visited.has(lu)) queue.push(link.href); });
        
        // Add pageUrl to all issues
        const sections: SectionResult[] = [
          { section: "technical", issues: technicalIssues.map(i => ({ ...i, pageUrl: currentUrl })), score: calculateScore(technicalIssues), summary: generateSummary(technicalIssues, "Технический фундамент") },
          { section: "onpage", issues: onpageIssues.map(i => ({ ...i, pageUrl: currentUrl })), score: calculateScore(onpageIssues), summary: generateSummary(onpageIssues, "On-Page оптимизация") },
          { section: "content", issues: contentIssues.map(i => ({ ...i, pageUrl: currentUrl })), score: calculateScore(contentIssues), summary: generateSummary(contentIssues, "Контент и E-E-A-T") },
          { section: "architecture", issues: architectureIssues.map(i => ({ ...i, pageUrl: currentUrl })), score: calculateScore(architectureIssues), summary: generateSummary(architectureIssues, "Архитектура и перелинковка") },
        ];
        const overallScore = sections.reduce((sum, s) => sum + s.score, 0) / sections.length;
        pageResults.push({ url: currentUrl, score: overallScore, sections });
      } catch (err) { console.error(`Error scanning ${currentUrl}:`, err); }
    }
    if (!pageResults.length) return { scan_id: scanId, url, status: "failed" as const, error: "Failed to scan any pages" };
    
    // Aggregate issues across all pages (deduplicated)
    const allIssues: AuditIssue[] = pageResults.flatMap(p => p.sections.flatMap(s => s.issues));
    const avgScore = Math.round((pageResults.reduce((s, r) => s + r.score, 0) / pageResults.length) * 10) / 10;
    const issueMap = new Map<string, AuditIssue>();
    const severityOrder: Record<string, number> = { pass: 3, warn: 2, info: 1, na: 0, fail: 0 };
    for (const issue of allIssues) {
      const existing = issueMap.get(issue.id);
      if (!existing || severityOrder[existing.status] < severityOrder[issue.status]) {
        issueMap.set(issue.id, issue);
      }
    }
    const uniqueIssues = Array.from(issueMap.values());
    const sectionMap: Record<string, { prefix: string; name: string }> = { technical: { prefix: "1", name: "Технический фундамент" }, onpage: { prefix: "2", name: "On-Page оптимизация" }, content: { prefix: "3", name: "Контент и E-E-A-T" }, architecture: { prefix: "4", name: "Архитектура и перелинковка" } };
    const aggregatedSections: SectionResult[] = Object.entries(sectionMap).map(([key, val]) => {
      const si = uniqueIssues.filter((i) => i.id.startsWith(val.prefix));
      return { section: key, issues: si, score: calculateScore(si), summary: generateSummary(si, val.name) };
    });
    
    return { scan_id: scanId, url, status: "completed" as const, result: { url, scanned_at: new Date().toISOString(), overall_score: avgScore, pages_count: pageResults.length, pages: pageResults, aggregated_sections: aggregatedSections } };
  } catch (error: any) {
    return { scan_id: scanId, url, status: "failed" as const, error: error.message || "Unknown error" };
  }
}

import { JSDOM } from "jsdom";

export interface AuditIssue {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning" | "info" | "pass";
  status: "fail" | "warn" | "pass" | "na";
  recommendation?: string;
  details?: string;
}

export interface SectionResult {
  section: string;
  issues: AuditIssue[];
  score: number;
  summary: string;
}

export interface ScanResult {
  url: string;
  scanned_at: string;
  overall_score: number;
  sections: SectionResult[];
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
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  const q = (s: string) => doc.querySelector(s);
  const qa = (s: string) => Array.from(doc.querySelectorAll(s)) as HTMLElement[];
  const getText = (s: string) => { const el = q(s); return el ? el.textContent.trim() : ""; };
  const getAllText = (s: string) => qa(s).map((el: HTMLElement) => el.textContent.trim()).filter(Boolean);
  const getAttr = (s: string, a: string) => { const el = q(s); return el ? (el.getAttribute(a) || "") : ""; };
  const getMeta = (nameOrProp: string) => {
    const sel = `meta[name="${nameOrProp}"]`;
    const sel2 = `meta[property="${nameOrProp}"]`;
    const el = q(sel) || q(sel2);
    return el ? (el.getAttribute("content") || "") : "";
  };
  const getLinks = () => {
    const links: { href: string; text: string; nofollow: boolean }[] = [];
    qa("a[href]").forEach((a: HTMLElement) => {
      const href = a.getAttribute("href");
      if (href) {
        links.push({
          href: new URL(href, url).href,
          text: a.textContent.trim(),
          nofollow: !!(a.getAttribute("rel") || "").includes("nofollow"),
        });
      }
    });
    return links;
  };
  const getImages = () => {
    const imgs: { src: string; alt: string; hasAlt: boolean }[] = [];
    qa("img").forEach(img => {
      const src = img.getAttribute("src") || "";
      const alt = img.getAttribute("alt") || "";
      imgs.push({ src, alt, hasAlt: !!alt.trim() });
    });
    return imgs;
  };
  const scripts = qa("script[src]").map((s: HTMLElement) => s.getAttribute("src") || "");
  const hasNoscript = qa("noscript").length > 0;
  return {
    title: getText("title"),
    description: getMeta("description"),
    h1: getAllText("h1"),
    h2: getAllText("h2"),
    h3: getAllText("h3"),
    canonical: getAttr('link[rel="canonical"]', "href"),
    viewport: getMeta("viewport"),
    charset: getAttr("meta[charset]", "charset") || getAttr('meta[http-equiv="Content-Type"]', "content"),
    language: getAttr("html", "lang"),
    ogTitle: getMeta("og:title"),
    ogDescription: getMeta("og:description"),
    ogImage: getMeta("og:image"),
    twitterCard: getMeta("twitter:card"),
    favicon: getAttr('link[rel*="icon"]', "href"),
    links: getLinks(),
    images: getImages(),
    scripts,
    hasNoscript,
    robotsMeta: getMeta("robots"),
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

function generateSummary(issues: AuditIssue[], sectionName: string): string {
  const critical = issues.filter((i: AuditIssue) => i.severity === "critical" && i.status === "fail").length;
  const warnings = issues.filter((i: AuditIssue) => i.severity === "warning" && i.status === "warn").length;
  const passed = issues.filter((i: AuditIssue) => i.status === "pass").length;
  const parts: string[] = [];
  if (critical > 0) parts.push(`${critical} критических проблем`);
  if (warnings > 0) parts.push(`${warnings} предупреждений`);
  if (passed > 0) parts.push(`${passed} проверок пройдено`);
  if (parts.length === 0) return `${sectionName}: нет данных`;
  return `${sectionName}: ${parts.join(", ")}`;
}

function checkTitle(title: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!title) {
    issues.push({ id: "2.1.1", title: "Отсутствует title", description: "На странице не найден тег <title>.", severity: "critical" as const, status: "fail" as const, recommendation: "Добавьте уникальный title на страницу (50-60 символов)" });
    return issues;
  }
  const len = title.length;
  if (len < 30) {
    issues.push({ id: "2.1.3", title: `Title слишком короткий: ${len} символов`, description: "Title короче оптимальной длины.", severity: "warning" as const, status: "warn" as const, recommendation: "Оптимальная длина: 50-60 символов" });
  } else if (len > 70) {
    issues.push({ id: "2.1.3", title: `Title слишком длинный: ${len} символов`, description: "Title длиннее оптимальной длины.", severity: "warning" as const, status: "warn" as const, recommendation: "Оптимальная длина: 50-60 символов" });
  }
  if (issues.length === 0) {
    issues.push({ id: "2.1", title: `Title в порядке (${len} символов)`, description: "Title имеет оптимальную длину.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

function checkDescription(desc: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!desc) {
    issues.push({ id: "2.2.1", title: "Отсутствует meta description", description: "На странице не найден meta description.", severity: "warning" as const, status: "fail" as const, recommendation: "Добавьте meta description (150-160 символов)" });
    return issues;
  }
  const len = desc.length;
  if (len < 120) {
    issues.push({ id: "2.2.3", title: `Description слишком короткий: ${len} символов`, description: "Description короче оптимальной длины.", severity: "info" as const, status: "warn" as const, recommendation: "Оптимальная длина: 150-160 символов" });
  } else if (len > 170) {
    issues.push({ id: "2.2.3", title: `Description слишком длинный: ${len} символов`, description: "Description длиннее оптимальной длины.", severity: "info" as const, status: "warn" as const, recommendation: "Оптимальная длина: 150-160 символов" });
  }
  if (issues.length === 0) {
    issues.push({ id: "2.2", title: `Description в порядке (${len} символов)`, description: "Description имеет оптимальную длину.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

function checkHeadings(h1: string[], h2: string[], h3: string[]): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (h1.length === 0) {
    issues.push({ id: "2.3.1", title: "Отсутствует H1", description: "На странице не найден главный заголовок H1.", severity: "critical" as const, status: "fail" as const, recommendation: "Добавьте ровно один H1 на страницу" });
  } else if (h1.length > 1) {
    issues.push({ id: "2.3.1", title: `Несколько H1 заголовков (${h1.length})`, description: "На странице больше одного H1, что размывает семантику.", severity: "warning" as const, status: "warn" as const, recommendation: "Используйте ровно один H1 на страницу" });
  } else {
    issues.push({ id: "2.3.1", title: "H1 заголовок присутствует", description: "На странице ровно один H1.", severity: "info" as const, status: "pass" as const });
  }
  if (h2.length === 0) {
    issues.push({ id: "2.3.4", title: "Отсутствуют H2 заголовки", description: "Нет подзаголовков H2 для структурирования контента.", severity: "info" as const, status: "warn" as const, recommendation: "Структурируйте контент с помощью H2/H3" });
  }
  if (issues.length === 0) {
    issues.push({ id: "2.3", title: `Иерархия заголовков: H1=${h1.length}, H2=${h2.length}, H3=${h3.length}`, description: "Иерархия заголовков корректна.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

function checkCanonical(canonical: string, url: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!canonical) {
    issues.push({ id: "1.3.1", title: "Отсутствует canonical URL", description: "На странице не найден тег link rel=\"canonical\".", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте link rel=canonical на страницу" });
  } else if (canonical !== url) {
    issues.push({ id: "1.3.2", title: `Canonical ведёт на другой URL: ${canonical}`, description: "Канонический URL не совпадает с текущим адресом страницы.", severity: "warning" as const, status: "warn" as const, recommendation: "Canonical должен вести на саму страницу" });
  }
  if (issues.length === 0) {
    issues.push({ id: "1.3", title: "Canonical URL настроен корректно", description: "Тег canonical присутствует и указывает на текущую страницу.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

function checkOpenGraph(meta: any): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!meta.ogTitle) {
    issues.push({ id: "2.5.1", title: "Отсутствует og:title", description: "Не найден Open Graph тег og:title.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте meta property=\"og:title\"" });
  }
  if (!meta.ogDescription) {
    issues.push({ id: "2.5.2", title: "Отсутствует og:description", description: "Не найден Open Graph тег og:description.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте meta property=\"og:description\"" });
  }
  if (!meta.ogImage) {
    issues.push({ id: "2.5.3", title: "Отсутствует og:image", description: "Не найден Open Graph тег og:image (минимум 1200x630px).", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте meta property=\"og:image\" (минимум 1200x630px)" });
  }
  if (issues.length === 0) {
    issues.push({ id: "2.5", title: "Open Graph теги присутствуют", description: "Все основные Open Graph теги настроены.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

function checkImages(images: { src: string; alt: string; hasAlt: boolean }[]): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (images.length === 0) {
    issues.push({ id: "2.6.1", title: "Нет изображений на странице", description: "На странице не найдено изображений.", severity: "info" as const, status: "na" as const });
    return issues;
  }
  const missingAlt = images.filter((img: { src: string; alt: string; hasAlt: boolean }) => !img.hasAlt).length;
  if (missingAlt > 0) {
    issues.push({ id: "2.6.1", title: `${missingAlt}/${images.length} изображений без alt`, description: "У изображений отсутствуют alt-тексты.", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте описательные alt-тексты для всех изображений" });
  } else {
    issues.push({ id: "2.6", title: `Все ${images.length} изображений имеют alt-тексты`, description: "Все изображения имеют описательные alt-тексты.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

function checkViewport(viewport: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!viewport) {
    issues.push({ id: "1.5.2", title: "Отсутствует meta viewport", description: "Страница не адаптирована для мобильных устройств.", severity: "critical" as const, status: "fail" as const, recommendation: "Добавьте meta viewport для мобильных устройств" });
  } else {
    issues.push({ id: "1.5.2", title: "Viewport настроен", description: "Страница имеет meta viewport для мобильных устройств.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

function checkJSRendering(scripts: string[], hasNoscript: boolean): AuditIssue[] {
  const issues: AuditIssue[] = [];
  if (!hasNoscript) {
    issues.push({ id: "1.6.1", title: "Отсутствует noscript fallback", description: "Нет альтернативного контента для браузеров без JS.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте <noscript> для контента без JS" });
  }
  if (scripts.length === 0) {
    issues.push({ id: "1.6.3", title: "Нет внешних JS файлов", description: "На странице не найдено подключённых JS-скриптов.", severity: "info" as const, status: "warn" as const, recommendation: "Проверьте, весь ли необходимый JS подключён" });
  }
  if (issues.length === 0) {
    issues.push({ id: "1.6", title: "JS-рендеринг проверен", description: "Проверка рендеринга завершена успешно.", severity: "info" as const, status: "pass" as const });
  }
  return issues;
}

export async function scanURL(url: string, maxDepth: number = 1): Promise<ScanResponse> {
  const scanId = `scan_${Date.now()}`;
  const visited = new Set<string>();
  const allResults: Array<{ url: string; issues: AuditIssue[]; score: number }> = [];
  const queue: string[] = [url];

  const normalizeUrl = (u: string) => {
    try {
      const parsed = new URL(u);
      parsed.hash = '';
      return parsed.href.replace(/\/$/, '');
    } catch {
      return u;
    }
  };

  const sameHost = (u1: string, u2: string) => {
    try {
      return new URL(u1).hostname === new URL(u2).hostname;
    } catch {
      return false;
    }
  };

  try {
    while (queue.length > 0 && visited.size < Math.max(maxDepth, 1)) {
      const currentUrl = queue.shift()!;
      const normalized = normalizeUrl(currentUrl);

      if (visited.has(normalized)) continue;
      visited.add(normalized);

      try {
        const response = await fetch(currentUrl, {
          headers: { "User-Agent": "SEO-Audit-Scanner/1.0" },
          signal: AbortSignal.timeout(8000),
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
        if (meta.title && meta.description) {
          contentIssues.push({ id: "3.1", title: "Контент присутствует", description: "На странице есть title и description.", severity: "info" as const, status: "pass" as const });
        } else {
          contentIssues.push({ id: "3.1", title: "Отсутствует базовый контент", description: "На странице нет title или description.", severity: "warning" as const, status: "warn" as const, recommendation: "Добавьте title и meta description" });
        }

        const architectureIssues: AuditIssue[] = [];
        const internalLinks = meta.links.filter((l: { href: string }) => sameHost(l.href, currentUrl) && !visited.has(normalizeUrl(l.href)));
        const externalLinks = meta.links.filter((l: { href: string }) => !sameHost(l.href, currentUrl));

        if (internalLinks.length === 0) {
          architectureIssues.push({ id: "4.1.1", title: "Нет внутренних ссылок", description: "На странице не найдено внутренних ссылок.", severity: "info" as const, status: "warn" as const, recommendation: "Добавьте внутренние ссылки для улучшения навигации" });
        } else {
          architectureIssues.push({ id: "4.1", title: `Внутренние ссылки: ${internalLinks.length}`, description: "Внутренние перелинковка присутствует.", severity: "info" as const, status: "pass" as const });
        }

        if (externalLinks.length > 0) {
          architectureIssues.push({ id: "4.2", title: `Внешние ссылки: ${externalLinks.length}`, description: "Найдены внешние ссылки.", severity: "info" as const, status: "pass" as const });
        }

        if (visited.size < maxDepth) {
          internalLinks.slice(0, maxDepth).forEach((link: { href: string }) => {
            const linkUrl = normalizeUrl(link.href);
            if (!visited.has(linkUrl)) {
              queue.push(link.href);
            }
          });
        }

        const sections: SectionResult[] = [
          { section: "technical", issues: technicalIssues, score: calculateScore(technicalIssues), summary: generateSummary(technicalIssues, "Технический фундамент") },
          { section: "onpage", issues: onpageIssues, score: calculateScore(onpageIssues), summary: generateSummary(onpageIssues, "On-Page оптимизация") },
          { section: "content", issues: contentIssues, score: calculateScore(contentIssues), summary: generateSummary(contentIssues, "Контент и E-E-A-T") },
          { section: "architecture", issues: architectureIssues, score: calculateScore(architectureIssues), summary: generateSummary(architectureIssues, "Архитектура и перелинковка") },
        ];

        const overallScore = sections.reduce((sum, s) => sum + s.score, 0) / sections.length;
        allResults.push({ url: currentUrl, issues: sections.flatMap(s => s.issues), score: overallScore });
      } catch (err) {
        console.error(`Error scanning ${currentUrl}:`, err);
      }
    }

    if (allResults.length === 0) {
      console.error("No pages were successfully scanned");
      return { scan_id: scanId, url, status: "failed" as const, error: "Failed to scan any pages" };
    }

    const allIssues: AuditIssue[] = [];
    let totalScore = 0;
    allResults.forEach(r => {
      allIssues.push(...r.issues);
      totalScore += r.score;
    });

    const avgScore = Math.round((totalScore / allResults.length) * 10) / 10;

    const sectionMap: Record<string, { prefix: string; name: string }> = {
      technical: { prefix: "1", name: "Технический фундамент" },
      onpage: { prefix: "2", name: "On-Page оптимизация" },
      content: { prefix: "3", name: "Контент и E-E-A-T" },
      architecture: { prefix: "4", name: "Архитектура и перелинковка" },
    };

    const aggregatedSections: SectionResult[] = Object.entries(sectionMap).map(([key, val]) => {
      const sectionIssues = allIssues.filter(i => i.id.startsWith(val.prefix));
      return {
        section: key,
        issues: sectionIssues,
        score: calculateScore(sectionIssues),
        summary: generateSummary(sectionIssues, val.name),
      };
    });

    return {
      scan_id: scanId,
      url,
      status: "completed" as const,
      result: {
        url,
        scanned_at: new Date().toISOString(),
        overall_score: avgScore,
        sections: aggregatedSections,
      },
    };
  } catch (error: any) {
    return { scan_id: scanId, url, status: "failed" as const, error: `Serverless error: ${error.message || "Unknown error"}` };
  }
}



import asyncio
from datetime import datetime, timezone
import urllib.parse
from urllib.parse import urljoin




from httpx import Response

from scanner.http_client import HTTPClient
from scanner.checks import TechnicalChecker, OnPageChecker, ContentChecker, ArchitectureChecker
from scanner.knowledge_base import KnowledgeBase
from models import (
    ScanRequest,
    ScanResponse,
    ScanResult,
    SectionResult,
    AuditSection,
    AuditIssue,
    Severity,
    PassStatus,
    CoreWebVitals,
    MobileInfo,
    PageLinks,
    SchemaMarkup,
    InternalLink,
)


class SEOScanner:
    """Main SEO scanner orchestrating all checks."""

    def __init__(self) -> None:
        self.technical = TechnicalChecker()
        self.onpage = OnPageChecker()
        self.content = ContentChecker()
        self.architecture = ArchitectureChecker()
        # Load knowledge base from pdfs directory
        self.knowledge = KnowledgeBase()

    async def scan(self, request: ScanRequest) -> ScanResponse:
        url = str(request.url).rstrip("/")
        depth = request.depth

        try:
            async with HTTPClient() as client:  
                result = ScanResult(url=url, scanned_at=datetime.now(timezone.utc).isoformat())

                # 1. Fetch main page
                resp = await client.fetch(url)
                html = resp.text

                # 2. Extract page data
                meta = self.technical.check_page_meta(html, url)
                headers = self.technical.check_headers(resp)
                schema_data = self.onpage.check_schema(html)

                result.page_meta = meta
                result.headers = headers
                result.schema_markup = schema_data

                # 3. Fetch robots.txt
                robots_url = urljoin(url, "/robots.txt")
                try:
                    robots_resp = await client.fetch(robots_url)
                    robots = self.technical.check_robots(robots_resp.text)
                    result.robots = robots
                except Exception:
                    robots = None

                # 4. Fetch sitemap.xml
                sitemap_url = urljoin(url, "/sitemap.xml")
                try:
                    sitemap_resp = await client.fetch(sitemap_url)
                    sitemap = self.technical.check_sitemap(sitemap_resp.text)
                    result.sitemap = sitemap
                except Exception:
                    sitemap = None

                # 5. Extract links
                                # 5. Extract links
                all_links = HTTPClient.extract_all_links(html, url)
                internal = [l for l in all_links if HTTPClient.is_internal_link(url, l)]
                external = [l for l in all_links if not HTTPClient.is_internal_link(url, l)]

                # Создаем правильные объекты InternalLink
                internal_links = [
                    InternalLink(
                        href=urljoin(str(url), str(href)),
                        text="",
                        is_internal=True,
                        has_nofollow=False
                    ) 
                    for href in internal
                ]

                result.links = PageLinks(
                    internal_links=internal_links,
                    external_links=[],
                    total_internal=len(internal),
                    total_external=len(external),
                )

                # 6. Run all checks
                sections: list = [] # type: ignore

                # Technical section
                tech_issues = []
                if robots:
                    tech_issues.extend(self.technical.evaluate_robots(robots))
                if sitemap:
                    tech_issues.extend(self.technical.evaluate_sitemap(sitemap))
                tech_issues.extend(self.technical.evaluate_headers(headers, meta))
                tech_issues.extend(self.technical.evaluate_canonical(meta))
                tech_issues.extend(self.technical.evaluate_h1(meta))
                tech_issues.extend(self.technical.evaluate_js_rendering(meta, html))
                sections.append(SectionResult(
                    section=AuditSection.TECHNICAL,
                    issues=tech_issues,
                    score=self._calculate_score(tech_issues),
                    summary=self._generate_summary(tech_issues, "Технический фундамент"),
                ))

                # On-page section
                onpage_issues = []
                onpage_issues.extend(self.onpage.check_title(meta.title))
                onpage_issues.extend(self.onpage.check_description(meta.description))
                onpage_issues.extend(self.onpage.check_headings(meta.h1, meta.h2, meta.h3))
                onpage_issues.extend(self.onpage.check_open_graph(meta))
                onpage_issues.extend(self.onpage.check_images(meta, html))
                sections.append(SectionResult(
                    section=AuditSection.ONPAGE,
                    issues=onpage_issues,
                    score=self._calculate_score(onpage_issues),
                    summary=self._generate_summary(onpage_issues, "On-Page оптимизация"),
                ))

                # Content section
                content_issues = []
                content_issues.extend(self.content.check_content_effort(html))
                content_issues.extend(self.content.check_duplicate_content(html))
                content_issues.extend(self.content.check_eeat(meta, html))
                sections.append(SectionResult(
                    section=AuditSection.CONTENT,
                    issues=content_issues,
                    score=self._calculate_score(content_issues),
                    summary=self._generate_summary(content_issues, "Контент и E-E-A-T"),
                ))

                # Architecture section
                arch_issues = []
                arch_issues.extend(self.architecture.check_internal_links(result.links, url))
                arch_issues.extend(self.architecture.check_breadcrumbs(meta, html))
                arch_issues.extend(self.architecture.check_url_structure(url))
                arch_issues.extend(self.architecture.check_orphan_pages(result.links, url))
                sections.append(SectionResult(
                    section=AuditSection.ARCHITECTURE,
                    issues=arch_issues,
                    score=self._calculate_score(arch_issues),
                    summary=self._generate_summary(arch_issues, "Архитектура и перелинковка"),
                ))

                result.sections = sections
                result.overall_score = self._calculate_overall_score(sections)

                return ScanResponse(
                    scan_id=f"scan_{int(datetime.now(timezone.utc).timestamp())}",
                    url=url,
                    status="completed",
                    result=result,
                )

        except Exception as e:
            return ScanResponse(
                scan_id=f"scan_{int(datetime.now(timezone.utc).timestamp())}",
                url=url,
                status="failed",
                error=str(e),
            )

    def _calculate_score(self, issues: list[AuditIssue]) -> float:
        if not issues:
            return 100.0
        total = len(issues)
        critical = sum(1 for i in issues if i.severity == Severity.CRITICAL and i.status == PassStatus.FAIL)
        warnings = sum(1 for i in issues if i.severity == Severity.WARNING and i.status == PassStatus.WARN)
        passed = sum(1 for i in issues if i.status == PassStatus.PASS)
        penalty = critical * 15 + warnings * 5
        score = max(0, 100 - penalty + (passed * 2))
        return round(min(100, score), 1)

    def _calculate_overall_score(self, sections: list[SectionResult]) -> float:
        if not sections:
            return 0.0
        weights = {
            AuditSection.TECHNICAL: 0.30,
            AuditSection.ONPAGE: 0.25,
            AuditSection.CONTENT: 0.25,
            AuditSection.ARCHITECTURE: 0.20,
        }
        total = 0.0
        weight_total = 0.0
        for section in sections:
            w = weights.get(section.section, 0.10)
            total += section.score * w
            weight_total += w
        return round(total / weight_total, 1) if weight_total > 0 else 0.0

    def _generate_summary(self, issues: list[AuditIssue], section_name: str) -> str:
        critical = sum(1 for i in issues if i.severity == Severity.CRITICAL and i.status == PassStatus.FAIL)
        warnings = sum(1 for i in issues if i.severity == Severity.WARNING and i.status == PassStatus.WARN)
        passed = sum(1 for i in issues if i.status == PassStatus.PASS)
        parts = []
        if critical > 0:
            parts.append(f"{critical} критических проблем")
        if warnings > 0:
            parts.append(f"{warnings} предупреждений")
        if passed > 0:
            parts.append(f"{passed} проверок пройдено")
        if not parts:
            return f"{section_name}: нет данных"
        return f"{section_name}: {', '.join(parts)}"

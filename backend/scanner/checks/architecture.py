from __future__ import annotations

from urllib.parse import urlparse
from bs4 import BeautifulSoup

from models import (
    AuditIssue,
    AuditSection,
    PassStatus,
    Severity,
    PageMeta,
    PageLinks,
    SchemaMarkup,
    SectionResult,
)


class ArchitectureChecker:
    """Site architecture checker: internal links, breadcrumbs, URL structure."""

    def check_internal_links(self, links: PageLinks, base_url: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        if links.total_internal == 0:
            issues.append(AuditIssue(
                id="4.4.1", title="Нет внутренних ссылок",
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation="Добавьте внутреннюю перелинковку для навигации и передачи веса",
            ))
        elif links.total_internal < 10:
            issues.append(AuditIssue(
                id="4.4.1", title=f"Мало внутренних ссылок: {links.total_internal}",
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Увеличьте внутреннюю перелинковку (минимум 10-15 ссылок)",
            ))
        if links.broken_links:
            issues.append(AuditIssue(
                id="4.4.5", title=f"Обнаружены битые ссылки: {len(links.broken_links)}",
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation="Исправьте или удалите битые ссылки",
                details=", ".join(links.broken_links[:5]),
            ))
        nofollow_links = [l for l in links.internal_links if l.has_nofollow]
        if len(nofollow_links) > links.total_internal * 0.5 and links.total_internal > 0:
            issues.append(AuditIssue(
                id="4.4.2", title=f"Слишком много nofollow ссылок: {len(nofollow_links)}/{links.total_internal}",
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation="Используйте nofollow только для нерелевантных ссылок",
            ))
        if not issues:
            issues.append(AuditIssue(
                id="4.4", title=f"Внутренние ссылки: {links.total_internal} внутренних, {links.total_external} внешних",
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_breadcrumbs(self, meta: PageMeta, html: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        soup = BeautifulSoup(html, "lxml")
        breadcrumb_schema = soup.find("script", type="application/ld+json")
        has_breadcrumb_structured = False
        if breadcrumb_schema:
            try:
                import json
                data = json.loads(breadcrumb_schema.string or "{}")
                if isinstance(data, dict):
                    if data.get("@type") == "BreadcrumbList":
                        has_breadcrumb_structured = True
                elif isinstance(data, list):
                    for item in data:
                        if isinstance(item, dict) and item.get("@type") == "BreadcrumbList":
                            has_breadcrumb_structured = True
            except (json.JSONDecodeError, AttributeError):
                pass
        breadcrumb_nav = soup.find("nav", attrs={"aria-label": "breadcrumb"})
        breadcrumb_ol = soup.find("ol", class_=lambda c: c and "breadcrumb" in c.lower())
        if not has_breadcrumb_structured and not breadcrumb_nav and not breadcrumb_ol:
            issues.append(AuditIssue(
                id="2.5.3", title="Отсутствует BreadcrumbList разметка",
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Добавьте BreadcrumbList JSON-LD разметку",
            ))
        if not issues:
            issues.append(AuditIssue(
                id="2.5.3", title="BreadcrumbList разметка присутствует",
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_url_structure(self, url: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        parsed = urlparse(url)
        path = parsed.path
        depth = len([p for p in path.split("/") if p])
        if depth > 5:
            issues.append(AuditIssue(
                id="5.1.1", title=f"URL слишком глубокий: {depth} уровней",
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation="Оптимальная глубина URL: 3-4 уровня",
            ))
        if parsed.query:
            issues.append(AuditIssue(
                id="5.1.2", title="URL содержит параметры",
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Используйте канонические URL без параметров",
            ))
        if "." in parsed.path.split("/")[-1]:
            issues.append(AuditIssue(
                id="5.1.3", title="URL содержит расширение файла",
                severity=Severity.INFO, status=PassStatus.NA,
                recommendation="Используйте чистые URL без расширений (.html, .php)",
            ))
        if not issues:
            issues.append(AuditIssue(
                id="5.1", title=f"URL структура в норме (глубина: {depth})",
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_orphan_pages(self, links: PageLinks, base_url: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        if links.total_internal == 0:
            issues.append(AuditIssue(
                id="4.3.9", title="Страница без внутренних ссылок (orphan page)",
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation="Добавьте ссылки на эту страницу из других страниц сайта",
            ))
        if not issues:
            issues.append(AuditIssue(
                id="4.3.9", title="Нет orphan pages",
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

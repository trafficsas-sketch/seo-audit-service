from __future__ import annotations

from bs4 import BeautifulSoup

from models import (
    AuditIssue,
    AuditSection,
    PassStatus,
    Severity,
    PageMeta,
    SchemaMarkup,
    SectionResult,
)


class OnPageChecker:
    """On-page SEO checker: title, description, headings, schema, OG, images."""

    def check_title(self, title: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        if not title:
            issues.append(AuditIssue(
                id='2.1.1', title='Отсутствует title',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation='Добавьте на страницу',
            ))
            return issues
        length = len(title)
        if length < 30:
            issues.append(AuditIssue(
                id='2.1.3', title=f'Title слишком короткий: {length} символов',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation='Оптимальная длина: 50-60 символов',
            ))
        elif length > 70:
            issues.append(AuditIssue(
                id='2.1.3', title=f'Title слишком длинный: {length} символов',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation='Оптимальная длина: 50-60 символов',
            ))
        if not issues:
            issues.append(AuditIssue(
                id='2.1', title=f'Title в порядке ({len(title)} символов)',
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_description(self, desc: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        if not desc:
            issues.append(AuditIssue(
                id='2.2.1', title='Отсутствует meta description',
                severity=Severity.WARNING, status=PassStatus.FAIL,
                recommendation='Добавьте meta description (150-160 символов)',
            ))
            return issues
        length = len(desc)
        if length < 120:
            issues.append(AuditIssue(
                id='2.2.3', title=f'Description слишком короткий: {length} символов',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation='Оптимальная длина: 150-160 символов',
            ))
        elif length > 170:
            issues.append(AuditIssue(
                id='2.2.3', title=f'Description слишком длинный: {length} символов',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation='Оптимальная длина: 150-160 символов',
            ))
        if not issues:
            issues.append(AuditIssue(
                id='2.2', title=f'Description в порядке ({len(desc)} символов)',
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_headings(self, h1: list, h2: list, h3: list) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        if not h1:
            issues.append(AuditIssue(
                id='2.3.1', title='Отсутствует H1',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
            ))
        elif len(h1) > 1:
            issues.append(AuditIssue(
                id='2.3.1', title=f'Несколько H1: {len(h1)}',
                severity=Severity.WARNING, status=PassStatus.WARN,
            ))
        if not h2:
            issues.append(AuditIssue(
                id='2.3.4', title='Отсутствуют H2 заголовки',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation='Структурируйте контент с помощью H2/H3',
            ))
        if not issues:
            issues.append(AuditIssue(
                id='2.3', title=f'Иерархия заголовков: H1={len(h1)}, H2={len(h2)}, H3={len(h3)}',
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_schema(self, html: str) -> SchemaMarkup:
        soup = BeautifulSoup(html, 'lxml')
        schema = SchemaMarkup()
        scripts = soup.find_all('script', type='application/ld+json')
        if not scripts:
            return schema
        schema.has_schema = True
        types = []
        for script in scripts:
            try:
                import json
                data = json.loads(script.string or '{}')
                if isinstance(data, dict):
                    t = data.get('@type', '')
                    if t:
                        types.append(t if isinstance(t, str) else str(t))
                elif isinstance(data, list):
                    for item in data:
                        if isinstance(item, dict):
                            t = item.get('@type', '')
                            if t:
                                types.append(t if isinstance(t, str) else str(t))
            except (json.JSONDecodeError, AttributeError):
                schema.errors.append('Ошибка парсинга JSON-LD')
        schema.types = list(set(types))
        schema.raw_json = '\n'.join(s.string or '' for s in scripts)
        return schema

    def check_open_graph(self, meta: PageMeta) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        if not meta.og_title:
            issues.append(AuditIssue(
                id='2.5.2', title='Отсутствует og:title',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Добавьте meta property='og:title'",
            ))
        if not meta.og_description:
            issues.append(AuditIssue(
                id='2.5.2', title='Отсутствует og:description',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Добавьте meta property='og:description'",
            ))
        if not meta.og_image:
            issues.append(AuditIssue(
                id='2.5.2', title='Отсутствует og:image',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation="Добавьте meta property='og:image' (минимум 1200x630px)",
            ))
        if not issues:
            issues.append(AuditIssue(
                id='2.5', title='Open Graph теги присутствуют',
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_images(self, meta: PageMeta, html: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        soup = BeautifulSoup(html, 'lxml')
        images = soup.find_all('img')
        if not images:
            issues.append(AuditIssue(
                id='2.6.1', title='Нет изображений на странице',
                severity=Severity.INFO, status=PassStatus.NA,
            ))
            return issues
        total = len(images)
        missing_alt = 0
        for img in images:
            if not img.get('alt') or img['alt'].strip() == '':
                missing_alt += 1
        if missing_alt > 0:
            issues.append(AuditIssue(
                id='2.6.1', title=f'{missing_alt}/{total} изображений без alt',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation='Добавьте описательные alt-тексты для всех изображений',
            ))
        if missing_alt == 0:
            issues.append(AuditIssue(
                id='2.6', title=f'Все {total} изображений имеют alt-тексты',
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues
from __future__ import annotations

from bs4 import BeautifulSoup

from models import (
    AuditIssue,
    AuditSection,
    PassStatus,
    Severity,
    PageMeta,
    SectionResult,
)


class ContentChecker:
    """Content quality checker: effort, duplication, E-E-A-T signals."""

    def check_content_effort(self, html: str) -> list[AuditIssue]:
        soup = BeautifulSoup(html, "lxml")
        text = soup.get_text(separator=" ", strip=True)
        word_count = len(text.split())
        issues: list[AuditIssue] = []
        if word_count < 300:
            issues.append(AuditIssue(
                id="3.1.1", title=f"Слишком мало текста: {word_count} слов",
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation="Минимум 300 слов для информационного контента",
            ))
        elif word_count < 1000:
            issues.append(AuditIssue(
                id="3.1.1", title=f"Мало текста: {word_count} слов",
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation="Рекомендуется минимум 1000 слов для конкурентных тем",
            ))
        else:
            issues.append(AuditIssue(
                id="3.1.1", title=f"Контент: {word_count} слов",
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        images = soup.find_all("img")
        if not images:
            issues.append(AuditIssue(
                id="3.1.3", title="Нет изображений",
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Добавьте уникальные изображения и медиа",
            ))
        if not issues:
            issues.append(AuditIssue(
                id="3.1", title="Контент с высоким усилием",
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

    def check_duplicate_content(self, html: str) -> list[AuditIssue]:
        soup = BeautifulSoup(html, "lxml")
        text = soup.get_text(separator=" ", strip=True)
        sentences = [s.strip() for s in text.split(".") if len(s.strip()) > 50]
        if not sentences:
            return [AuditIssue(
                id="3.1.6", title="Недостаточно текста для проверки дублей",
                severity=Severity.INFO, status=PassStatus.NA,
            )]
        unique = len(set(sentences))
        total = len(sentences)
        if total > 0:
            dup_ratio = (total - unique) / total
            if dup_ratio > 0.3:
                return [AuditIssue(
                    id="3.1.6", title=f"Высокий процент дублирования: {dup_ratio:.0%}",
                    severity=Severity.CRITICAL, status=PassStatus.FAIL,
                    recommendation="Уникализируйте контент — Google penalizes thin/duplicate content",
                )]
        return [AuditIssue(
            id="3.1.6", title="Дублирование контента в норме",
            severity=Severity.PASS, status=PassStatus.PASS,
        )]

    def check_eeat(self, meta: PageMeta, html: str) -> list[AuditIssue]:
        soup = BeautifulSoup(html, "lxml")
        issues: list[AuditIssue] = []
        author_tags = soup.find_all(attrs={"itemprop": "author"})
        author_meta = soup.find("meta", attrs={"name": "author"})
        if not author_tags and not author_meta:
            issues.append(AuditIssue(
                id="3.4.1", title="Нет информации об авторе",
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation="Добавьте информацию об авторе (itemprop='author')",
            ))
        date_tags = soup.find_all(attrs={"itemprop": "datePublished"})
        if not date_tags:
            issues.append(AuditIssue(
                id="3.4.4", title="Нет даты публикации",
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Добавьте дату публикации (datePublished)",
            ))
        contact_section = soup.find(id=lambda x: x and "contact" in x.lower())
        contact_a = soup.find_all("a", href=lambda x: x and x.startswith("mailto:"))
        if not contact_section and not contact_a:
            issues.append(AuditIssue(
                id="3.2.12", title="Нет контактной информации",
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation="Добавьте страницу контактов с адресом и телефоном",
            ))
        if not issues:
            issues.append(AuditIssue(
                id="3.2", title="E-E-A-T сигналы присутствуют",
                severity=Severity.PASS, status=PassStatus.PASS,
            ))
        return issues

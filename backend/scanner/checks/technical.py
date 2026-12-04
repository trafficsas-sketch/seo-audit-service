from __future__ import annotations

import re
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from models import (
    AuditIssue,
    CoreWebVitals,
    MobileInfo,
    PageHeaders,
    PageMeta,
    PassStatus,
    RobotsInfo,
    Severity,
    SitemapInfo,
)
from scanner.knowledge_base import KnowledgeBase


class TechnicalChecker:
    """Technical SEO checker: robots, sitemap, canonical, headers, CWV, mobile."""

    def __init__(self, knowledge: KnowledgeBase | None = None) -> None:
        self.knowledge = knowledge or KnowledgeBase()

    def check_robots(self, raw_text: str) -> RobotsInfo:
        info = RobotsInfo(raw=raw_text)
        for line in raw_text.splitlines():
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            lower = line.lower()
            if lower.startswith('sitemap:'):
                info.sitemap = line.split(':', 1)[1].strip()
                info.has_sitemap_directive = True
            elif lower.startswith('disallow:'):
                info.disallowed_paths.append(line.split(':', 1)[1].strip())
            elif lower.startswith('allow:'):
                info.allowed_paths.append(line.split(':', 1)[1].strip())

        for path in info.disallowed_paths + info.allowed_paths:
            if '*.css' in path or '/css/' in path:
                info.blocks_css = True
            if '*.js' in path or '/js/' in path:
                info.blocks_js = True
        return info

    def check_sitemap(self, raw_text: str) -> SitemapInfo:
        info = SitemapInfo(raw=raw_text)
        if '<sitemapindex' in raw_text.lower():
            info.has_index = True
            for m in re.finditer(r'<loc>(.*?)</loc>', raw_text):
                info.sub_sitemaps.append(m.group(1))
        else:
            for m in re.finditer(r'<loc>(.*?)</loc>', raw_text):
                info.urls.append(m.group(1))
            info.url_count = len(info.urls)
            lm = re.search(r'<lastmod>(.*?)</lastmod>', raw_text)
            if lm:
                info.last_modified = lm.group(1)
        return info

    def check_page_meta(self, html: str, base_url: str) -> PageMeta:
        soup = BeautifulSoup(html, 'lxml')
        meta = PageMeta(url=base_url)

        title_tag = soup.find('title')
        if title_tag:
            meta.title = title_tag.get_text(strip=True)

        desc = soup.find('meta', attrs={'name': 'description'})
        if desc and desc.get('content'):
            meta.description = desc['content'].strip()

        for h in ['h1', 'h2', 'h3']:
            for el in soup.find_all(h):
                text = el.get_text(strip=True)
                if text:
                    getattr(meta, h).append(text)

        canon = soup.find('link', rel='canonical')
        if canon and canon.get('href'):
            meta.canonical = urljoin(base_url, canon['href'])

        robots = soup.find('meta', attrs={'name': 'robots'})
        if robots and robots.get('content'):
            meta.robots = robots['content']

        charset = soup.find('meta', attrs={'charset': True})
        if charset:
            meta.charset = charset['charset']
        else:
            csp = soup.find('meta', attrs={'http-equiv': 'Content-Type'})
            if csp and csp.get('content'):
                cm = re.search(r'charset=(.+)', csp['content'])
                if cm:
                    meta.charset = cm.group(1)

        vp = soup.find('meta', attrs={'name': 'viewport'})
        if vp and vp.get('content'):
            meta.viewport = vp['content']

        html_tag = soup.find('html')
        if html_tag and html_tag.get('lang'):
            meta.language = html_tag['lang']

        favicon = soup.find('link', rel=lambda v: v and 'icon' in v)
        if favicon and favicon.get('href'):
            meta.favicon = urljoin(base_url, favicon['href'])

        og = soup.find('meta', attrs={'property': 'og:title'})
        if og and og.get('content'):
            meta.og_title = og['content']

        og_desc = soup.find('meta', attrs={'property': 'og:description'})
        if og_desc and og_desc.get('content'):
            meta.og_description = og_desc['content']

        og_img = soup.find('meta', attrs={'property': 'og:image'})
        if og_img and og_img.get('content'):
            meta.og_image = urljoin(base_url, og_img['content'])

        tw = soup.find('meta', attrs={'name': 'twitter:card'})
        if tw and tw.get('content'):
            meta.twitter_card = tw['content']

        return meta

    def check_headers(self, response) -> PageHeaders:
        h = PageHeaders(
            status_code=response.status_code,
            server=response.headers.get('Server', ''),
            content_type=response.headers.get('Content-Type', ''),
            cache_control=response.headers.get('Cache-Control', ''),
            x_frame_options=response.headers.get('X-Frame-Options', ''),
            strict_transport_security=response.headers.get('Strict-Transport-Security', ''),
            x_xss_protection=response.headers.get('X-XSS-Protection', ''),
            x_content_type_options=response.headers.get('X-Content-Type-Options', ''),
            content_security_policy=response.headers.get('Content-Security-Policy', ''),
        )

        # Безопасный парсинг Content-Length
        try:
            h.content_length = int(response.headers.get('Content-Length', 0))
        except (ValueError, TypeError):
            h.content_length = 0

        h.page_size_bytes = len(response.content)
        h.load_time_ms = int(response.elapsed.total_seconds() * 1000)
        return h

    def evaluate_robots(self, robots: RobotsInfo) -> list[AuditIssue]:
        issues: list[AuditIssue] = []

        if not robots.raw:
            issues.append(AuditIssue(
                id='1.1.1', title='robots.txt недоступен',
                description='Файл robots.txt не найден или недоступен.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.1.1', 'Проверьте доступность /robots.txt на корне')
            ))
            return issues

        if robots.blocks_css or robots.blocks_js:
            issues.append(AuditIssue(
                id='1.1.2', title='Блокировка CSS/JS в robots.txt',
                description='Google не может корректно отрендерить страницу',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.1.2', 'Уберите Disallow для *.css, *.js, /css/, /js/')
            ))

        if robots.has_crawl_traps:
            issues.append(AuditIssue(
                id='1.1.3', title='Обнаружены ловушки сканирования',
                description='Найдены правила, создающие бесконечные URL.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.1.3', 'Ограничьте параметры URL в robots.txt')
            ))

        if not robots.has_sitemap_directive:
            issues.append(AuditIssue(
                id='1.1.5', title='Sitemap не указан в robots.txt',
                description='Директива Sitemap отсутствует.',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.1.5', 'Добавьте директиву Sitemap в robots.txt')
            ))

        return issues

    def evaluate_sitemap(self, sitemap: SitemapInfo) -> list[AuditIssue]:
        issues: list[AuditIssue] = []

        if not sitemap.raw:
            issues.append(AuditIssue(
                id='1.2.1', title='sitemap.xml недоступен',
                description='Файл Sitemap не найден или недоступен.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.2.1', 'Проверьте доступность sitemap.xml')
            ))
            return issues

        if sitemap.url_count == 0 and not sitemap.has_index:
            issues.append(AuditIssue(
                id='1.2.2', title='Sitemap пуст',
                description='В файле Sitemap не найдено ни одного URL.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.2.2', 'Добавьте URL в Sitemap')
            ))

        if sitemap.url_count > 50000:
            issues.append(AuditIssue(
                id='1.2.3', title='Sitemap превышает 50 000 URL',
                description='Слишком много URL в одном файле.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.2.3', 'Разбейте sitemap на несколько файлов')
            ))

        if not issues:
            issues.append(AuditIssue(
                id='1.2.4', title=f'Sitemap содержит {sitemap.url_count} URL',
                description='Sitemap в порядке.',
                severity=Severity.INFO, status=PassStatus.PASS,
                recommendation=''
            ))

        return issues

    def evaluate_headers(self, headers: PageHeaders, meta: PageMeta) -> list[AuditIssue]:
        issues: list[AuditIssue] = []

        if headers.status_code != 200:
            issues.append(AuditIssue(
                id='1.8.1', title=f'HTTP статус {headers.status_code}',
                description=f'Сервер вернул статус {headers.status_code} вместо 200.',
                severity=Severity.CRITICAL if headers.status_code >= 500 else Severity.WARNING,
                status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.8.1', 'Исправьте код ответа (должен быть 200)')
            ))

        if headers.load_time_ms > 600:
            issues.append(AuditIssue(
                id='1.4.6', title=f'TTFB высокий: {headers.load_time_ms}ms',
                description='Время до первого байта превышает 600 мс.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.4.6', 'Оптимизируйте время первого байта (целевое < 600ms)')
            ))

        if not meta.viewport:
            issues.append(AuditIssue(
                id='1.5.2', title='Отсутствует meta viewport',
                description='Страница не адаптирована для мобильных устройств.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.5.2', 'Добавьте meta viewport для мобильных устройств')
            ))

        if not headers.strict_transport_security:
            issues.append(AuditIssue(
                id='1.8.2', title='Отсутствует HSTS заголовок',
                description='Нет заголовка Strict-Transport-Security.',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.8.2', 'Добавьте Strict-Transport-Security заголовок')
            ))

        if headers.x_content_type_options != 'nosniff':
            issues.append(AuditIssue(
                id='1.8.3', title='Отсутствует X-Content-Type-Options: nosniff',
                description='Браузер может неверно определить MIME-тип файла.',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.8.3', 'Добавьте заголовок X-Content-Type-Options: nosniff')
            ))

        if headers.page_size_bytes > 1500000:
            issues.append(AuditIssue(
                id='1.4.1', title=f'Большой размер страницы: {headers.page_size_bytes / 1024:.0f} KB',
                description='Размер HTML-кода страницы превышает 1.5 МБ.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.4.1', 'Оптимизируйте размер страницы (целевое < 1.5 MB)')
            ))

        if not issues:
            issues.append(AuditIssue(
                id='1.8', title='HTTP заголовки в порядке',
                description='Все проверяемые заголовки настроены корректно.',
                severity=Severity.INFO, status=PassStatus.PASS,
                recommendation=''
            ))

        return issues

    def evaluate_canonical(self, meta: PageMeta) -> list[AuditIssue]:
        issues: list[AuditIssue] = []

        if not meta.canonical:
            issues.append(AuditIssue(
                id='1.3.1', title='Отсутствует canonical URL',
                description='На странице не найден тег link rel="canonical".',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.3.1', 'Добавьте link rel=canonical на страницу')
            ))
        elif meta.canonical != meta.url:
            issues.append(AuditIssue(
                id='1.3.2', title=f'Canonical ведёт на другой URL: {meta.canonical}',
                description='Канонический URL не совпадает с текущим адресом страницы.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.3.2', 'Canonical должен вести на саму страницу')
            ))

        if not issues:
            issues.append(AuditIssue(
                id='1.3', title='Canonical URL настроен корректно',
                description='Тег canonical присутствует и указывает на текущую страницу.',
                severity=Severity.INFO, status=PassStatus.PASS,
                recommendation=''
            ))

        return issues

    def evaluate_cwv(self, cwv: CoreWebVitals | None) -> list[AuditIssue]:
        issues: list[AuditIssue] = []

        if cwv is None:
            issues.append(AuditIssue(
                id='1.4.1', title='Core Web Vitals не доступны',
                description='Нет данных о метриках от Lighthouse или CrUX.',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.4.1', 'Используйте Lighthouse API или CrUX API')
            ))
            return issues

        if cwv.lcp_ms is not None and cwv.lcp_ms > 4000:
            issues.append(AuditIssue(
                id='1.4.1', title=f'LCP слишком высокий: {cwv.lcp_ms:.0f}ms',
                description='Largest Contentful Paint превышает критический порог.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.4.1', 'Целевое LCP <= 2500ms')
            ))
        elif cwv.lcp_ms is not None and cwv.lcp_ms > 2500:
            issues.append(AuditIssue(
                id='1.4.1-warn', title=f'LCP выше нормы: {cwv.lcp_ms:.0f}ms',
                description='LCP требует улучшения.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.4.1', 'Оптимизируйте загрузку главного контента')
            ))

        if cwv.inp_ms is not None and cwv.inp_ms > 500:
            issues.append(AuditIssue(
                id='1.4.2', title=f'INP слишком высокий: {cwv.inp_ms:.0f}ms',
                description='Interaction to Next Paint превышает критический порог.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.4.2', 'Целевое INP <= 200ms')
            ))
        elif cwv.inp_ms is not None and cwv.inp_ms > 200:
            issues.append(AuditIssue(
                id='1.4.2', title=f'INP выше нормы: {cwv.inp_ms:.0f}ms',
                description='INP требует улучшения.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.4.2', 'Оптимизируйте интерактивность страницы')
            ))

        if cwv.cls_score is not None and cwv.cls_score > 0.25:
            issues.append(AuditIssue(
                id='1.4.3', title=f'CLS слишком высокий: {cwv.cls_score:.3f}',
                description='Cumulative Layout Shift превышает критический порог.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation=self.knowledge.get_recommendation('1.4.3', 'Целевое CLS <= 0.1')
            ))
        elif cwv.cls_score is not None and cwv.cls_score > 0.1:
            issues.append(AuditIssue(
                id='1.4.3', title=f'CLS выше нормы: {cwv.cls_score:.3f}',
                description='CLS требует улучшения.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation=self.knowledge.get_recommendation('1.4.3', 'Задайте фиксированные размеры для медиа-элементов')
            ))

        if not issues:
            issues.append(AuditIssue(
                id='1.4', title='Core Web Vitals в норме',
                description='Все метрики (LCP, INP, CLS) в зеленой зоне.',
                severity=Severity.INFO, status=PassStatus.PASS,
                recommendation=''
            ))

        return issues

    def evaluate_mobile(self, mobile: MobileInfo | None) -> list[AuditIssue]:
        issues: list[AuditIssue] = []

        if mobile is None:
            issues.append(AuditIssue(
                id='1.5.1-warn', title='Мобильная адаптивность не проверена',
                description='Не удалось получить данные о мобильной версии.',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation='Проверьте сайт через Google Mobile-Friendly Test'
            ))
            return issues

        if not mobile.is_mobile_friendly:
            issues.append(AuditIssue(
                id='1.5.1', title='Страница не адаптирована для мобильных',
                description='Сайт не оптимизирован для просмотра на смартфонах.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation='Обеспечьте mobile-first совместимость'
            ))

        if mobile.has_interstitial:
            issues.append(AuditIssue(
                id='1.5.3', title='Обнаружена навязчивая interstitial-реклама',
                description='Попапы перекрывают основной контент на мобильных.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation='Уберите навязчивую рекламу, перекрывающую контент'
            ))

        if mobile.has_font_size_too_small:
            issues.append(AuditIssue(
                id='1.5.5', title='Размер шрифта слишком мелкий для мобильных',
                description='Текст трудно читать без масштабирования.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation='Используйте шрифт не менее 16px'
            ))

        if mobile.has_tap_targets_too_close:
            issues.append(AuditIssue(
                id='1.5.4', title='Кнопки слишком близко друг к другу',
                description='Пользователю легко промахнуться по элементам.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation='Увеличьте расстояние между интерактивными элементами'
            ))

        if not mobile.has_viewport_meta:
            issues.append(AuditIssue(
                id='1.5.2', title='Отсутствует meta viewport',
                description='Страница не сообщает браузеру о ширине экрана.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation='Добавьте meta viewport для мобильных устройств'
            ))

        if not issues:
            issues.append(AuditIssue(
                id='1.5', title='Мобильная адаптация в порядке',
                description='Страница корректно отображается на мобильных устройствах.',
                severity=Severity.INFO, status=PassStatus.PASS,
                recommendation=''
            ))

        return issues

    def evaluate_h1(self, meta: PageMeta) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        h1_count = len(meta.h1) if meta.h1 else 0

        if h1_count == 0:
            issues.append(AuditIssue(
                id='2.3.1', title='Отсутствует H1 заголовок',
                description='На странице не найден главный заголовок H1.',
                severity=Severity.CRITICAL, status=PassStatus.FAIL,
                recommendation='Добавьте ровно один H1 на страницу'
            ))
        elif h1_count > 1:
            issues.append(AuditIssue(
                id='2.3.1', title=f'Несколько H1 заголовков ({h1_count})',
                description='На странице больше одного H1, что размывает семантику.',
                severity=Severity.WARNING, status=PassStatus.WARN,
                recommendation='Используйте ровно один H1 на страницу'
            ))
        else:
            issues.append(AuditIssue(
                id='2.3.1', title='H1 заголовок присутствует',
                description='На странице ровно один H1.',
                severity=Severity.INFO, status=PassStatus.PASS,
                recommendation=''
            ))

        return issues

    def evaluate_js_rendering(self, meta: PageMeta, html: str) -> list[AuditIssue]:
        issues: list[AuditIssue] = []
        soup = BeautifulSoup(html, 'lxml')

        if not soup.find('noscript'):
            issues.append(AuditIssue(
                id='1.6.1', title='Отсутствует noscript fallback',
                description='Нет альтернативного контента для браузеров без JS.',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation='Добавьте <noscript> для контента без JS'
            ))

        scripts = soup.find_all('script', src=True)
        if not scripts:
            issues.append(AuditIssue(
                id='1.6.3', title='Нет внешних JS файлов',
                description='На странице не найдено подключенных JS-скриптов.',
                severity=Severity.INFO, status=PassStatus.WARN,
                recommendation='Проверьте, весь ли необходимый JS подключен'
            ))

        if not issues:
            issues.append(AuditIssue(
                id='1.6', title='JS-рендеринг проверен',
                description='Проверка рендеринга завершена успешно.',
                severity=Severity.INFO, status=PassStatus.PASS,
                recommendation=''
            ))

        return issues

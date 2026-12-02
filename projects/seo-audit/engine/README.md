# SEO Audit — Engine

Ядро диагностики. Парсит HTML, проверяет SEO-факторы, формирует отчёт.

## Модули
- `url-fetcher.js` — скачивание страницы
- `html-parser.js` — парсинг DOM
- `checks/` — отдельные проверки (meta, headers, links и т.д.)
- `reporter.js` — формирование отчёта

## Что проверяет
1. Meta-теги (title, description, canonical)
2. Заголовки (H1-H6)
3. Изображения (alt-тексты)
4. robots.txt и sitemap.xml
5. Open Graph теги
6. Schema.org разметка
7. Security headers
8. Core Web Vitals (через PageSpeed API)

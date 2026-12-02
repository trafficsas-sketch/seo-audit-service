# SEO Audit — SEO-диагностика сайтов

Платформа для автоматической SEO-диагностики сайтов. Пользователь вставляет ссылку → получает полный отчёт по техническому, контентному и поведенческому SEO.

## Стек
- Бот: Node.js (grammY) — команда `/seo-audit <url>`
- Сервер: Express.js — API для диагностики
- Ядро: Node.js — парсинг и анализ HTML
- Веб-интерфейс: Vite + React (в будущем)

## Статус
Идея

## Структура
```
seo-audit/
├── bot/          — Telegram-бот (команда /seo-audit)
├── server/       — API сервер диагностики
├── engine/       — ядро анализа (парсинг, проверка, отчёты)
└── web/          — веб-интерфейс (в будущем)
```

## Что проверяет
1. Техническое SEO — robots.txt, sitemap, HTTPS, meta-теги, canonical
2. Контент — H1-H6, alt-тексты, уникальность title/description
3. On-page — структура URL, внутренние ссылки, Open Graph, schema.org
4. Производительность — Core Web Vitals (через PageSpeed API)
5. Безопасность — SSL, security headers

# SEO Audit — Telegram Bot

Telegram-бот для команды `/seo-audit <url>`.

## Функционал
- Пользователь отправляет: `/seo-audit https://example.com`
- Бот передаёт URL в API сервера
- Получает отчёт и отправляет пользователю

## Структура
- `index.js` — точка входа бота
- `commands/` — обработчики команд
- `secrets-menu.js` — переменные окружения

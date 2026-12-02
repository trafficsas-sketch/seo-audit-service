# SEO Audit — API Server

Express.js сервер для приёма URL и возврата результатов диагностики.

## API Endpoints
- `POST /api/seo-audit` — запустить диагностику
- `GET /api/seo-audit/:id` — получить результат по ID

## Структура
- `index.js` — точка входа сервера
- `routes/` — маршруты
- `middleware/` — middleware

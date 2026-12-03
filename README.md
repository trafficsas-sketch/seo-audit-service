# SEO Audit Service

Профессиональный SEO-аудит на основе базы знаний DrMax (Доказательное SEO 2026).

## Возможности

- **Технический аудит**: robots.txt, sitemap.xml, canonical, HTTP заголовки, Core Web Vitals, мобильная адаптация
- **On-Page оптимизация**: Title, Description, заголовки H1-H6, Open Graph, микроразметка Schema.org
- **Анализ контента**: качество, E-E-A-T сигналы, дублирование, уникальность
- **Архитектура сайта**: внутренняя перелинковка, breadcrumbs, URL структура, orphan pages

## Стек

- **Backend**: FastAPI + Python 3.11+
- **Frontend**: Next.js 14 + React 18 + TypeScript + TailwindCSS
- **Сканирование**: httpx + BeautifulSoup4

## Быстрый старт

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -e ".[dev]"
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Открыть

http://localhost:3000

## API Endpoints

- `POST /api/scan` — запустить аудит
- `GET /api/health` — проверка состояния
- `GET /api/checklist` — список проверок

### Пример запроса

```bash
curl -X POST http://localhost:8000/api/scan \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com", "depth": 1}'
```

## Структура проекта

```
seo-audit-service/
├── backend/
│   ├── scanner/
│   │   ├── checks/
│   │   │   ├── technical.py    # Технический аудит
│   │   │   ├── onpage.py       # On-page SEO
│   │   │   ├── content.py      # Анализ контента
│   │   │   └── architecture.py # Архитектура сайта
│   │   ├── http_client.py      # HTTP клиент
│   │   └── scanner.py          # Оркестратор
│   ├── routes/
│   │   ├── routes.py           # API endpoints
│   │   └── checklists.py       # Чек-листы
│   ├── models.py               # Pydantic модели
│   ├── config.py               # Конфигурация
│   └── main.py                 # FastAPI app
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Главная страница
│   │   │   ├── layout.tsx      # Layout
│   │   │   └── globals.css     # Стили
│   │   └── components/
│   │       ├── AuditForm.tsx   # Форма аудита
│   │       └── ResultsDashboard.tsx # Результаты
│   └── package.json
├── pdfs/                       # База знаний (DrMax)
├── seo-audit/                  # Чек-листы
└── .env.example
```

## Чек-листы

Аудит основан на чек-листах из `seo-audit/`:
- 01-technical.md — Технический фундамент
- 02-onpage.md — On-Page оптимизация
- 03-content.md — Контент и E-E-A-T
- 04-architecture.md — Архитектура и перелинковка
- 05-links.md — Ссылочный профиль
- 06-metrics.md — Метрики и сигналы
- 07-local-seo.md — Локальное SEO
- 09-executive-summary.md — Итоговый отчёт

## Лицензия

MIT

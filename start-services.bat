@echo off
echo Starting services...

start "SEO Backend" cmd /k "cd /d C:\Users\Александр\Desktop\jarvis\seo-audit-service\backend && call venv\Scripts\activate.bat && uvicorn main:app --host 0.0.0.0 --port 8000"
timeout /t 3 /nobreak >nul
start "SEO Frontend" cmd /k "cd /d C:\Users\Александр\Desktop\jarvis\seo-audit-service\frontend && npm run dev"

echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
pause

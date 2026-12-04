@echo off
cd /d "C:\Users\Александр\Desktop\jarvis\seo-audit-service\backend"
start /MIN "SEO Backend" python -m uvicorn main:app --host 0.0.0.0 --port 8000
timeout /t 3 >nul
echo Backend started
start /MIN "SEO Frontend" cmd /c "cd /d C:\Users\Александр\Desktop\jarvis\seo-audit-service\frontend && npm run dev"
echo Frontend started
echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000

$backendProc = Start-Process -PassThru -FilePath "C:\Users\Александр\Desktop\jarvis\seo-audit-service\.venv\Scripts\python.exe" -ArgumentList "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000" -WorkingDirectory "C:\Users\Александр\Desktop\jarvis\seo-audit-service\backend" -WindowStyle Hidden
$frontendProc = Start-Process -PassThru -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory "C:\Users\Александр\Desktop\jarvis\seo-audit-service\frontend" -WindowStyle Hidden

Start-Sleep -Seconds 5

Write-Output "Backend PID: $($backendProc.Id) - http://localhost:8000"
Write-Output "Frontend PID: $($frontendProc.Id) - http://localhost:3000"

$backendResp = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -UseBasicParsing -ErrorAction SilentlyContinue
if ($backendResp) { Write-Output "Backend: OK - $($backendResp.Content)" } else { Write-Output "Backend: FAILED" }

$frontendResp = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -ErrorAction SilentlyContinue
if ($frontendResp) { Write-Output "Frontend: OK - StatusCode: $($frontendResp.StatusCode)" } else { Write-Output "Frontend: FAILED" }

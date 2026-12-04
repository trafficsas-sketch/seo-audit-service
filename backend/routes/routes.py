
import time

from fastapi import APIRouter, HTTPException, Request

from config import settings
from models import HealthResponse, ScanRequest
from scanner.scanner import SEOScanner

# Создаем роутер
router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="healthy",
        version=settings.APP_VERSION,
        uptime_seconds=time.time(),
    )


@router.post("/api/scan")
async def scan_url(request: ScanRequest, http_req: Request):
    scanner: SEOScanner = http_req.app.state.scanner

    try:
        result = await scanner.scan(request)
        if result.status == "failed":
            raise HTTPException(status_code=400, detail=result.error)

        # Возвращаем как словарь, чтобы обойти проверку схемы ответа
        return result.model_dump() if hasattr(result, 'model_dump') else result.dict()

    except Exception as e:
        print(f"ОШИБКА В СКАНЕРЕ: {e}")
        raise HTTPException(status_code=500, detail=str(e)) from e


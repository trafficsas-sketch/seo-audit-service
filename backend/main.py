

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routes.routes import router
from scanner.scanner import SEOScanner


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Создаем сканер один раз при старте сервера
    scanner = SEOScanner()
    app.state.scanner = scanner
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

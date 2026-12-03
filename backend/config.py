from __future__ import annotations

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment / .env file."""

    APP_NAME: str = "SEO Audit Service"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000"

    # Crawler
    MAX_CRAWL_DEPTH: int = 3
    MAX_CRAWLED_PAGES: int = 100
    REQUEST_TIMEOUT: int = 30
    CONCURRENT_REQUESTS: int = 5
    USER_AGENT: str = "SeoAuditBot/1.0 (+https://seo-audit.local/bot)"

    # Rate limiting (future)
    RATE_LIMIT_RPM: int = 60

    @property
    def allowed_cors_origins(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()

from __future__ import annotations

from urllib.parse import urljoin, urlparse, urlunparse

import httpx
from bs4 import BeautifulSoup

from config import settings


class HTTPClient:
    """Async HTTP client with crawling helpers."""

    def __init__(self) -> None:
        self._client: httpx.AsyncClient | None = None

    async def __aenter__(self) -> HTTPClient:
        self._client = httpx.AsyncClient(
            follow_redirects=True,
            timeout=settings.REQUEST_TIMEOUT,
            headers={"User-Agent": settings.USER_AGENT},
            verify=False,
        )
        return self

    async def __aexit__(self, *args: object) -> None:
        if self._client:
            await self._client.aclose()

    async def fetch(self, url: str) -> httpx.Response:
        if not self._client:
            raise RuntimeError("Use as async context manager: async with HTTPClient()")
        resp = await self._client.get(url)
        resp.raise_for_status()
        return resp

    async def fetch_text(self, url: str) -> str:
        resp = await self.fetch(url)
        return resp.text

    @staticmethod
    def normalize_url(url: str) -> str:
        parsed = urlparse(url)
        if not parsed.scheme:
            url = "https://" + url
            parsed = urlparse(url)
        return urlunparse((
            parsed.scheme.lower(),
            parsed.netloc.lower(),
            parsed.path.rstrip("/") or "/",
            parsed.params,
            parsed.query,
            "",
        ))

    @staticmethod
    def get_base_domain(url: str) -> str:
        parsed = urlparse(url)
        return f"{parsed.scheme}://{parsed.netloc}"

    @staticmethod
    def is_internal_link(base_url: str, link: str) -> bool:
        parsed_link = urlparse(link)
        parsed_base = urlparse(base_url)
        if not parsed_link.netloc:
            return True
        return parsed_link.netloc == parsed_base.netloc

    @staticmethod
    def extract_all_links(html: str, base_url: str) -> list[str]:
        soup = BeautifulSoup(html, "lxml")
        links: list[str] = []
        for a_tag in soup.find_all("a", href=True):
            href = a_tag["href"].strip()
            if href.startswith(("javascript:", "mailto:", "#")):
                continue
            full = urljoin(base_url, href)
            links.append(full)
        return links

    @staticmethod
    def extract_internal_links(html: str, base_url: str) -> list[str]:
        all_links = HTTPClient.extract_all_links(html, base_url)
        return [link for link in all_links if HTTPClient.is_internal_link(base_url, link)]

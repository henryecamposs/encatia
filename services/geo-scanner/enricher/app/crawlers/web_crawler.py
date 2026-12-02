# Fecha y hora: 2026-12-01 10:00:35-04:00 (America/Caracas)
"""Crawler asíncrono con unclecode/crawl4ai para extraer redes, wa.me y emails desde webs/Linktrees."""

from __future__ import annotations

import hashlib
import re
from typing import Any

from app.cache import EnricherCache

IG_HANDLE_RE = re.compile(r"instagram\.com/([A-Za-z0-9._]{2,30})", re.I)
TIKTOK_RE = re.compile(r"(https?://(?:www\.)?tiktok\.com/@[A-Za-z0-9._-]+)", re.I)
WA_LINK_RE = re.compile(r"(?:wa\.me/|api\.whatsapp\.com/send\?phone=)(\+?\d{10,15})", re.I)
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}")

IGNORED_IG_PATHS = {"p", "reel", "reels", "stories", "explore", "accounts"}


def parse_social_links_from_text(content: str) -> dict[str, Any]:
    """Parser puro reutilizable sobre markdown/HTML devuelto por Crawl4AI."""
    ig_handle = None
    for match in IG_HANDLE_RE.finditer(content):
        candidate = match.group(1).strip("./")
        if candidate.lower() not in IGNORED_IG_PATHS:
            ig_handle = candidate
            break

    tiktok_match = TIKTOK_RE.search(content)
    wa_match = WA_LINK_RE.search(content)
    email_match = EMAIL_RE.search(content)

    return {
        "instagram_handle": ig_handle,
        "tiktok_url": tiktok_match.group(1) if tiktok_match else None,
        "whatsapp_from_web": wa_match.group(1) if wa_match else None,
        "email": email_match.group(0).lower() if email_match else None,
    }


async def crawl_business_website(url: str, cache: EnricherCache) -> dict[str, Any]:
    """Ejecuta Crawl4AI con caché de 30 días por URL."""
    key = f"web:crawl:{hashlib.sha256(url.strip().lower().encode()).hexdigest()[:24]}"
    cached = cache.get_json(key)
    if cached is not None:
        return cached

    result_data: dict[str, Any] = {
        "instagram_handle": None,
        "tiktok_url": None,
        "whatsapp_from_web": None,
        "email": None,
        "markdown_excerpt": "",
    }

    try:
        from crawl4ai import AsyncWebCrawler  # type: ignore

        async with AsyncWebCrawler() as crawler:
            res = await crawler.arun(url=url)
            combined = f"{getattr(res, 'markdown', '')}\n{getattr(res, 'html', '')}"
            parsed = parse_social_links_from_text(combined)
            result_data.update(parsed)
            result_data["markdown_excerpt"] = (getattr(res, "markdown", "") or "")[:2500]
    except Exception as exc:
        result_data["crawl_error"] = str(exc)

    cache.set_json(key, result_data)
    return result_data

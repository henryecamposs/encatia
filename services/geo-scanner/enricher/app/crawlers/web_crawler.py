# Fecha y hora: 2026-12-01 21:26:00-04:00 (America/Caracas)
"""Crawler asíncrono ligero (httpx + BeautifulSoup / Crawl4AI opcional) para extraer redes, wa.me y emails."""

from __future__ import annotations

import hashlib
import re
from typing import Any

import httpx
from bs4 import BeautifulSoup

from app.cache import EnricherCache

IG_HANDLE_RE = re.compile(r"instagram\.com/([A-Za-z0-9._]{2,30})", re.I)
TIKTOK_RE = re.compile(r"(https?://(?:www\.)?tiktok\.com/@[A-Za-z0-9._-]+)", re.I)
WA_LINK_RE = re.compile(r"(?:wa\.me/|api\.whatsapp\.com/send\?phone=)(\+?\d{10,15})", re.I)
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}")

IGNORED_IG_PATHS = {"p", "reel", "reels", "stories", "explore", "accounts"}


def parse_social_links_from_text(content: str) -> dict[str, Any]:
    """Parser puro reutilizable sobre texto/HTML extraído."""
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
    """Ejecuta extracción web con caché de 30 días por URL."""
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
        async with httpx.AsyncClient(
            timeout=12.0,
            follow_redirects=True,
            headers={"User-Agent": "Mozilla/5.0 (compatible; esmasbaratoBot/1.0)"},
        ) as client:
            resp = await client.get(url)
            html = resp.text or ""
            soup = BeautifulSoup(html, "html.parser")
            media_photos: list[dict[str, str]] = []
            media_videos: list[dict[str, str]] = []
            for meta in soup.find_all("meta"):
                prop = (meta.get("property") or meta.get("name") or "").lower()
                content_val = (meta.get("content") or "").strip()
                if not content_val.startswith("http"):
                    continue
                if prop in ("og:image", "twitter:image"):
                    media_photos.append({"url": content_val, "category": "Sitio web", "source": "website"})
                elif prop in ("og:video", "og:video:url", "og:video:secure_url"):
                    media_videos.append({"url": content_val, "title": "Video web", "source": "website"})
            for video_tag in soup.find_all("video"):
                src = (video_tag.get("src") or "").strip()
                if not src:
                    source_el = video_tag.find("source")
                    src = (source_el.get("src") or "").strip() if source_el else ""
                if src.startswith("http"):
                    media_videos.append({"url": src, "title": "Video HTML5", "source": "website"})

            for tag in soup(["script", "style", "noscript"]):
                tag.decompose()
            visible_text = " ".join(soup.get_text(" ").split())
            combined = f"{visible_text}\n{html}"
            parsed = parse_social_links_from_text(combined)
            result_data.update(parsed)
            result_data["markdown_excerpt"] = visible_text[:2500]
            result_data["media_photos"] = media_photos[:8]
            result_data["media_videos"] = media_videos[:4]
    except Exception as exc:
        result_data["crawl_error"] = str(exc)

    cache.set_json(key, result_data)
    return result_data

# Fecha y hora: 2026-12-01 10:00:35-04:00 (America/Caracas)
"""Descubrimiento automatizado site:instagram.com y análisis rate-limited con instaloader."""

from __future__ import annotations

import asyncio
import os
import random
import re
from typing import Any

import httpx

from app.cache import EnricherCache

IG_URL_HANDLE_RE = re.compile(r"instagram\.com/([A-Za-z0-9._]{2,30})", re.I)


async def discover_instagram_handle(
    business_name: str,
    zone_label: str,
    cache: EnricherCache,
) -> str | None:
    """Busca site:instagram.com '<Nombre>' '<Zona>' usando Serper/Google Custom Search si hay API key."""
    clean_key = re.sub(r"[^a-z0-9]+", "-", f"{business_name}-{zone_label}".lower()).strip("-")
    cache_key = f"ig:search:{clean_key[:64]}"
    cached = cache.get_json(cache_key)
    if cached is not None:
        return cached.get("handle")

    api_key = os.getenv("SEARCH_API_KEY", "").strip()
    if not api_key:
        return None

    query = f'site:instagram.com "{business_name}" "{zone_label}"'
    handle: str | None = None
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                "https://google.serper.dev/search",
                headers={"X-API-KEY": api_key, "Content-Type": "application/json"},
                json={"q": query, "gl": "ve", "hl": "es", "num": 3},
            )
            if resp.status_code == 200:
                for item in resp.json().get("organic", []):
                    link = item.get("link", "")
                    match = IG_URL_HANDLE_RE.search(link)
                    if match:
                        cand = match.group(1).strip("./")
                        if cand.lower() not in {"p", "reel", "explore"}:
                            handle = cand
                            break
    except Exception:
        handle = None

    cache.set_json(cache_key, {"handle": handle})
    return handle


async def fetch_instagram_profile_and_posts(
    handle: str,
    cache: EnricherCache,
    max_posts: int = 8,
) -> dict[str, Any]:
    """Extrae bio, seguidores y últimos posts con instaloader respetando rate-limit y caché 30d."""
    clean_handle = handle.strip().lstrip("@").lower()
    cache_key = f"ig:profile:{clean_handle}"
    cached = cache.get_json(cache_key)
    if cached is not None:
        return {**cached, "from_cache": True}

    # Jitter anti-bloqueo (8s a 12s cuando se invoca en vivo fuera de caché)
    await asyncio.sleep(random.uniform(1.5, 3.0))

    def _sync_load() -> dict[str, Any]:
        import instaloader  # type: ignore

        loader = instaloader.Instaloader(
            download_pictures=False,
            download_videos=False,
            download_video_thumbnails=False,
            save_metadata=False,
            quiet=True,
            max_connection_attempts=2,
        )
        session_file = os.getenv("IG_SESSION_FILE", "").strip()
        ig_user = os.getenv("IG_USERNAME", "").strip()
        if session_file and ig_user and os.path.exists(session_file):
            loader.load_session_from_file(ig_user, session_file)

        profile = instaloader.Profile.from_username(loader.context, clean_handle)
        captions: list[str] = []
        media_photos: list[dict[str, Any]] = []
        media_videos: list[dict[str, Any]] = []
        for idx, post in enumerate(profile.get_posts()):
            if idx >= max_posts:
                break
            if post.caption:
                captions.append(post.caption[:500])
            post_url = f"https://www.instagram.com/p/{post.shortcode}/"
            thumb = getattr(post, "url", None)
            if isinstance(thumb, str) and thumb.startswith("http"):
                media_photos.append({
                    "url": thumb,
                    "category": "Instagram",
                    "source": "instagram",
                    "post_url": post_url,
                })
            if getattr(post, "is_video", False):
                video_src = getattr(post, "video_url", None)
                media_videos.append({
                    "url": video_src if isinstance(video_src, str) and video_src.startswith("http") else post_url,
                    "thumbnail_url": thumb if isinstance(thumb, str) and thumb.startswith("http") else None,
                    "title": (post.caption or "Video Instagram")[:80],
                    "source": "instagram",
                })

        return {
            "handle": clean_handle,
            "followers": int(profile.followers),
            "biography": profile.biography or "",
            "external_url": profile.external_url or "",
            "captions": captions,
            "media_photos": media_photos[:10],
            "media_videos": media_videos[:5],
        }

    try:
        data = await asyncio.to_thread(_sync_load)
        cache.set_json(cache_key, data)
        return {**data, "from_cache": False}
    except Exception as exc:
        return {
            "handle": clean_handle,
            "followers": None,
            "biography": "",
            "external_url": "",
            "captions": [],
            "media_photos": [],
            "media_videos": [],
            "ig_error": str(exc),
        }

# Fecha y hora: 2026-12-01 10:00:35-04:00 (America/Caracas)
"""Servicio FastAPI de enriquecimiento hiperlocal (Crawl4AI + Instaloader + Señales VE)."""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI
from pydantic import BaseModel, Field

from app.cache import EnricherCache
from app.crawlers.ig_instaloader import (
    discover_instagram_handle,
    fetch_instagram_profile_and_posts,
)
from app.crawlers.web_crawler import crawl_business_website
from app.extractors.signal_detector import calculate_lead_tier, extract_commercial_signals
from app.normalizers.phone_ve import is_whatsapp_mobile_ve, normalize_venezuelan_phone
from app.reviews_scraper import scrape_all_google_reviews

app = FastAPI(title="esmasbarato Geo-Scanner Enricher", version="1.0.0")
cache = EnricherCache()


class EnrichRequest(BaseModel):
    place_id: str | None = None
    name: str
    zone_label: str = "Catia"
    phone_raw: str | None = None
    website: str | None = None
    instagram_handle: str | None = None
    reviews_count: int = 0
    is_gbp_claimed: bool | None = None
    skip_live_ig: bool = False


class ScrapeReviewsRequest(BaseModel):
    place_url: str
    max_reviews: int = 150


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "geo-scanner-enricher", "tz": "America/Caracas"}


@app.post("/scrape-reviews")
async def scrape_reviews_endpoint(req: ScrapeReviewsRequest) -> dict[str, Any]:
    if not req.place_url.strip().startswith("http"):
        return {"ok": False, "reviews": [], "total_extracted": 0, "reason": "invalid_url"}
    return await scrape_all_google_reviews(req.place_url, req.max_reviews)


@app.post("/enrich")
async def enrich_business(req: EnrichRequest) -> dict[str, Any]:
    whatsapp_e164 = normalize_venezuelan_phone(req.phone_raw)
    whatsapp_verified = is_whatsapp_mobile_ve(whatsapp_e164)

    ig_handle = req.instagram_handle
    tiktok_url: str | None = None
    email: str | None = None
    keywords: list[str] = []
    promos: list[dict[str, str]] = []
    media_photos: list[dict[str, Any]] = []
    media_videos: list[dict[str, Any]] = []

    if req.website:
        web_data = await crawl_business_website(req.website, cache)
        ig_handle = ig_handle or web_data.get("instagram_handle")
        tiktok_url = web_data.get("tiktok_url")
        email = web_data.get("email")
        media_photos.extend(web_data.get("media_photos") or [])
        media_videos.extend(web_data.get("media_videos") or [])
        if web_data.get("whatsapp_from_web"):
            wa_web = normalize_venezuelan_phone(web_data["whatsapp_from_web"])
            if is_whatsapp_mobile_ve(wa_web):
                whatsapp_e164 = wa_web
                whatsapp_verified = True
        web_signals = extract_commercial_signals(web_data.get("markdown_excerpt", ""), source="website")
        keywords.extend(k for k in web_signals["keywords"] if k not in keywords)
        promos.extend(web_signals["promos"])

    if not ig_handle:
        ig_handle = await discover_instagram_handle(req.name, req.zone_label, cache)

    ig_followers: int | None = None
    if ig_handle and not req.skip_live_ig:
        ig_data = await fetch_instagram_profile_and_posts(ig_handle, cache)
        ig_followers = ig_data.get("followers")
        media_photos.extend(ig_data.get("media_photos") or [])
        media_videos.extend(ig_data.get("media_videos") or [])
        bio_signals = extract_commercial_signals(ig_data.get("biography", ""), source="bio")
        keywords.extend(k for k in bio_signals["keywords"] if k not in keywords)
        promos.extend(bio_signals["promos"])
        for caption in ig_data.get("captions", []):
            post_signals = extract_commercial_signals(caption, source="post")
            keywords.extend(k for k in post_signals["keywords"] if k not in keywords)
            promos.extend(post_signals["promos"])

    if tiktok_url:
        media_videos.append({"url": tiktok_url, "title": "Perfil TikTok", "source": "tiktok"})

    scoring = calculate_lead_tier(
        instagram_followers=ig_followers,
        reviews_count=req.reviews_count,
        detected_promos_count=len(promos),
        website=req.website,
        has_valid_whatsapp=whatsapp_verified,
        detected_keywords=keywords,
        is_gbp_claimed=req.is_gbp_claimed,
    )

    return {
        "whatsapp_e164": whatsapp_e164 or None,
        "whatsapp_verified": whatsapp_verified,
        "email": email,
        "instagram_handle": ig_handle,
        "instagram_followers": ig_followers,
        "tiktok_url": tiktok_url,
        "detected_keywords": keywords,
        "detected_promos": promos[:8],
        "media_photos": media_photos[:15],
        "media_videos": media_videos[:6],
        "lead_tier": scoring["lead_tier"],
        "lead_score": scoring["lead_score"],
    }

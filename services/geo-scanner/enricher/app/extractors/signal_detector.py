# Fecha y hora: 2026-12-01 10:00:35-04:00 (America/Caracas)
"""Diccionario de Señales Comerciales (Venezuela) y Clasificador Lead Scoring (Tier A/B/C)."""

from __future__ import annotations

import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlparse

CARACAS_TZ = timezone(timedelta(hours=-4))

AGGREGATOR_HOSTS = (
    "linktr.ee",
    "bio.link",
    "beacons.ai",
    "taplink.cc",
    "wa.me",
    "api.whatsapp.com",
    "instagram.com",
    "www.instagram.com",
    "tiktok.com",
    "www.tiktok.com",
    "facebook.com",
    "www.facebook.com",
)

SIGNAL_PATTERNS: list[tuple[str, str, re.Pattern[str]]] = [
    # Pagos
    ("payment", "cashea", re.compile(r"\bcashea\b", re.I)),
    ("payment", "krece", re.compile(r"\bkrece\b", re.I)),
    ("payment", "pago-movil", re.compile(r"\bpago\s*movil\b", re.I)),
    ("payment", "zelle", re.compile(r"\bzelle\b", re.I)),
    ("payment", "binance", re.compile(r"\b(binance|usdt)\b", re.I)),
    ("payment", "bcv", re.compile(r"\b(tasa\s*)?bcv\b", re.I)),
    ("payment", "divisas", re.compile(r"\b(divisas|efectivo\s*\$|dolares)\b", re.I)),
    ("payment", "punto", re.compile(r"\bpunto(\s+de\s+venta)?\b", re.I)),
    # Servicios
    ("service", "delivery", re.compile(r"\b(delivery|motorizado)\b", re.I)),
    ("service", "envios", re.compile(r"\benvios?\b", re.I)),
    ("service", "pick-up", re.compile(r"\b(pick\s*-?\s*up|retiro\s+en\s+tienda)\b", re.I)),
    ("service", "24-horas", re.compile(r"\b(24\s*horas|24h|24/7)\b", re.I)),
    ("service", "mayor-y-detal", re.compile(r"\b(mayor\s+y\s+detal|al\s+mayor|por\s+mayor)\b", re.I)),
    # Promociones
    ("promo", "2x1", re.compile(r"\b2\s*x\s*1\b", re.I)),
    ("promo", "3x2", re.compile(r"\b3\s*x\s*2\b", re.I)),
    ("promo", "combo", re.compile(r"\bcombos?\b", re.I)),
    ("promo", "oferta", re.compile(r"\bofertas?\b", re.I)),
    ("promo", "promo", re.compile(r"\bpromos?(cion(es)?)?\b", re.I)),
    ("promo", "descuento", re.compile(r"\bdescuentos?\b", re.I)),
    ("promo", "porcentaje", re.compile(r"(-\s*\d{1,2}\s*%|\b\d{1,2}\s*%\s*(off|desc|descuento|menos))", re.I)),
    ("promo", "gratis", re.compile(r"\bgratis\b", re.I)),
    ("promo", "regalo", re.compile(r"\b(regalos?|obsequios?)\b", re.I)),
]


def strip_accents(value: str) -> str:
    nfkd = unicodedata.normalize("NFKD", value)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def has_own_website(url: str | None) -> bool:
    """Devuelve True solo si el comercio posee dominio propio (excluye Linktree/IG/WA)."""
    if not url or not url.strip():
        return False
    candidate = url.strip()
    if "://" not in candidate:
        candidate = f"https://{candidate}"
    try:
        parsed = urlparse(candidate)
        host = (parsed.hostname or "").lower().strip(".")
        if not host or "." not in host:
            return False
        for agg in AGGREGATOR_HOSTS:
            if host == agg or host.endswith(f".{agg}"):
                return False
        return True
    except ValueError:
        return False


def extract_commercial_signals(
    text: str | None,
    source: str = "bio",
    captured_at: str | None = None,
) -> dict[str, Any]:
    """Extrae keywords canónicas y snippets de promociones desde bio, web o posts."""
    if not text or not text.strip():
        return {"keywords": [], "promos": []}

    clean = strip_accents(text)
    ts = captured_at or datetime.now(CARACAS_TZ).isoformat(timespec="seconds")
    keywords: list[str] = []
    promos: list[dict[str, str]] = []

    for group, canonical, pattern in SIGNAL_PATTERNS:
        match = pattern.search(clean)
        if not match:
            continue
        if canonical not in keywords:
            keywords.append(canonical)
        if group == "promo":
            start = max(0, match.start() - 28)
            end = min(len(text), match.end() + 42)
            snippet = re.sub(r"\s+", " ", text[start:end]).strip()
            promos.append(
                {
                    "keyword": canonical,
                    "snippet": snippet[:120],
                    "source": source,
                    "captured_at": ts,
                }
            )

    return {"keywords": keywords, "promos": promos}


def calculate_lead_tier(
    *,
    instagram_followers: int | None = None,
    reviews_count: int = 0,
    detected_promos_count: int = 0,
    website: str | None = None,
    has_valid_whatsapp: bool = False,
    detected_keywords: list[str] | None = None,
    is_gbp_claimed: bool | None = None,
) -> dict[str, Any]:
    """Clasifica el prospecto en Tier A / B / C y calcula puntaje 0..100."""
    followers = instagram_followers or 0
    own_web = has_own_website(website)
    kws = set(detected_keywords or [])

    if followers > 10_000 or reviews_count > 100:
        tier = "A"
    elif (1_000 <= followers <= 10_000) or (detected_promos_count > 0 and not own_web):
        tier = "B"
    else:
        tier = "C"

    score = 0
    if has_valid_whatsapp:
        score += 25
    if followers > 0:
        score += 20 if followers >= 1_000 else 10
    if kws & {"cashea", "krece", "pago-movil", "binance", "zelle"}:
        score += 15
    if detected_promos_count > 0:
        score += 15
    if reviews_count >= 20:
        score += 15
    elif reviews_count > 0:
        score += 8
    if is_gbp_claimed is False:
        score += 10  # Oportunidad directa de reclamo Google Business + vitrina

    return {"lead_tier": tier, "lead_score": min(100, score)}

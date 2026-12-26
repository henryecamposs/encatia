# Fecha y hora: 2026-12-26 12:42:00-04:00 (America/Caracas)
"""Extractor Playwright de todas las reseñas de Google Maps para un comercio."""

from __future__ import annotations

import asyncio
import re
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from playwright.async_api import async_playwright


def _ensure_es_lang(url: str) -> str:
    parsed = urlparse(url.strip())
    params = dict(parse_qsl(parsed.query, keep_blank_values=True))
    if "hl" not in params:
        params["hl"] = "es"
    new_query = urlencode(params)
    return urlunparse(parsed._replace(query=new_query))


def _upgrade_google_photo_url(raw_url: str) -> str:
    clean = raw_url.strip()
    if not clean.startswith("http"):
        return clean
    if "googleusercontent.com" in clean:
        return re.sub(r"=(?:w\d+-h\d+(?:-[a-z-]+)?|s\d+(?:-[a-z-]+)?)$", "=w1280-h960-no", clean, flags=re.I)
    return clean


async def scrape_all_google_reviews(place_url: str, max_reviews: int = 150) -> dict[str, Any]:
    target_url = _ensure_es_lang(place_url)
    max_target = max(10, min(300, int(max_reviews or 150)))

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=[
                "--no-sandbox",
                "--disable-dev-shm-usage",
                "--disable-blink-features=AutomationControlled",
                "--disable-gpu",
            ],
        )
        try:
            context = await browser.new_context(
                locale="es-VE",
                viewport={"width": 1280, "height": 900},
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/128.0.0.0 Safari/537.36"
                ),
            )
            page = await context.new_page()
            await page.goto(target_url, wait_until="domcontentloaded", timeout=25_000)

            # Aceptar consentimiento si aparece
            for consent_sel in [
                'button:has-text("Aceptar todo")',
                'button:has-text("Accept all")',
                'form[action*="consent"] button',
            ]:
                try:
                    btn = page.locator(consent_sel).first
                    if await btn.is_visible(timeout=1500):
                        await btn.click(timeout=2000)
                        await page.wait_for_timeout(1000)
                        break
                except Exception:
                    pass

            # Esperar a que cargue la ficha del lugar o el listado
            await page.wait_for_timeout(2000)

            # Si abrió una lista de búsqueda en lugar del lugar directo, hacer clic en el primer resultado
            try:
                first_result = page.locator('a.hfpxzc').first
                if await first_result.is_visible(timeout=1500):
                    await first_result.click(timeout=3000)
                    await page.wait_for_timeout(2000)
            except Exception:
                pass

            # Hacer clic en la pestaña "Opiniones" / "Reseñas" / "Reviews"
            tab_clicked = False
            for tab_sel in [
                'button[role="tab"]:has-text("Opiniones")',
                'button[role="tab"]:has-text("Reseñas")',
                'button[role="tab"]:has-text("Reviews")',
                'button[aria-label*="Opiniones"]',
                'button[aria-label*="Reviews"]',
            ]:
                try:
                    tab = page.locator(tab_sel).first
                    if await tab.is_visible(timeout=2500):
                        await tab.click(timeout=3000)
                        tab_clicked = True
                        break
                except Exception:
                    pass

            if not tab_clicked:
                return {"ok": False, "reviews": [], "total_extracted": 0, "reason": "reviews_tab_not_found"}

            await page.wait_for_timeout(1800)

            # Scroll progresivo hasta alcanzar max_target o agotar reseñas
            prev_count = 0
            stagnant_rounds = 0
            for _ in range(32):
                current_count = await page.locator("div[data-review-id]").count()
                if current_count >= max_target:
                    break
                if current_count == prev_count:
                    stagnant_rounds += 1
                    if stagnant_rounds >= 3:
                        break
                else:
                    stagnant_rounds = 0
                    prev_count = current_count

                await page.evaluate(
                    """() => {
                        const cards = document.querySelectorAll('div[data-review-id]');
                        if (cards.length > 0) {
                            cards[cards.length - 1].scrollIntoView({ behavior: 'instant', block: 'end' });
                        }
                        const containers = document.querySelectorAll('div.m6QErb.DxyBCb.kA9KIf.dS8AEf, div.m6QErb.DxyBCb');
                        containers.forEach((el) => {
                            if (el.scrollHeight > el.clientHeight) {
                                el.scrollTop = el.scrollHeight;
                            }
                        });
                    }"""
                )
                await page.wait_for_timeout(850)

            # Expandir comentarios largos ("Más" / "More")
            try:
                more_buttons = page.locator('button.w8nwRe')
                more_count = min(await more_buttons.count(), 80)
                for idx in range(more_count):
                    try:
                        await more_buttons.nth(idx).click(timeout=400)
                    except Exception:
                        pass
            except Exception:
                pass

            raw_reviews = await page.evaluate(
                """(limit) => {
                    const cards = Array.from(document.querySelectorAll('div[data-review-id]'));
                    const seen = new Set();
                    const out = [];
                    for (const card of cards) {
                        const reviewId = (card.getAttribute('data-review-id') || '').trim();
                        if (reviewId && seen.has(reviewId)) continue;
                        if (reviewId) seen.add(reviewId);

                        const authorEl = card.querySelector('.d4r55');
                        const authorName = (authorEl?.textContent || '').trim();
                        if (!authorName) continue;

                        const avatarEl = card.querySelector('img.NBa7we');
                        const avatarUrl = (avatarEl?.getAttribute('src') || '').trim();

                        const starsEl = card.querySelector('span.kvMYJc');
                        const starsLabel = starsEl?.getAttribute('aria-label') || '';
                        const ratingMatch = starsLabel.match(/([1-5])/);
                        const rating = ratingMatch ? Number(ratingMatch[1]) : 5;

                        const timeEl = card.querySelector('span.rsqaWe');
                        const relativeTime = (timeEl?.textContent || '').trim();

                        const commentEl = card.querySelector('div.MyEned span.wiI7pd, span.wiI7pd');
                        const comment = (commentEl?.textContent || '').trim();

                        const ownerEl = card.querySelector('.CDe7pd .wiI7pd');
                        const ownerReply = (ownerEl?.textContent || '').trim();

                        const imgEls = Array.from(card.querySelectorAll('button.Tya61d'));
                        const images = imgEls
                            .map((btn) => {
                                const bg = btn.style?.backgroundImage || '';
                                const m = bg.match(/url\\(["']?(https?:[^"')]+)["']?\\)/i);
                                return m ? m[1] : '';
                            })
                            .filter(Boolean);

                        out.push({
                            review_id: reviewId || undefined,
                            author_name: authorName,
                            author_avatar_url: avatarUrl || undefined,
                            rating,
                            comment,
                            relative_time: relativeTime || undefined,
                            owner_reply: ownerReply || undefined,
                            images: images.length > 0 ? images : undefined,
                            source: 'google_business',
                        });
                        if (out.length >= limit) break;
                    }
                    return out;
                }""",
                max_target,
            )

            cleaned: list[dict[str, Any]] = []
            for r in raw_reviews:
                if r.get("images"):
                    r["images"] = [_upgrade_google_photo_url(u) for u in r["images"][:6]]
                cleaned.append({k: v for k, v in r.items() if v is not None})

            return {
                "ok": True,
                "reviews": cleaned,
                "total_extracted": len(cleaned),
            }
        finally:
            await asyncio.sleep(0)
            await browser.close()

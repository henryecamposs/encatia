# Fecha y hora: 2026-12-01 10:00:35-04:00 (America/Caracas)
"""Suite unitaria del Enricher Python (teléfonos VE, señales comerciales y Lead Scoring)."""

from __future__ import annotations

import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.crawlers.web_crawler import parse_social_links_from_text
from app.extractors.signal_detector import (
    calculate_lead_tier,
    extract_commercial_signals,
    has_own_website,
)
from app.normalizers.phone_ve import is_whatsapp_mobile_ve, normalize_venezuelan_phone


class EnricherCoreTests(unittest.TestCase):
    def test_phone_normalization_and_mobile_validation(self) -> None:
        self.assertEqual(normalize_venezuelan_phone("0414-123.45.67"), "584141234567")
        self.assertEqual(normalize_venezuelan_phone("+58 0412 555 0000"), "584125550000")
        self.assertEqual(normalize_venezuelan_phone("4249998877"), "584249998877")
        self.assertTrue(is_whatsapp_mobile_ve("584141234567"))
        self.assertFalse(is_whatsapp_mobile_ve("582128701122"))

    def test_venezuela_signal_extraction(self) -> None:
        bio = "Aceptamos Cashea, Pago Móvil a tasa BCV y Binance. Delivery gratis y promo 2x1 hoy -20% descuento!"
        res = extract_commercial_signals(bio, source="bio")
        for expected in ("cashea", "pago-movil", "bcv", "binance", "delivery", "2x1", "promo", "descuento", "gratis"):
            self.assertIn(expected, res["keywords"])
        self.assertGreaterEqual(len(res["promos"]), 3)

    def test_lead_tier_classification_and_linktree_handling(self) -> None:
        self.assertFalse(has_own_website("https://linktr.ee/zapateriacatia"))
        self.assertTrue(has_own_website("https://ferreteriacatia.com.ve"))

        tier_a = calculate_lead_tier(instagram_followers=14500, reviews_count=30)
        self.assertEqual(tier_a["lead_tier"], "A")

        tier_b_linktree = calculate_lead_tier(
            instagram_followers=600,
            reviews_count=12,
            detected_promos_count=2,
            website="https://linktr.ee/zapateriacatia",
            has_valid_whatsapp=True,
        )
        self.assertEqual(tier_b_linktree["lead_tier"], "B")

        tier_c = calculate_lead_tier(
            instagram_followers=120,
            reviews_count=4,
            detected_promos_count=0,
            website=None,
            is_gbp_claimed=False,
        )
        self.assertEqual(tier_c["lead_tier"], "C")

    def test_social_link_parser_from_web_content(self) -> None:
        html = """
        <a href="https://www.instagram.com/repuestos_catia24/">IG</a>
        <a href="https://www.tiktok.com/@repuestoscatia">TikTok</a>
        <a href="https://wa.me/584127776655">WhatsApp</a>
        Contacto: ventas@repuestoscatia.com
        """
        parsed = parse_social_links_from_text(html)
        self.assertEqual(parsed["instagram_handle"], "repuestos_catia24")
        self.assertEqual(parsed["tiktok_url"], "https://www.tiktok.com/@repuestoscatia")
        self.assertEqual(parsed["whatsapp_from_web"], "584127776655")
        self.assertEqual(parsed["email"], "ventas@repuestoscatia.com")


if __name__ == "__main__":
    unittest.main()

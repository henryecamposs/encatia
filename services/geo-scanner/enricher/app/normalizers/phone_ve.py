# Fecha y hora: 2026-12-01 10:00:35-04:00 (America/Caracas)
"""Normalización determinística de teléfonos venezolanos (E.164 limpio 584XXXXXXXXX)."""

from __future__ import annotations

import re

MOBILE_PREFIXES_VE = ("412", "414", "424", "416", "426")


def normalize_venezuelan_phone(raw: str | None) -> str:
    """Convierte cualquier teléfono venezolano sucio al formato 58XXXXXXXXXX."""
    if not raw:
        return ""
    digits = re.sub(r"\D", "", raw)
    if not digits:
        return ""

    if digits.startswith("58") and len(digits) == 12:
        return digits
    if digits.startswith("580") and len(digits) == 13:
        return f"58{digits[3:]}"
    if digits.startswith("0") and len(digits) == 11:
        return f"58{digits[1:]}"
    if len(digits) == 10 and (digits.startswith("4") or digits.startswith("2")):
        return f"58{digits}"
    return digits


def is_whatsapp_mobile_ve(normalized: str | None) -> bool:
    """Valida si el teléfono 58XXXXXXXXXX pertenece a una operadora móvil venezolana."""
    if not normalized or len(normalized) != 12 or not normalized.startswith("58"):
        return False
    return normalized[2:5] in MOBILE_PREFIXES_VE

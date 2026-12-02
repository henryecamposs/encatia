# Fecha y hora: 2026-12-01 10:00:35-04:00 (America/Caracas)
"""Caché Redis con TTL de 30 días (fallback en memoria cuando Redis no está activo)."""

from __future__ import annotations

import json
import os
import time
from typing import Any

DEFAULT_TTL_SECONDS = int(os.getenv("CACHE_TTL_SECONDS", "2592000"))  # 30 días


class EnricherCache:
    def __init__(self, redis_url: str | None = None) -> None:
        self._memory: dict[str, tuple[float, str]] = {}
        self._redis = None
        url = redis_url or os.getenv("REDIS_URL")
        if url:
            try:
                import redis  # type: ignore

                client = redis.Redis.from_url(url, decode_responses=True, socket_connect_timeout=1.5)
                client.ping()
                self._redis = client
            except Exception:
                self._redis = None

    def get_json(self, key: str) -> dict[str, Any] | None:
        if self._redis is not None:
            raw = self._redis.get(key)
            return json.loads(raw) if raw else None

        entry = self._memory.get(key)
        if not entry:
            return None
        expires_at, payload = entry
        if time.time() > expires_at:
            self._memory.pop(key, None)
            return None
        return json.loads(payload)

    def set_json(self, key: str, value: dict[str, Any], ttl_seconds: int = DEFAULT_TTL_SECONDS) -> None:
        raw = json.dumps(value, ensure_ascii=False)
        if self._redis is not None:
            self._redis.setex(key, ttl_seconds, raw)
            return
        self._memory[key] = (time.time() + ttl_seconds, raw)

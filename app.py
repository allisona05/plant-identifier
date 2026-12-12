"""Локальный Python-сервер сайта и JSON API базы растений.

Запуск: python app.py
Сайт:   http://127.0.0.1:8000
API:    http://127.0.0.1:8000/api/plants
"""

from __future__ import annotations

import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from scripts.build_data import build


ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
PLANTS = build()


def contains(value: object, needle: str) -> bool:
    return needle.casefold() in str(value or "").casefold()


def filter_plants(query: dict[str, list[str]]) -> list[dict[str, str]]:
    """Фильтрует растения по параметрам API."""
    search = query.get("search", [""])[0].strip()
    fields = {
        "lifeForm": query.get("lifeForm", [""])[0].strip(),
        "fruitType": query.get("fruitType", [""])[0].strip(),
        "fruitColor": query.get("fruitColor", [""])[0].strip(),
        "habitat": query.get("habitat", [""])[0].strip(),
    }

    result = []
    for plant in PLANTS:
        if search and not contains(" ".join(map(str, plant.values())), search):
            continue
        if any(value and not contains(plant.get(key), value) for key, value in fields.items()):
            continue
        result.append(plant)
    return result


class PlantHandler(SimpleHTTPRequestHandler):
    """Раздаёт интерфейс и endpoint /api/plants."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def do_GET(self) -> None:  # noqa: N802 — имя определено стандартной библиотекой
        parsed = urlparse(self.path)
        if parsed.path == "/api/plants":
            payload = json.dumps(filter_plants(parse_qs(parsed.query)), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 8000), PlantHandler)
    print("Сайт запущен: http://127.0.0.1:8000")
    print("API растений: http://127.0.0.1:8000/api/plants")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()


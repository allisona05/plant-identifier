"""Преобразование онтологии Protégé (Turtle/OWL) в данные сайта.

Скрипт использует только стандартную библиотеку Python. Он находит экземпляры
классов Plant и PlantFeature, связывает их через hasFeature и сохраняет единый
массив растений в dist/data.js и dist/plants.json.
"""

from __future__ import annotations

import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TTL_PATH = ROOT.parent / "outputs" / "opredelitel-rasteniy.ttl"
DIST = ROOT / "dist"

ENTITY_RE = re.compile(
    r"^:([A-Za-z0-9_]+)\s+a\s+owl:NamedIndividual,\s*:(PlantFeature|Plant)\s*;"
    r"(.*?)(?=^:[A-Za-z0-9_]+\s+a\s+owl:NamedIndividual|\Z)",
    re.MULTILINE | re.DOTALL,
)
PROPERTY_RE = re.compile(r':([A-Za-z][A-Za-z0-9_]*)\s+"((?:[^"\\]|\\.)*)"')
FEATURE_LINK_RE = re.compile(r":hasFeature\s+:([A-Za-z0-9_]+)")
FRUIT_COLOR_RE = re.compile(r':([A-Za-z0-9_]+)\s+:fruitColor\s+"([^"]+)"\s*\.')


def read_properties(block: str) -> dict[str, str]:
    """Возвращает строковые свойства одной сущности Turtle."""
    result: dict[str, str] = {}
    for key, value in PROPERTY_RE.findall(block):
        result[key] = value.replace(r'\"', '"').replace(r"\n", "\n").replace(r"\\", "\\")
    return result


def load_plants(ttl_path: Path = TTL_PATH) -> list[dict[str, str]]:
    """Читает онтологию и формирует карточки растений."""
    ttl = ttl_path.read_text(encoding="utf-8")
    plants: list[dict[str, str]] = []
    features: dict[str, dict[str, str]] = {}

    for entity_id, entity_type, body in ENTITY_RE.findall(ttl):
        props = read_properties(body)
        if entity_type == "PlantFeature":
            features[entity_id] = props
            continue

        feature_match = FEATURE_LINK_RE.search(body)
        if props.get("plantName") and feature_match:
            plants.append(
                {
                    "id": entity_id,
                    "featureId": feature_match.group(1),
                    "name": props["plantName"],
                    "scientificName": props.get("plantKind", ""),
                }
            )

    # Цвет плода записан отдельными RDF-утверждениями и присоединяется по IRI.
    for feature_id, color in FRUIT_COLOR_RE.findall(ttl):
        features.setdefault(feature_id, {})["fruitColor"] = color

    result = [{**plant, **features.get(plant["featureId"], {})} for plant in plants]
    result.sort(key=lambda plant: plant["name"])
    return result


def build() -> list[dict[str, str]]:
    """Создаёт статические файлы данных для браузера."""
    plants = load_plants()
    DIST.mkdir(parents=True, exist_ok=True)
    json_text = json.dumps(plants, ensure_ascii=False, indent=2)
    (DIST / "plants.json").write_text(json_text + "\n", encoding="utf-8")
    (DIST / "data.js").write_text(f"window.PLANTS = {json_text};\n", encoding="utf-8")
    return plants


if __name__ == "__main__":
    built = build()
    colors = sum(bool(plant.get("fruitColor")) for plant in built)
    print(f"Создано {len(built)} карточек растений; цветов плодов: {colors}.")


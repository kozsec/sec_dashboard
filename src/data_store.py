from __future__ import annotations

import json
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
RETENTION_DAYS = 30
JST = ZoneInfo("Asia/Tokyo")

COLLECTION_FILES = {
    "feed": "feed.json",
    "articles": "articles.json",
    "vulnerabilities": "vulnerabilities.json",
}


def _path(collection: str) -> Path:
    if collection not in COLLECTION_FILES:
        raise ValueError(f"Unknown data collection: {collection}")
    return DATA_DIR / COLLECTION_FILES[collection]


def load_records(collection: str) -> list[dict]:
    path = _path(collection)
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8") as file:
        records = json.load(file)
    if not isinstance(records, list):
        raise ValueError(f"Expected a JSON array: {path}")
    return [item for item in records if isinstance(item, dict)]


def _record_date(record: dict):
    value = record.get("last_update") or record.get("date") or record.get("published")
    if not value:
        return None
    try:
        return datetime.strptime(str(value)[:10].replace("/", "-"), "%Y-%m-%d").date()
    except ValueError:
        return None


def _normalize(records: list[dict], collection: str, today: date | None = None):
    cutoff = (today or datetime.now(JST).date()) - timedelta(days=RETENTION_DAYS)
    ordered = sorted(
        records,
        key=lambda item: (
            str(item.get("last_update") or item.get("date") or item.get("published") or ""),
            str(item.get("time") or ""),
        ),
        reverse=True,
    )
    result = []
    seen = set()
    for record in ordered:
        record_date = _record_date(record)
        if record_date is not None and record_date <= cutoff:
            continue
        identity = record.get("cve") if collection == "vulnerabilities" else record.get("url")
        if identity:
            if identity in seen:
                continue
            seen.add(identity)
        result.append(record)
    return result


def _write_records(collection: str, records: list[dict]):
    path = _path(collection)
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    with temporary.open("w", encoding="utf-8") as file:
        json.dump(records, file, ensure_ascii=False, indent=2)
        file.write("\n")
    temporary.replace(path)


def save_records(collection: str, records: list[dict]):
    normalized = _normalize(records, collection)
    _write_records(collection, normalized)
    return len(normalized)


def append_records(collection: str, records: list[dict]) -> int:
    existing = load_records(collection)
    before = {
        (item.get("cve") if collection == "vulnerabilities" else item.get("url"))
        for item in existing
    }
    merged = existing + [item for item in records if isinstance(item, dict)]
    normalized = _normalize(merged, collection)
    _write_records(collection, normalized)
    after = {
        (item.get("cve") if collection == "vulnerabilities" else item.get("url"))
        for item in normalized
    }
    return len({value for value in after - before if value})


def cleanup_old_data(today: date | None = None):
    for collection in COLLECTION_FILES:
        records = load_records(collection)
        normalized = _normalize(records, collection, today)
        if normalized != records:
            _write_records(collection, normalized)


def migrate_legacy_data(today: date | None = None):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    migrations = (("feed", "feed_*.json"), ("articles", "other_*.json"))
    pending_deletions = []

    for collection, pattern in migrations:
        merged = load_records(collection)
        legacy_files = sorted(DATA_DIR.glob(pattern))
        for path in legacy_files:
            with path.open("r", encoding="utf-8") as file:
                records = json.load(file)
            if not isinstance(records, list):
                raise ValueError(f"Expected a JSON array: {path}")
            merged.extend(item for item in records if isinstance(item, dict))
            pending_deletions.append(path)

        if legacy_files or not _path(collection).exists():
            _write_records(collection, _normalize(merged, collection, today))

    cleanup_old_data(today)

    # Remove old files only after both consolidated collections were saved.
    for path in pending_deletions:
        path.unlink()

    return len(pending_deletions)

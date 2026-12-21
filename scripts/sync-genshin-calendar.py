#!/usr/bin/env python3
"""Build a static Genshin Impact calendar JSON file for AurumAscend.

Primary structured data: GenshinDrop Open Data.
Secondary calendar/news source: the community-maintained HoYoverse API mirror,
which reads HoYoLAB/HoYoverse data. Official article URLs are retained in the
published JSON whenever the upstream response provides them.
Only GitHub Actions writes the generated file; GitHub Pages serves it statically.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "genshin-calendar.json"
USER_AGENT = "AurumAscend-GenshinCalendar/1.0 (+https://github.com/aurumhell/AurumAscend)"
GENDROP_EVENTS = "https://tools.genshindrop.io/data/events/genshin"
GENDROP_BANNERS = "https://tools.genshindrop.io/data/banners/genshin"
ENNEAD_CALENDAR = "https://api.ennead.cc/mihoyo/genshin/calendar?lang=ru-ru"
ENNEAD_NEWS = "https://api.ennead.cc/mihoyo/genshin/news/{category}?lang=ru-ru"

GLOBAL_SOURCES = [
    {
        "name": "HoYoLAB — официальные объявления",
        "url": "https://www.hoyolab.com/official/2/notices",
        "kind": "official",
    },
    {
        "name": "GenshinDrop — открытые данные",
        "url": "https://tools.genshindrop.io/data",
        "kind": "community",
    },
    {
        "name": "HoYoverse API — описание календарного агрегатора",
        "url": "https://github.com/torikushiii/hoyoverse-api",
        "kind": "community",
    },
]


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def fetch_json(url: str, attempts: int = 2) -> Any:
    last_error: Exception | None = None
    for attempt in range(attempts):
        try:
            request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
            with urlopen(request, timeout=25) as response:
                if response.status < 200 or response.status >= 300:
                    raise RuntimeError(f"HTTP {response.status} for {url}")
                payload = response.read()
            if len(payload) > 12_000_000:
                raise RuntimeError(f"Response is unexpectedly large: {url}")
            return json.loads(payload.decode("utf-8"))
        except (HTTPError, URLError, TimeoutError, ValueError, RuntimeError) as error:
            last_error = error
            if attempt + 1 < attempts:
                time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"Unable to fetch {url}: {last_error}")


def pick(record: dict[str, Any], *keys: str) -> Any:
    for key in keys:
        value = record.get(key)
        if value is not None and value != "" and value != []:
            return value
    return None


def as_list(payload: Any, *keys: str) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return [item for item in payload if isinstance(item, dict)]
    if not isinstance(payload, dict):
        return []
    for key in keys:
        value = payload.get(key)
        if isinstance(value, list):
            return [item for item in value if isinstance(item, dict)]
    for key in ("data", "result", "payload"):
        nested = payload.get(key)
        if isinstance(nested, (dict, list)):
            result = as_list(nested, *keys, "items", "list", "results")
            if result:
                return result
    return []


def to_iso(value: Any) -> str | None:
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        number = float(value)
        if number > 10_000_000_000:
            number /= 1000
        try:
            return datetime.fromtimestamp(number, timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        except (OverflowError, OSError, ValueError):
            return None
    text = str(value).strip()
    if not text:
        return None
    if re.fullmatch(r"\d{10,13}", text):
        try:
            number = int(text)
            if len(text) == 13:
                number /= 1000
            return datetime.fromtimestamp(number, timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        except (OverflowError, OSError, ValueError):
            return None
    try:
        normalized = text.replace("Z", "+00:00")
        parsed = datetime.fromisoformat(normalized)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    except ValueError:
        return None


def safe_url(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    candidate = value.strip()
    return candidate if candidate.startswith(("https://", "http://")) else None


def participant_list(value: Any) -> list[dict[str, Any]]:
    if not isinstance(value, list):
        return []
    result = []
    for item in value:
        if isinstance(item, str):
            result.append({"name": item})
        elif isinstance(item, dict):
            name = pick(item, "name", "title", "full_name", "display_name")
            if name:
                participant = {"name": str(name)}
                icon = safe_url(pick(item, "icon", "image", "icon_url", "image_url"))
                if icon:
                    participant["icon"] = icon
                rarity = pick(item, "rarity", "star")
                if rarity is not None:
                    participant["rarity"] = str(rarity).replace("★", "")
                result.append(participant)
    return result


def normalise_item(record: dict[str, Any], kind: str, source_name: str, source_url: str,
                   source_kind: str = "community") -> dict[str, Any] | None:
    name = pick(record, "name", "title", "event_name", "banner_name", "challenge_name", "display_name")
    if not name:
        return None
    name = str(name).strip()
    if not name:
        return None

    identifier = pick(record, "id", "event_id", "banner_id", "post_id", "ann_id")
    if identifier is None:
        identifier = hashlib.sha1((kind + "|" + name).encode("utf-8")).hexdigest()[:14]

    result: dict[str, Any] = {
        "id": str(identifier),
        "kind": kind,
        "name": name,
        "sourceName": source_name,
        "sources": [],
    }

    description = pick(record, "description", "desc", "summary", "content")
    if description:
        result["description"] = re.sub(r"\s+", " ", str(description)).strip()[:700]

    image = safe_url(pick(record, "image_url", "image", "banner", "cover", "cover_url", "icon_url"))
    if image:
        result["imageUrl"] = image

    start = to_iso(pick(record, "start_time", "start", "startTime", "start_at", "start_date", "startDate", "begin_time"))
    end = to_iso(pick(record, "end_time", "end", "endTime", "end_at", "end_date", "endDate", "finish_time"))
    if start:
        result["startTime"] = start
    if end:
        result["endTime"] = end

    published = to_iso(pick(record, "created_at", "published_at", "publish_time", "time"))
    if published:
        result["publishedAt"] = published

    version = pick(record, "version", "version_name", "game_version")
    if version:
        result["version"] = str(version)

    type_name = pick(record, "type_name", "event_type", "type", "category")
    if type_name:
        result["typeName"] = str(type_name)

    characters = participant_list(pick(record, "characters", "featured_characters", "featured"))
    weapons = participant_list(pick(record, "weapons", "featured_weapons"))
    if characters:
        result["characters"] = characters
    if weapons:
        result["weapons"] = weapons

    rewards = pick(record, "rewards", "reward_list")
    if isinstance(rewards, list):
        result["rewards"] = []
        for reward in rewards[:8]:
            if isinstance(reward, str):
                result["rewards"].append(reward)
            elif isinstance(reward, dict):
                reward_name = pick(reward, "name", "title")
                if reward_name:
                    entry = {"name": str(reward_name)}
                    amount = pick(reward, "amount", "count", "quantity")
                    if amount is not None:
                        entry["amount"] = amount
                    result["rewards"].append(entry)

    item_url = safe_url(pick(record, "url", "source_url", "link", "article_url"))
    resolved_url = item_url or source_url
    resolved_kind = "official" if resolved_url and any(host in resolved_url for host in ("hoyolab.com", "hoyoverse.com", "genshin.hoyoverse.com")) else source_kind
    result["sources"].append({"name": source_name, "url": resolved_url, "kind": resolved_kind})
    return result


def merge_items(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    merged: dict[str, dict[str, Any]] = {}
    for item in items:
        key_name = re.sub(r"[^a-z0-9а-я]+", " ", item.get("name", "").lower()).strip()
        key = "|".join((item.get("kind", ""), key_name, item.get("startTime", "")))
        if key not in merged:
            merged[key] = item
            continue
        target = merged[key]
        for field in ("description", "imageUrl", "startTime", "endTime", "version", "typeName", "characters", "weapons", "rewards", "publishedAt"):
            if not target.get(field) and item.get(field):
                target[field] = item[field]
        existing_sources = target.setdefault("sources", [])
        for source in item.get("sources", []):
            if source not in existing_sources:
                existing_sources.append(source)
    result = list(merged.values())
    result.sort(key=lambda item: item.get("startTime") or item.get("publishedAt") or "9999")
    return result


def main() -> int:
    previous = {}
    if OUTPUT.exists():
        try:
            previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            previous = {}

    event_items: list[dict[str, Any]] = []
    challenge_items: list[dict[str, Any]] = []
    banner_items: list[dict[str, Any]] = []
    news_items: list[dict[str, Any]] = []
    source_checks: list[dict[str, Any]] = []
    calendar_sources_ok = 0

    try:
        payload = fetch_json(GENDROP_EVENTS)
        calendar_sources_ok += 1
        raw_events = as_list(payload, "events")
        raw_challenges = as_list(payload, "challenges")
        event_items.extend(filter(None, (normalise_item(item, "event", "GenshinDrop", GENDROP_EVENTS) for item in raw_events)))
        challenge_items.extend(filter(None, (normalise_item(item, "challenge", "GenshinDrop", GENDROP_EVENTS) for item in raw_challenges)))
        source_checks.append({"name": "GenshinDrop events", "ok": True, "count": len(raw_events) + len(raw_challenges)})
    except Exception as error:
        source_checks.append({"name": "GenshinDrop events", "ok": False, "error": str(error)[:240]})

    try:
        payload = fetch_json(GENDROP_BANNERS)
        calendar_sources_ok += 1
        raw_banners = as_list(payload, "banners")
        banner_items.extend(filter(None, (normalise_item(item, "banner", "GenshinDrop", GENDROP_BANNERS) for item in raw_banners)))
        source_checks.append({"name": "GenshinDrop banners", "ok": True, "count": len(raw_banners)})
    except Exception as error:
        source_checks.append({"name": "GenshinDrop banners", "ok": False, "error": str(error)[:240]})

    try:
        payload = fetch_json(ENNEAD_CALENDAR)
        calendar_sources_ok += 1
        raw_events = as_list(payload, "events")
        raw_challenges = as_list(payload, "challenges")
        raw_banners = as_list(payload, "banners")
        event_items.extend(filter(None, (normalise_item(item, "event", "HoYoverse calendar mirror", ENNEAD_CALENDAR) for item in raw_events)))
        challenge_items.extend(filter(None, (normalise_item(item, "challenge", "HoYoverse calendar mirror", ENNEAD_CALENDAR) for item in raw_challenges)))
        banner_items.extend(filter(None, (normalise_item(item, "banner", "HoYoverse calendar mirror", ENNEAD_CALENDAR) for item in raw_banners)))
        source_checks.append({"name": "HoYoverse calendar mirror", "ok": True, "count": len(raw_events) + len(raw_challenges) + len(raw_banners)})
    except Exception as error:
        source_checks.append({"name": "HoYoverse calendar mirror", "ok": False, "error": str(error)[:240]})

    if calendar_sources_ok == 0:
        print("All calendar data providers failed; keeping the last published JSON unchanged.", file=sys.stderr)
        return 1

    for category in ("events", "notices", "info"):
        url = ENNEAD_NEWS.format(category=category)
        try:
            payload = fetch_json(url)
            raw_news = as_list(payload, "news", "items", "list", "posts")
            name = "HoYoLAB official " + category
            news_items.extend(filter(None, (normalise_item(item, "news", name, "https://www.hoyolab.com/official/2/notices", "official") for item in raw_news)))
            source_checks.append({"name": "HoYoLAB " + category, "ok": True, "count": len(raw_news)})
        except Exception as error:
            source_checks.append({"name": "HoYoLAB " + category, "ok": False, "error": str(error)[:240]})

    events = merge_items(event_items)
    challenges = merge_items(challenge_items)
    banners = merge_items(banner_items)
    news = merge_items(news_items)

    record_count = len(events) + len(challenges) + len(banners)
    if record_count == 0 and sum(len(previous.get(key, [])) for key in ("events", "challenges", "banners")) > 0:
        print("Providers returned no calendar records; keeping the previous snapshot to avoid publishing an accidental empty calendar.", file=sys.stderr)
        return 1

    output = {
        "schemaVersion": 1,
        "generatedAt": utc_now(),
        "timeZone": "UTC",
        "events": events,
        "challenges": challenges,
        "banners": banners,
        "news": news,
        "sources": GLOBAL_SOURCES,
        "sourceChecks": source_checks,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Calendar snapshot saved: " + str(record_count) + " schedule items, " + str(len(news)) + " notices.")
    for check in source_checks:
        status = "OK" if check["ok"] else "WARN"
        print(f"[{status}] {check['name']}: {check.get('count', check.get('error', 'no details'))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

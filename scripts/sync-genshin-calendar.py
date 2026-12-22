#!/usr/bin/env python3
"""Build a static Genshin Impact calendar JSON file for AurumAscend.

Structured schedule and news data: the community-maintained HoYoverse API mirror,
which exposes the game's calendar and localized HoYoLAB notices. Official article
URLs are retained in the published JSON whenever the upstream response provides them.
Only GitHub Actions writes the generated file; GitHub Pages serves it statically.
"""

from __future__ import annotations

import hashlib
import html as html_lib
import json
import re
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "genshin-calendar.json"
REVIEWED = Path(__file__).with_name("genshin-calendar-reviewed.json")
USER_AGENT = "AurumAscend-GenshinCalendar/1.0 (+https://github.com/aurumhell/AurumAscend)"
PAIMON_TIMELINE = "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/src/data/timeline.js"
PAIMON_RAW = "https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/static/images"
HOYOLAB_NEWS = "https://bbs-api-os.hoyolab.com/community/post/wapi/getNewsList"
ENNEAD_CALENDAR = "https://api.ennead.cc/mihoyo/genshin/calendar?lang=ru-ru"
ENNEAD_NEWS = "https://api.ennead.cc/mihoyo/genshin/news/{category}?lang=ru-ru"
ASIA_SERVER_TZ = ZoneInfo("Asia/Shanghai")
HOYOLAB_HEADERS = {
    "Referer": "https://www.hoyolab.com/",
    "Origin": "https://www.hoyolab.com",
    "x-rpc-app_version": "1.5.0",
    "x-rpc-client_type": "5",
    "x-rpc-language": "ru-ru",
}

GLOBAL_SOURCES = [
    {"name": "HoYoLAB — официальные объявления и события", "url": "https://www.hoyolab.com/official/2/notices", "kind": "official"},
]
HISTORY_NOTICE_DAYS = 14

# History entries are preserved independently of the active schedule.
# Undated schedule rows and event-wallpaper announcements are always archived.

PAIMON_RU_NAMES = {
    "The World She Loves": "Мир, который она любит",
    "Battle Pass - Bequeathed Bounty": "Боевой пропуск — Унаследованная награда",
    "A Study in Divergence": "Исследование расхождений",
    "The Wind's Refrain, the Flower's Name": "Песнь ветра и имя цветка",
    "The Grand Defense: Defy the Unjust Judgment": "Великая защита: вызов несправедливому суду",
    "Hour of Ruin": "Час погибели",
    "Stygian Onslaught": "Мрачный натиск",
    "Spiral Abyss": "Витая Бездна",
    "Imaginarium Theater": "Театр «Воображариум»",
    "Darkest Night Turns to Dawn - Anastasya Banner": "Самая тёмная ночь сменяется рассветом",
    "In the Pale Star's Service - Danica Banner": "На службе бледной звезды",
    "Epitome Invocation - Weapon Banner": "Молитва воплощения божества — оружие",
}


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def fetch_json(url: str, attempts: int = 2, extra_headers: dict[str, str] | None = None) -> Any:
    last_error: Exception | None = None
    for attempt in range(attempts):
        try:
            headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
            headers.update(extra_headers or {})
            request = Request(url, headers=headers)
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


def fetch_text(url: str, attempts: int = 2) -> str:
    last_error: Exception | None = None
    for attempt in range(attempts):
        try:
            request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/plain, application/javascript, */*"})
            with urlopen(request, timeout=30) as response:
                if response.status < 200 or response.status >= 300:
                    raise RuntimeError(f"HTTP {response.status} for {url}")
                payload = response.read()
            if len(payload) > 5_000_000:
                raise RuntimeError(f"Response is unexpectedly large: {url}")
            return payload.decode("utf-8")
        except (HTTPError, URLError, TimeoutError, UnicodeDecodeError, RuntimeError) as error:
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
        if number <= 0:
            return None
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
            if number <= 0:
                return None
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


HOYOLAB_DATE_RANGE_RE = re.compile(
    r"(?P<start>\d{4}[/-]\d{1,2}[/-]\d{1,2}\s+\d{1,2}:\d{2})"
    r"\s*(?:-|–|—|~|～|至|到)\s*"
    r"(?P<end>\d{4}[/-]\d{1,2}[/-]\d{1,2}\s+\d{1,2}:\d{2})"
)


def parse_hoyolab_server_datetime(value: str, *, end_of_minute: bool = False) -> str:
    parsed = None
    for fmt in ("%Y/%m/%d %H:%M", "%Y-%m-%d %H:%M"):
        try:
            parsed = datetime.strptime(value.strip(), fmt)
            break
        except ValueError:
            continue
    if parsed is None:
        raise ValueError(f"Unsupported HoYoLAB event date: {value!r}")
    if end_of_minute:
        parsed += timedelta(seconds=59)
    parsed = parsed.replace(tzinfo=ASIA_SERVER_TZ).astimezone(timezone.utc)
    return parsed.replace(microsecond=0).isoformat().replace("+00:00", "Z")


def extract_hoyolab_event_periods(value: Any) -> dict[str, Any] | None:
    """Extract the overall event window and named phases from an official HoYoLAB post."""
    text = html_lib.unescape(str(value or ""))
    text = re.sub(r"<br\s*/?>", " ", text, flags=re.I)
    text = re.sub(r"</p\s*>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return None

    phases: list[dict[str, str]] = []
    previous_range_end = 0
    for index, match in enumerate(HOYOLAB_DATE_RANGE_RE.finditer(text), start=1):
        try:
            start = parse_hoyolab_server_datetime(match.group("start"))
            end = parse_hoyolab_server_datetime(match.group("end"), end_of_minute=True)
        except ValueError:
            previous_range_end = match.end()
            continue
        # The label belongs to the text since the previous date range, so a
        # preceding HH:MM timestamp cannot be mistaken for part of its name.
        prefix = text[max(previous_range_end, match.start() - 180):match.start()]
        label_match = re.search(r"([^〓:：]{1,90})[:：]\s*$", prefix)
        label = re.sub(r"\s+", " ", label_match.group(1)).strip(" -—") if label_match else ""
        before_label = prefix[:label_match.start(1)] if label_match else ""
        if re.search(r"\d{1,2}:$", before_label) and re.match(r"^\d{1,2}\s+", label):
            label = re.sub(r"^\d{1,2}\s+", "", label)
        if not label:
            label = "Общий период события" if index == 1 else f"Этап {index - 1}"
        phases.append({"name": label, "startTime": start, "endTime": end})
        previous_range_end = match.end()

    if not phases:
        return None

    primary_index = next((
        index for index, phase in enumerate(phases)
        if re.search(
            r"(?:общее\s+время\s+события|период\s+события|event\s+period|overall\s+(?:event\s+)?duration|event\s+duration)",
            phase["name"], flags=re.I
        )
    ), 0)
    primary = phases[primary_index]
    return {
        "startTime": primary["startTime"],
        "endTime": primary["endTime"],
        "phases": phases,
        "dateSource": "HoYoLAB announcement body",
        "dateTimeZone": "Asia/Shanghai (Genshin server time, UTC+8)",
    }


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
        description_text = re.sub(r"\s+", " ", str(description)).strip()
        is_patch_notice = re.search(
            r"(?:подробности обновления|технические работы|update details|maintenance preview)",
            name, re.I,
        )
        if kind == "news" and not is_patch_notice:
            parsed_period = extract_hoyolab_event_periods(description_text)
            if parsed_period:
                result.update(parsed_period)
        result["description"] = description_text[:700]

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
    post_id = pick(record, "post_id", "officialPostId")
    if not post_id:
        linked_url = safe_url(pick(record, "url", "source_url", "link", "article_url"))
        post_match = re.search(r"/article/(\d+)", linked_url or "")
        post_id = post_match.group(1) if post_match else None
    if post_id:
        result["officialPostId"] = str(post_id)
    category = pick(record, "category", "news_category")
    if category:
        result["category"] = str(category)
    return result


def normalise_title(value: Any) -> str:
    text = html_lib.unescape(str(value or "")).casefold()
    text = re.sub(r"https?://\S+", " ", text)
    text = re.sub(r"[^\w]+", " ", text, flags=re.UNICODE)
    return " ".join(text.split())


def story_tokens(value: Any) -> set[str]:
    stop_words = {
        "genshin", "impact", "event", "events", "notice", "notices", "official",
        "announcement", "announcements", "preview", "details", "information",
        "update", "updates", "the", "and", "for", "with", "of", "a", "an",
        "версия", "обновление", "обновления", "событие", "события", "ивент",
        "официальное", "объявление", "объявления", "подробности", "информация",
        "в", "на", "и", "для", "по", "о", "об", "из", "к",
    }
    return {
        token for token in normalise_title(value).split()
        if token not in stop_words and len(token) > 1 and not token.isdigit()
    }


def same_story(left: Any, right: Any, threshold: float = 0.78) -> bool:
    left_key = normalise_title(left)
    right_key = normalise_title(right)
    if not left_key or not right_key:
        return False
    if left_key == right_key:
        return True
    left_tokens = story_tokens(left)
    right_tokens = story_tokens(right)
    if not left_tokens or not right_tokens:
        return False
    overlap = left_tokens & right_tokens
    if len(overlap) < 2:
        return False
    jaccard = len(overlap) / len(left_tokens | right_tokens)
    containment = len(overlap) / min(len(left_tokens), len(right_tokens))
    return jaccard >= threshold or containment >= 0.92


def merge_items(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Schedule items are duplicates only when their actual periods are identical."""
    merged: dict[tuple[str, str, str, str], dict[str, Any]] = {}
    for item in items:
        key = (
            item.get("kind", ""),
            normalise_title(item.get("name", "")),
            item.get("startTime", ""),
            item.get("endTime", ""),
        )
        if key not in merged:
            merged[key] = item
            continue
        target = merged[key]
        for field in ("description", "imageUrl", "version", "typeName", "characters", "weapons", "rewards", "publishedAt", "officialPostId"):
            if not target.get(field) and item.get(field):
                target[field] = item[field]
        for source in item.get("sources", []):
            if source not in target.setdefault("sources", []):
                target["sources"].append(source)
    result = list(merged.values())
    result.sort(key=lambda item: item.get("startTime") or item.get("publishedAt") or "9999")
    return result


def merge_news_items(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Retain the newest HoYoLAB publication for each repeated story."""
    ordered = sorted(items, key=lambda item: item.get("publishedAt") or "", reverse=True)
    merged: list[dict[str, Any]] = []
    for item in ordered:
        duplicate = None
        item_id = str(item.get("officialPostId") or "")
        for existing in merged:
            existing_id = str(existing.get("officialPostId") or "")
            if item_id and existing_id and item_id == existing_id:
                duplicate = existing
                break
            if same_story(item.get("name"), existing.get("name"), threshold=0.76):
                duplicate = existing
                break
        if duplicate is None:
            merged.append(item)
            continue
        for field in ("description", "imageUrl", "category"):
            if not duplicate.get(field) and item.get(field):
                duplicate[field] = item[field]
        for source in item.get("sources", []):
            if source not in duplicate.setdefault("sources", []):
                duplicate["sources"].append(source)
    return merged


def merge_history_items(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Keep a deduplicated, newest-first archive of completed schedule rows and old notices."""
    merged: dict[tuple[str, str], dict[str, Any]] = {}
    for item in items:
        if not isinstance(item, dict):
            continue
        kind = str(item.get("kind") or "event")
        identifier = str(item.get("id") or "")
        if not identifier:
            identifier = hashlib.sha1(
                "|".join((kind, normalise_title(item.get("name")), item.get("startTime", ""), item.get("endTime", ""))).encode("utf-8")
            ).hexdigest()[:16]
        key = (kind, identifier)
        if key not in merged:
            merged[key] = dict(item)
            merged[key]["kind"] = kind
            continue
        target = merged[key]
        for field, value in item.items():
            if field == "sources":
                sources = target.setdefault("sources", [])
                for source in value if isinstance(value, list) else []:
                    if source not in sources:
                        sources.append(source)
            elif not target.get(field) and value:
                target[field] = value
    def archive_timestamp(item: dict[str, Any]) -> str:
        return str(item.get("endTime") or item.get("publishedAt") or item.get("startTime") or "")
    return sorted(merged.values(), key=archive_timestamp, reverse=True)


def parse_utc(value: Any) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed.astimezone(timezone.utc)
    except (TypeError, ValueError):
        return None


def is_wallpaper_notice(item: dict[str, Any]) -> bool:
    title = " ".join(
        str(item.get(field) or "")
        for field in ("name", "nameRu", "nameEn", "officialTitle")
    )
    return bool(re.search(r"(?:\bwallpapers?\b|обои|обоев|обоями)", title, flags=re.I))


def schedule_item_needs_history(item: dict[str, Any], now: datetime) -> bool:
    start = parse_utc(item.get("startTime"))
    end = parse_utc(item.get("endTime"))
    return (start is None and not item.get("startDate")) or end is None or end < now


def schedule_item_ended(item: dict[str, Any], now: datetime) -> bool:
    return schedule_item_needs_history(item, now)


def strip_post_content(value: Any) -> str:
    text = html_lib.unescape(str(value or ""))
    if text.startswith("["):
        try:
            parts = json.loads(text)
            text = " ".join(
                row["insert"] for row in parts
                if isinstance(row, dict) and isinstance(row.get("insert"), str)
            )
        except (json.JSONDecodeError, TypeError):
            pass
    # Keep the complete notice for date-range extraction; the visible description is shortened later.
    text = re.sub(r"<br\s*/?>", " ", text, flags=re.I)
    text = re.sub(r"</p\s*>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", text).strip()[:20_000]


def find_hoyolab_post_record(value: Any, depth: int = 0) -> dict[str, Any] | None:
    if depth > 5:
        return None
    if isinstance(value, dict):
        if pick(value, "post_id", "postId", "postid") and pick(value, "subject", "title", "name", "post_title"):
            return value
        preferred = ("post", "post_info", "post_data", "article", "item", "info", "data")
        for key in preferred:
            child = value.get(key)
            if isinstance(child, (dict, list)):
                found = find_hoyolab_post_record(child, depth + 1)
                if found:
                    return found
        for child in value.values():
            if isinstance(child, (dict, list)):
                found = find_hoyolab_post_record(child, depth + 1)
                if found:
                    return found
    elif isinstance(value, list):
        for child in value:
            found = find_hoyolab_post_record(child, depth + 1)
            if found:
                return found
    return None


def official_news_posts(category_type: int, category_name: str) -> list[dict[str, Any]]:
    query = urlencode({
        "gids": 2,
        "type": category_type,
        "page_size": 50,
    })
    payload = fetch_json(HOYOLAB_NEWS + "?" + query, attempts=3, extra_headers=HOYOLAB_HEADERS)
    if isinstance(payload, dict) and payload.get("retcode") not in (None, 0):
        raise RuntimeError(f"HoYoLAB retcode {payload.get('retcode')}: {payload.get('message', '')}")
    rows = as_list(payload, "list")
    if not rows:
        data = payload.get("data") if isinstance(payload, dict) else None
        data_keys = list(data.keys()) if isinstance(data, dict) else []
        raise RuntimeError(
            "HoYoLAB API returned an empty list; "
            + "retcode=" + str(payload.get("retcode") if isinstance(payload, dict) else "unknown")
            + ", data keys=" + str(data_keys)
        )
    result: list[dict[str, Any]] = []
    for row in rows:
        post = find_hoyolab_post_record(row) or (row.get("post") if isinstance(row.get("post"), dict) else row)
        post_id = pick(post, "post_id", "postId", "postid", "id")
        subject = pick(post, "subject", "title", "name", "post_title")
        if not post_id or not subject:
            continue
        # The getNewsList endpoint already scopes records to the official
        # Genshin notice/event/info channel. Its per-post is_official flag is
        # inconsistently false for genuine official account notices, so do not
        # use that flag to discard entries.
        images = post.get("images") if isinstance(post.get("images"), list) else []
        if not images and isinstance(post.get("image_list"), list):
            images = post["image_list"]
        image = safe_url(pick(post, "cover", "cover_url", "image_url"))
        if not image and images:
            image = safe_url(images[0])
        language_info = post.get("multi_language_info") if isinstance(post.get("multi_language_info"), dict) else {}
        language_titles = language_info.get("lang_subject") if isinstance(language_info.get("lang_subject"), dict) else {}
        subject_ru = pick(language_titles, "ru-ru", "ru")
        subject_en = pick(language_titles, "en-us", "en")
        record = {
            "id": str(post_id),
            "post_id": str(post_id),
            "name": str(subject),
            "title": str(subject),
            "content": strip_post_content(
                post.get("structured_content")
                if re.fullmatch(r"[a-z]{2}-[a-z]{2}", str(post.get("content", "")), re.I)
                else pick(post, "content", "structured_content")
            ),
            "created_at": pick(post, "created_at", "publish_time"),
            "image_url": image,
            "url": f"https://www.hoyolab.com/article/{post_id}",
            "category": category_name,
            "nameRu": str(subject_ru or subject),
            "nameEn": str(subject_en or subject),
        }
        normalised = normalise_item(
            record, "news", f"HoYoLAB — {category_name}",
            "https://www.hoyolab.com/official/2/notices", "official"
        )
        if normalised:
            normalised["officialPostId"] = str(post_id)
            normalised["category"] = category_name
            normalised["nameRu"] = str(subject_ru or subject)
            normalised["nameEn"] = str(subject_en or subject)
            result.append(normalised)
    if not result:
        sample = rows[0] if rows else {}
        sample_post = find_hoyolab_post_record(sample) or {}
        raise RuntimeError(
            "HoYoLAB feed contained rows but no usable official post records; "
            + "row keys=" + str(list(sample.keys())[:20] if isinstance(sample, dict) else type(sample).__name__)
            + ", nested post keys=" + str(list(sample_post.keys())[:25])
            + ", sample=" + json.dumps(sample, ensure_ascii=False)[:700]
        )
    return result


def extract_js_groups(source: str) -> list[str]:
    anchor = source.find("eventsData")
    if anchor < 0:
        raise ValueError("Paimon timeline source does not contain eventsData.")
    start = source.find("[", anchor)
    if start < 0:
        raise ValueError("Paimon timeline eventsData array was not found.")
    groups: list[str] = []
    depth = 0
    group_start: int | None = None
    quote_char: str | None = None
    escaped = False
    for index, char in enumerate(source[start:], start):
        if quote_char:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == quote_char:
                quote_char = None
            continue
        if char in ("'", '"', chr(96)):
            quote_char = char
            continue
        if char == "[":
            depth += 1
            if depth == 2:
                group_start = index + 1
        elif char == "]":
            if depth == 2 and group_start is not None:
                groups.append(source[group_start:index])
                group_start = None
            depth -= 1
            if depth == 0:
                break
    if not groups:
        raise ValueError("Paimon timeline contains no event groups.")
    return groups


def extract_js_objects(source: str) -> list[str]:
    objects: list[str] = []
    depth = 0
    object_start: int | None = None
    quote_char: str | None = None
    escaped = False
    for index, char in enumerate(source):
        if quote_char:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == quote_char:
                quote_char = None
            continue
        if char in ("'", '"', chr(96)):
            quote_char = char
            continue
        if char == "{":
            if depth == 0:
                object_start = index
            depth += 1
        elif char == "}":
            depth -= 1
            if depth == 0 and object_start is not None:
                objects.append(source[object_start:index + 1])
                object_start = None
    return objects


def js_string_property(source: str, key: str) -> str | None:
    match = re.search(rf"(?<![\w$]){re.escape(key)}\s*:\s*", source)
    if not match:
        return None
    index = match.end()
    if index >= len(source) or source[index] not in ("'", '"', chr(96)):
        return None
    quote_char = source[index]
    index += 1
    output: list[str] = []
    while index < len(source):
        char = source[index]
        if char == quote_char:
            return "".join(output)
        if char == "\\" and index + 1 < len(source):
            index += 1
            escaped = source[index]
            output.append({"n": "\n", "r": "\r", "t": "\t"}.get(escaped, escaped))
        else:
            output.append(char)
        index += 1
    return None


def js_bool_property(source: str, key: str) -> bool:
    match = re.search(rf"(?<![\w$]){re.escape(key)}\s*:\s*(true|false)", source)
    return bool(match and match.group(1) == "true")


def paimon_date_to_utc(value: str | None) -> str | None:
    if not value:
        return None
    parsed = datetime.strptime(value.strip(), "%Y-%m-%d %H:%M:%S")
    # Paimon.moe's timeline defaults to Asia Server; store the timestamp in UTC.
    parsed = parsed.replace(tzinfo=ASIA_SERVER_TZ)
    return parsed.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def build_paimon_schedule(
    timeline_source: str,
    official_posts: dict[str, dict[str, Any]],
    now: datetime,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    group_kinds = [
        "event", "event", "event", "event",
        "banner", "banner", "banner", "banner",
        "challenge", "challenge", "challenge", "event",
    ]
    events: list[dict[str, Any]] = []
    banners: list[dict[str, Any]] = []
    challenges: list[dict[str, Any]] = []
    history: list[dict[str, Any]] = []
    for group_index, group in enumerate(extract_js_groups(timeline_source)):
        kind = group_kinds[group_index] if group_index < len(group_kinds) else "event"
        for object_source in extract_js_objects(group):
            name = js_string_property(object_source, "name")
            start = paimon_date_to_utc(js_string_property(object_source, "start"))
            end = paimon_date_to_utc(js_string_property(object_source, "end"))
            if not name:
                continue
            official_url = safe_url(js_string_property(object_source, "url"))
            post_match = re.search(r"/article/(\d+)", official_url or "")
            post_id = post_match.group(1) if post_match else None
            official = official_posts.get(post_id or "", {})
            image_name = js_string_property(object_source, "image")
            digest_source = "|".join((kind, name, start or "", end or ""))
            item: dict[str, Any] = {
                "id": hashlib.sha1(digest_source.encode("utf-8")).hexdigest()[:16],
                "kind": kind,
                "name": name,
                "nameEn": name,
                "nameRu": PAIMON_RU_NAMES.get(name, name),
                "originalName": name,
                **({"startTime": start} if start else {}),
                **({"endTime": end} if end else {}),
                "sourceName": "Paimon.moe timeline",
                "timezoneDependent": js_bool_property(object_source, "timezoneDependent"),
                "sources": [{
                    "name": "Paimon.moe",
                    "url": "https://paimon.moe/timeline",
                    "kind": "community",
                }],
            }
            if image_name:
                item["imageUrl"] = PAIMON_RAW + "/events/" + quote(image_name, safe="")
            if post_id:
                item["officialPostId"] = post_id
                item["sources"] = [{
                    "name": "HoYoLAB — официальное объявление",
                    "url": official_url,
                    "kind": "official",
                }]
            if official.get("name"):
                item["officialTitle"] = official["name"]
            if official.get("description"):
                item["description"] = official["description"]
            if official.get("publishedAt"):
                item["publishedAt"] = official["publishedAt"]
            version_match = re.search(r"\b\d+\.\d+\b", name)
            if version_match:
                item["version"] = version_match.group(0)
            if kind == "banner":
                item["bannerType"] = "weapon" if "weapon" in name.casefold() or "epitome" in name.casefold() else "character"
            if not start or not end or datetime.fromisoformat(end.replace("Z", "+00:00")) < now:
                history.append(item)
            elif kind == "banner":
                banners.append(item)
            elif kind == "challenge":
                challenges.append(item)
            else:
                events.append(item)
    return merge_items(events), merge_items(banners), merge_items(challenges), merge_history_items(history)


def apply_hoyolab_notice_dates(
    schedule: list[dict[str, Any]],
    news: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Promote explicit dates in official HoYoLAB notices onto matching schedule rows."""
    dated_notices = [
        item for item in news
        if item.get("dateSource") == "HoYoLAB announcement body"
        and parse_utc(item.get("startTime")) is not None
        and parse_utc(item.get("endTime")) is not None
    ]
    for scheduled in schedule:
        schedule_titles = [
            scheduled.get(field)
            for field in ("name", "nameRu", "nameEn", "originalName", "officialTitle")
            if scheduled.get(field)
        ]
        if not schedule_titles:
            continue
        matching_notice = None
        for notice in dated_notices:
            notice_titles = [
                notice.get(field)
                for field in ("name", "nameRu", "nameEn", "officialTitle")
                if notice.get(field)
            ]
            if any(
                same_story(notice_title, schedule_title, threshold=0.68)
                for notice_title in notice_titles
                for schedule_title in schedule_titles
            ):
                matching_notice = notice
                break
        if not matching_notice:
            continue

        # The official announcement is authoritative for the event window.
        # This also rescues an undated Paimon row before it could be archived.
        for field in ("startTime", "endTime", "phases", "dateSource", "dateTimeZone"):
            if matching_notice.get(field):
                scheduled[field] = matching_notice[field]
        if matching_notice.get("officialPostId"):
            scheduled["officialPostId"] = str(matching_notice["officialPostId"])
        for source in matching_notice.get("sources", []):
            sources = scheduled.setdefault("sources", [])
            if source not in sources:
                sources.insert(0, source)
    return schedule


def apply_reviewed_schedule(
    schedule: list[dict[str, Any]],
    history: list[dict[str, Any]],
    now: datetime,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Keep reviewed windows through later syncs, including when a feed omits an event."""
    for reviewed in json.loads(REVIEWED.read_text(encoding="utf-8")):
        original = next(
            (row for row in schedule + history if row.get("id") == reviewed["id"]),
            {},
        )
        replaced = {reviewed["id"], *reviewed.get("supersedes", [])}
        schedule = [row for row in schedule if row.get("id") not in replaced]
        history = [row for row in history if row.get("id") not in replaced]
        item = {**original, **reviewed}
        item.pop("supersedes", None)
        item["sourceName"] = item["sources"][0]["name"]
        if item["kind"] != "news":
            item.pop("description", None)
        if "phases" not in reviewed:
            item.pop("phases", None)
        if schedule_item_needs_history(item, now):
            history.append(item)
        else:
            schedule.append(item)
    return schedule, history


def hide_news_already_represented(news: list[dict[str, Any]], schedule: list[dict[str, Any]]) -> list[dict[str, Any]]:
    schedule_ids = {str(item.get("officialPostId")) for item in schedule if item.get("officialPostId")}
    schedule_titles = [
        title
        for item in schedule
        for title in (
            item.get("name"), item.get("nameRu"), item.get("nameEn"),
            item.get("originalName"), item.get("officialTitle"),
        )
        if title
    ]
    result = []
    for item in news:
        post_id = str(item.get("officialPostId") or "")
        if post_id and post_id in schedule_ids:
            continue
        news_titles = [
            item.get(field)
            for field in ("name", "nameRu", "nameEn", "officialTitle")
            if item.get(field)
        ]
        if any(
            same_story(news_title, schedule_title, threshold=0.68)
            for news_title in news_titles
            for schedule_title in schedule_titles
        ):
            continue
        result.append(item)
    return result


def main() -> int:
    previous = {}
    if OUTPUT.exists():
        try:
            previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            previous = {}

    source_checks: list[dict[str, Any]] = []
    event_items: list[dict[str, Any]] = []
    banner_items: list[dict[str, Any]] = []
    challenge_items: list[dict[str, Any]] = []
    news_items: list[dict[str, Any]] = []
    timeline_history: list[dict[str, Any]] = []
    official_posts: dict[str, dict[str, Any]] = {}

    for category_type, category_name in [(1, "notices"), (2, "events"), (3, "info")]:
        try:
            posts = official_news_posts(category_type, category_name)
            for post in posts:
                post_id = str(post.get("officialPostId") or "")
                if post_id:
                    official_posts[post_id] = post
            news_items.extend(posts)
            source_checks.append({"name": f"HoYoLAB official feed ({category_name})", "ok": True, "count": len(posts)})
        except Exception as error:
            source_checks.append({"name": f"HoYoLAB official feed ({category_name})", "ok": False, "error": str(error)[:240]})
            try:
                payload = fetch_json(ENNEAD_NEWS.format(category=category_name))
                raw_news = as_list(payload, "news", "items", "list", "posts")
                fallback_posts = list(filter(None, (
                    normalise_item(
                        item, "news", f"HoYoLAB feed mirror — {category_name}",
                        "https://www.hoyolab.com/official/2/notices", "official"
                    )
                    for item in raw_news
                )))
                news_items.extend(fallback_posts)
                for post in fallback_posts:
                    post_id = str(post.get("officialPostId") or "")
                    if post_id:
                        official_posts[post_id] = post
                source_checks.append({"name": f"HoYoLAB news mirror ({category_name})", "ok": True, "count": len(fallback_posts)})
            except Exception as fallback_error:
                source_checks.append({"name": f"HoYoLAB news mirror ({category_name})", "ok": False, "error": str(fallback_error)[:240]})

    now = datetime.now(timezone.utc)
    paimon_ok = False
    try:
        timeline_source = fetch_text(PAIMON_TIMELINE, attempts=3)
        event_items, banner_items, challenge_items, timeline_history = build_paimon_schedule(timeline_source, official_posts, now)
        paimon_count = len(event_items) + len(banner_items) + len(challenge_items)
        if paimon_count == 0:
            raise RuntimeError("Paimon timeline returned no current or upcoming schedule rows.")
        paimon_ok = True
        source_checks.append({
            "name": "Paimon.moe timeline",
            "ok": True,
            "count": paimon_count,
            "timeZone": "Asia Server (UTC+8), normalised to UTC",
        })
    except Exception as error:
        source_checks.append({"name": "Paimon.moe timeline", "ok": False, "error": str(error)[:240]})

    if not paimon_ok:
        try:
            payload = fetch_json(ENNEAD_CALENDAR)
            raw_events = as_list(payload, "events")
            raw_challenges = as_list(payload, "challenges")
            raw_banners = as_list(payload, "banners")
            event_items = list(filter(None, (
                normalise_item(item, "event", "HoYoverse calendar mirror", ENNEAD_CALENDAR)
                for item in raw_events
            )))
            challenge_items = list(filter(None, (
                normalise_item(item, "challenge", "HoYoverse calendar mirror", ENNEAD_CALENDAR)
                for item in raw_challenges
            )))
            banner_items = list(filter(None, (
                normalise_item(item, "banner", "HoYoverse calendar mirror", ENNEAD_CALENDAR)
                for item in raw_banners
            )))
            source_checks.append({"name": "HoYoverse calendar mirror (fallback)", "ok": True, "count": len(event_items) + len(challenge_items) + len(banner_items)})
        except Exception as error:
            source_checks.append({"name": "HoYoverse calendar mirror (fallback)", "ok": False, "error": str(error)[:240]})

    for item in event_items + challenge_items + banner_items:
        official_sources = [
            source for source in item.get("sources", [])
            if source.get("kind") == "official" and "hoyolab.com" in str(source.get("url", ""))
        ]
        if official_sources:
            item["sources"] = official_sources
            item["sourceName"] = official_sources[0].get("name") or "HoYoLAB — официальные объявления"

    official_news = merge_news_items(news_items)
    schedule_all = merge_items(event_items + challenge_items + banner_items)
    schedule_all = apply_hoyolab_notice_dates(schedule_all, official_news)
    old_history = previous.get("history", [])
    schedule_all, reviewed_history = apply_reviewed_schedule(
        schedule_all, timeline_history + (old_history if isinstance(old_history, list) else []), now
    )
    expired_schedule = [item for item in schedule_all if schedule_item_needs_history(item, now)]
    previous_schedule = [
        item
        for key in ("events", "challenges", "banners")
        for item in previous.get(key, [])
        if isinstance(item, dict) and schedule_item_needs_history(item, now)
    ]
    history_cutoff = now - timedelta(days=HISTORY_NOTICE_DAYS)
    all_news = hide_news_already_represented(official_news, schedule_all + reviewed_history)
    previous_news = previous.get("news", []) if isinstance(previous.get("news"), list) else []
    old_news = [
        item for item in all_news + previous_news
        if isinstance(item, dict)
        and (
            is_wallpaper_notice(item)
            or (
                parse_utc(item.get("publishedAt")) is not None
                and parse_utc(item.get("publishedAt")) < history_cutoff
            )
        )
    ]
    news = [
        item for item in all_news
        if not is_wallpaper_notice(item)
        and (
            parse_utc(item.get("publishedAt")) is None
            or parse_utc(item.get("publishedAt")) >= history_cutoff
        )
    ]
    history = merge_history_items(
        reviewed_history + previous_schedule + expired_schedule + old_news
    )
    current_schedule = [item for item in schedule_all if not schedule_item_needs_history(item, now)]
    events = [item for item in current_schedule if item.get("kind") == "event"]
    challenges = [item for item in current_schedule if item.get("kind") == "challenge"]
    banners = [item for item in current_schedule if item.get("kind") == "banner"]

    record_count = len(current_schedule)
    previous_count = sum(len(previous.get(key, [])) for key in ("events", "challenges", "banners"))
    if record_count == 0 and previous_count > 0:
        print("All schedule providers failed; keeping the last published calendar unchanged.", file=sys.stderr)
        return 1
    if record_count == 0:
        print("No schedule records were returned; refusing to publish an empty calendar.", file=sys.stderr)
        return 1

    output = {
        "schemaVersion": 1,
        "generatedAt": utc_now(),
        "timeZone": "UTC",
        "scheduleTimeZone": "Asia Server (UTC+8)",
        "events": events,
        "challenges": challenges,
        "banners": banners,
        "news": news,
        "history": history,
        "sources": GLOBAL_SOURCES,
        "sourceChecks": source_checks,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        "Calendar snapshot saved: "
        + str(len(events)) + " events, "
        + str(len(challenges)) + " challenges, "
        + str(len(banners)) + " banners and "
        + str(len(news)) + " current notices, "
        + str(len(history)) + " archived records."
    )
    for check in source_checks:
        status = "OK" if check["ok"] else "WARN"
        print(f"[{status}] {check['name']}: {check.get('count', check.get('error', 'no details'))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

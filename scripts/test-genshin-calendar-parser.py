#!/usr/bin/env python3
"""Unit tests for event date ranges extracted from official HoYoLAB announcement text."""
from __future__ import annotations

import runpy

calendar_sync = runpy.run_path("scripts/sync-genshin-calendar.py")
extract_periods = calendar_sync["extract_hoyolab_event_periods"]
normalise_item = calendar_sync["normalise_item"]
hide_news = calendar_sync["hide_news_already_represented"]

sample = (
    "〓 Награды события 〓 〓 Время события 〓 "
    "Общее время события: 2026/12/23 10:00 - 2027/01/26 03:59 "
    "Всплеск флуктуаций: 2026/12/23 10:00 - 2027/01/02 03:59 "
    "〓 Условия участия 〓 Ранг приключений 20 и выше"
)

parsed = extract_periods(sample)
assert parsed is not None, "Two explicit HoYoLAB date ranges must be recognized."
assert parsed["startTime"] == "2026-12-23T02:00:00Z"
assert parsed["endTime"] == "2027-01-25T19:59:59Z"
assert parsed["dateTimeZone"] == "Asia/Shanghai (Genshin server time, UTC+8)"
assert len(parsed["phases"]) == 2
assert parsed["phases"][0]["name"] == "Общее время события"
assert parsed["phases"][0]["endTime"] == "2027-01-25T19:59:59Z"
assert parsed["phases"][1]["name"] == "Всплеск флуктуаций"
assert parsed["phases"][1]["endTime"] == "2027-01-01T19:59:59Z"

label_edge = extract_periods(
    "Завершение регистрации: 2027/01/25 03:59 Период игры: "
    "2026/12/17 10:00 - 2027/01/25 03:59"
)
assert label_edge is not None
assert label_edge["phases"][0]["name"] == "Период игры", (
    "A nearby previous HH:MM value must not leak into the phase label."
)

post = normalise_item(
    {
        "id": "47893012",
        "post_id": "47893012",
        "name": "Событие «Мрачный натиск»: Испытание флуктуаций артерий земли",
        "nameRu": "Событие «Мрачный натиск»: Испытание флуктуаций артерий земли",
        "nameEn": "Stygian Onslaught Event: Disturbance-affected Ley Line challenges",
        "content": sample,
        "url": "https://www.hoyolab.com/article/47893012",
    },
    "news",
    "HoYoLAB — info",
    "https://www.hoyolab.com/official/2/notices",
    "official",
)
assert post is not None
assert post["startTime"] == parsed["startTime"]
assert post["endTime"] == parsed["endTime"]
assert post["phases"] == parsed["phases"]
assert post["dateSource"] == "HoYoLAB announcement body"

active_schedule = [
    {
        "kind": "challenge",
        "name": "Stygian Onslaught",
        "nameEn": "Stygian Onslaught",
        "nameRu": "Мрачный натиск",
        "startTime": "2026-12-23T02:00:00Z",
        "endTime": "2027-01-25T19:59:59Z",
    }
]
assert hide_news([post], active_schedule) == [], (
    "A HoYoLAB announcement for an event already present in the active calendar must be hidden."
)

undated_schedule = [
    {
        "kind": "challenge",
        "name": "Stygian Onslaught",
        "nameEn": "Stygian Onslaught",
        "nameRu": "Мрачный натиск",
        "sources": [{"name": "Paimon timeline", "url": "https://paimon.moe/timeline", "kind": "community"}],
    }
]
enriched_schedule = calendar_sync["apply_hoyolab_notice_dates"]([dict(undated_schedule[0])], [post])
assert enriched_schedule[0]["startTime"] == parsed["startTime"]
assert enriched_schedule[0]["endTime"] == parsed["endTime"]
assert enriched_schedule[0]["dateSource"] == "HoYoLAB announcement body"
assert enriched_schedule[0]["phases"] == parsed["phases"]
assert enriched_schedule[0]["officialPostId"] == "47893012"
assert hide_news([post], enriched_schedule) == [], (
    "The event notice must enrich the active schedule and then disappear from the notices list."
)

print("HoYoLAB date parsing and active-event deduplication tests passed.")

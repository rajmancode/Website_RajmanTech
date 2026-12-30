#!/usr/bin/env python3
"""
Bring Barbariq's results from match_data.py into the website.

match_data.py (in the QarbarianAI project) writes matches.json: one entry per
match, with the map, the result, the length and the names on each side. This
copies those matches into bar-ai/data/games.json so the stats page shows them.

    py tools/bar-ai/import_match_data.py "E:/QarbarianAI/<folder>/matches.json"

matches.json has no ratings and no Barbariq version, so the rating columns on
the page stay empty for these games. tools/bar-ai/update.py reads the replays
themselves and fills those in; it replaces a game imported here with the full
version from its replay (both use the replay file name as the game's id).
"""
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAMES = ROOT / "bar-ai" / "data" / "games.json"
CONFIG = ROOT / "bar-ai" / "data" / "config.json"

RESULT = {"won": "win", "lost": "loss", "not finished": "unknown"}


def convert(m, short_minutes):
    result = RESULT.get(m.get("result"), "unknown")
    minutes = float(m.get("minutes") or 0)
    if result in ("win", "loss") and minutes < short_minutes:
        result = "short"
    against = m.get("against") or {}
    people = m.get("players_against") or []
    opponents = [{"name": n, "rating": None, "uncertainty": None} for n in people]
    for who, count in against.items():
        if who != "people":
            opponents += [{"name": who, "ai": True}] * int(count)
    return {
        "id": m["replay"],
        "date": dt.datetime.fromtimestamp(m["started"], dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "map": m.get("map", "Unknown map"),
        "durationSec": round(minutes * 60),
        "aiVersion": m.get("version") or "unknown",
        "aiSlots": int(m.get("barbariq") or 1),
        "result": result,
        "teammates": [{"name": n, "rating": None, "uncertainty": None} for n in m.get("players_with") or []],
        "opponents": opponents,
        "vs": "people" if people or "people" in against else "ai",
        "engine": m.get("engine"),
        "source": "match_data",
    }


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    matches = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    cfg = json.loads(CONFIG.read_text(encoding="utf-8")) if CONFIG.exists() else {}
    data = json.loads(GAMES.read_text(encoding="utf-8")) if GAMES.exists() else {"games": []}
    if data.get("sample"):
        data = {"games": []}
    known = {g["id"] for g in data["games"]}
    added = 0
    for m in matches:
        if m.get("kind") == "test" or m["replay"] in known:
            continue  # our own test matches stay off the website
        data["games"].append(convert(m, cfg.get("shortGameMinutes", 5)))
        known.add(m["replay"])
        added += 1
    data["games"].sort(key=lambda g: g["date"])
    data["updated"] = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    GAMES.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    people = sum(g["vs"] == "people" for g in data["games"])
    print("%d new match(es); %d in all, %d against people." % (added, len(data["games"]), people))


if __name__ == "__main__":
    main()

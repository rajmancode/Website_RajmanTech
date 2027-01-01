#!/usr/bin/env python3
"""
Bring Barbariq's results from match_data.py into the website.

match_data.py (in the QarbarianAI project) writes matches.json: one entry per
match, with the map, the result, the length, Barbariq's version and the people
on each side with their rating at the time. This copies those matches into
bar-ai/data/games.json, and the changelog (versions.json next to it, if there)
into bar-ai/data/versions.json, and bonus_ratings.json (what Barbariq is worth at
each bonus) if it is there, so the stats page shows them.

    py tools/bar-ai/import_match_data.py "E:/QarbarianAI/<folder>/matches.json"

Run it after every match_data.py run. Matches already on the website are
refreshed, so corrections in matches.json come through too.
"""
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAMES = ROOT / "bar-ai" / "data" / "games.json"
CONFIG = ROOT / "bar-ai" / "data" / "config.json"

VERSIONS = ROOT / "bar-ai" / "data" / "versions.json"
RESULT = {"won": "win", "lost": "loss", "not finished": "unknown"}


def person(p):
    """A player as a name (older matches.json) or as {name, rating, uncertainty}."""
    if isinstance(p, str):
        return {"name": p, "rating": None, "uncertainty": None}
    return {"name": p.get("name", "?"), "rating": p.get("rating"), "uncertainty": p.get("uncertainty")}


def convert(m, short_minutes):
    result = RESULT.get(m.get("result"), "unknown")
    minutes = float(m.get("minutes") or 0)
    if result in ("win", "loss") and minutes < short_minutes:
        result = "short"
    against = m.get("against") or {}
    people = m.get("players_against") or []
    opponents = [person(p) for p in people]
    for who, count in against.items():
        if who != "people":
            opponents += [{"name": who, "ai": True}] * int(count)
    return {
        "id": m["replay"],
        "date": dt.datetime.fromtimestamp(m["started"], dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "map": m.get("map", "Unknown map"),
        "durationSec": round(minutes * 60),
        "aiVersion": m.get("version") or "unknown",
        "versionSource": m.get("version_source"),
        "aiBonus": m.get("bonus"),  # the % Barbariq was set to in the lobby, if match_data.py records it
        "gameId": m.get("game_id"),
        "aiSlots": int(m.get("barbariq") or 1),
        "result": result,
        "teammates": [person(p) for p in m.get("players_with") or []],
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
    by_id = {g["id"]: i for i, g in enumerate(data["games"])}
    added = updated = 0
    for m in matches:
        if m.get("kind") == "test":
            continue  # our own test matches stay off the website
        game = convert(m, cfg.get("shortGameMinutes", 5))
        i = by_id.get(game["id"])
        if i is None:
            by_id[game["id"]] = len(data["games"])
            data["games"].append(game)
            added += 1
        elif data["games"][i].get("source") != "replay":
            data["games"][i] = game
            updated += 1
    data["games"].sort(key=lambda g: g["date"])
    data["updated"] = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    GAMES.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    people = sum(g["vs"] == "people" for g in data["games"])
    print("%d new match(es), %d refreshed; %d in all, %d against people." % (added, updated, len(data["games"]), people))

    worth = Path(sys.argv[1]).with_name("bonus_ratings.json")
    if worth.exists():
        json.loads(worth.read_text(encoding="utf-8"))  # must be valid before it goes on the site
        (ROOT / "bar-ai" / "data" / "bonus_ratings.json").write_text(worth.read_text(encoding="utf-8"), encoding="utf-8")
        print("Copied bonus_ratings.json.")

    changelog = Path(sys.argv[1]).with_name("versions.json")
    if changelog.exists():
        VERSIONS.write_text(changelog.read_text(encoding="utf-8"), encoding="utf-8")
        n = len(json.loads(changelog.read_text(encoding="utf-8")).get("versions", []))
        print("Copied the changelog: %d version(s)." % n)


if __name__ == "__main__":
    main()

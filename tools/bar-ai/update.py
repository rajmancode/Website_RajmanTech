#!/usr/bin/env python3
"""
Barbariq stats updater.

Reads Beyond All Reason replay files (.sdfz) on this PC, picks out the games
Barbariq played, and writes them to bar-ai/data/games.json: the map, every
player's rating, Barbariq's version, the winner and the length. Games against
people make the stats; games against other AIs are kept for comparison.
The stats page (bar-ai/index.html) works out ratings, win rates, maps,
versions and players from that file.

Run it once a day (or after a session of games):

    py tools/bar-ai/update.py                 # Windows
    python3 tools/bar-ai/update.py            # Linux / macOS

Options:
    --demos PATH      Replay folder (repeatable). Default: the paths in
                      bar-ai/data/config.json, then the usual BAR folders.
    --version-note "text"
                      Add a changelog note to the newest Barbariq version seen.
    --dry-run         Show what would be added, change nothing.
    --git             Commit and push the updated data afterwards.

Only the Python standard library is used.
"""
import argparse
import datetime as dt
import gzip
import json
import os
import re
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "bar-ai" / "data"
CONFIG = DATA / "config.json"
GAMES = DATA / "games.json"
VERSIONS = DATA / "versions.json"

DEFAULT_DEMO_DIRS = [
    # Windows, default installer
    "~/AppData/Local/Programs/Beyond-All-Reason/data/demos",
    "~/Documents/Beyond All Reason/data/demos",
    # Linux AppImage / flatpak
    "~/.local/state/Beyond All Reason/demos",
    "~/.var/app/info.beyondallreason.bar/data/demos",
]


# ---------------------------------------------------------------- replay parsing

HEADER = struct.Struct("<16sii256s16sQ" + "i" * 12)


class ReplayError(Exception):
    pass


def read_replay(path):
    """Return (header dict, script text, winning ally teams) for a .sdfz/.sdf file."""
    raw = Path(path).read_bytes()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    if len(raw) < HEADER.size or not raw.startswith(b"spring demo file"):
        raise ReplayError("not a replay file")
    (magic, version, header_size, version_str, game_id, unix_time,
     script_size, stream_size, game_time, wallclock, num_players,
     pstat_size, pstat_elem, num_teams, tstat_size, tstat_elem,
     tstat_period, winners_size) = HEADER.unpack_from(raw, 0)
    script = raw[header_size:header_size + script_size].decode("utf-8", "replace")
    # After the script and the demo stream comes the list of winning ally teams.
    w0 = header_size + script_size + stream_size
    winners = list(raw[w0:w0 + winners_size]) if winners_size > 0 else []
    header = {
        "demoVersion": version,
        "engine": version_str.split(b"\0", 1)[0].decode("ascii", "replace"),
        "gameId": game_id.hex(),
        "unixTime": unix_time,
        "gameTime": game_time,
    }
    return header, script, winners


def parse_script(text):
    """Parse a start script ([SECTION] { key=value; ... }) into nested dicts, keys lowercased."""
    root, stack, pending = {}, [], None
    cur = root
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("//"):
            continue
        m = re.match(r"^\[(.+?)\]\s*(\{)?$", line)
        if m:
            pending = m.group(1).lower()
            if m.group(2):
                cur[pending] = {}
                stack.append(cur)
                cur = cur[pending]
                pending = None
            continue
        if line == "{" and pending is not None:
            cur[pending] = {}
            stack.append(cur)
            cur = cur[pending]
            pending = None
            continue
        if line.startswith("}"):
            if stack:
                cur = stack.pop()
            continue
        m = re.match(r"^([^=]+)=(.*?);?$", line)
        if m:
            cur[m.group(1).strip().lower()] = m.group(2).strip()
    return root.get("game", root)


def number(v, default=None):
    if v is None:
        return default
    m = re.search(r"-?\d+(?:\.\d+)?", str(v))
    return float(m.group(0)) if m else default


def is_ours(ai, ai_names):
    """An AI slot is ours when its name or short name contains one of the configured names."""
    text = (ai.get("name", "") + " " + ai.get("shortname", "")).lower()
    return any(n in text for n in ai_names)


def game_from_replay(path, ai_names, short_minutes=5):
    header, script, winners = read_replay(path)
    g = parse_script(script)
    sections = lambda prefix: {k: v for k, v in g.items() if isinstance(v, dict) and re.fullmatch(prefix + r"\d+", k)}
    teams = sections("team")
    ais = sections("ai")
    players = sections("player")

    def ally_of(team_no):
        t = teams.get("team%s" % team_no, {})
        return int(number(t.get("allyteam"), -1))

    ours = [a for a in ais.values() if is_ours(a, ai_names)]
    if not ours:
        return None
    ai_ally = ally_of(ours[0].get("team"))
    version = (ours[0].get("version") or "").strip() or "unknown"

    def person(p):
        return {
            "name": p.get("name", "?"),
            "rating": number(p.get("skill")),
            "uncertainty": number(p.get("skilluncertainty")),
        }

    teammates, opponents = [], []
    for p in players.values():
        if str(p.get("spectator", "0")) == "1":
            continue
        (teammates if ally_of(p.get("team")) == ai_ally else opponents).append(person(p))
    other_ais = [
        {"name": a.get("name") or a.get("shortname", "AI"), "ai": True}
        for a in ais.values()
        if a not in ours and ally_of(a.get("team")) != ai_ally
    ]
    if not opponents and not other_ais:
        return None  # nobody on the other side

    result = "unknown"  # left or stopped before anyone won
    if winners:
        result = "win" if ai_ally in winners else "loss"
    if header["gameTime"] < short_minutes * 60:
        result = "short"  # people left early: listed, but not counted
    start = dt.datetime.fromtimestamp(header["unixTime"], dt.timezone.utc) if header["unixTime"] else \
        dt.datetime.fromtimestamp(Path(path).stat().st_mtime, dt.timezone.utc)
    return {
        "id": Path(path).name,  # the replay file name, as in match_data.py's matches.json
        "gameId": header["gameId"],
        "date": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "map": g.get("mapname", "Unknown map"),
        "durationSec": header["gameTime"],
        "aiVersion": version,
        "aiSlots": len(ours),
        "result": result,
        "teammates": teammates,
        "opponents": opponents + other_ais,
        "vs": "people" if opponents else "ai",
        "source": "replay",
    }


# ---------------------------------------------------------------- data files

def load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def save(path, data):
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def demo_dirs(cfg, extra):
    dirs = list(extra) + cfg.get("demoFolders", []) + DEFAULT_DEMO_DIRS
    seen, out = set(), []
    for d in dirs:
        p = Path(os.path.expandvars(os.path.expanduser(d)))
        if p.is_dir() and p.resolve() not in seen:
            seen.add(p.resolve())
            out.append(p)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--demos", action="append", default=[])
    ap.add_argument("--version-note")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--git", action="store_true")
    args = ap.parse_args()

    cfg = load(CONFIG, {})
    ai_names = {n.lower() for n in cfg.get("aiNames", ["barbariq"])}
    data = load(GAMES, {"games": []})
    if data.get("sample"):
        print("Removing the sample games (first real import).")
        data = {"games": []}
    known = {g["id"]: g for g in data["games"]}

    dirs = demo_dirs(cfg, args.demos)
    if not dirs:
        sys.exit("No replay folder found. Pass --demos \"C:/path/to/Beyond-All-Reason/data/demos\" "
                 "or add it to demoFolders in bar-ai/data/config.json.")

    added, skipped, errors = [], 0, 0
    for d in dirs:
        print("Reading", d)
        for f in sorted(d.rglob("*.sdf*")):
            try:
                game = game_from_replay(f, ai_names, cfg.get("shortGameMinutes", 5))
            except Exception as e:  # damaged or unfinished replay
                errors += 1
                print("  skipped %s: %s" % (f.name, e))
                continue
            if not game:
                skipped += 1
                continue
            old = known.get(game["id"])
            if old and old.get("source") == "replay":
                continue
            if old:  # listed by match_data.py without ratings: replace with the full replay
                data["games"].remove(old)
            known[game["id"]] = game
            added.append(game)
            print("  + %s  %-28s %-6s v%s vs %s" % (
                game["date"][:16].replace("T", " "), game["map"][:28], game["result"], game["aiVersion"],
                ", ".join(o["name"] for o in game["opponents"])))

    data["games"].extend(added)
    data["games"].sort(key=lambda g: g["date"])
    data["updated"] = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    # Versions: record the first time each version was seen.
    versions = load(VERSIONS, {"versions": []})
    if versions.get("sample"):
        versions = {"versions": []}
    by_name = {v["version"]: v for v in versions["versions"]}
    for g in data["games"]:
        v = by_name.get(g["aiVersion"])
        if not v:
            v = by_name[g["aiVersion"]] = {"version": g["aiVersion"], "firstSeen": g["date"], "notes": ""}
            versions["versions"].append(v)
        elif g["date"] < v["firstSeen"]:
            v["firstSeen"] = g["date"]
    versions["versions"].sort(key=lambda v: v["firstSeen"])
    if args.version_note and versions["versions"]:
        latest = versions["versions"][-1]
        latest["notes"] = (latest["notes"] + "\n" if latest["notes"] else "") + args.version_note

    print("\n%d new game(s), %d total. %d replay(s) without Barbariq, %d unreadable."
          % (len(added), len(data["games"]), skipped, errors))
    if args.dry_run:
        print("Dry run: nothing written.")
        return
    save(GAMES, data)
    save(VERSIONS, versions)
    print("Wrote", GAMES.relative_to(ROOT), "and", VERSIONS.relative_to(ROOT))

    if args.git:
        subprocess.run(["git", "-C", str(ROOT), "add", "bar-ai/data"], check=True)
        msg = "Barbariq stats: %d new game(s)" % len(added)
        if subprocess.run(["git", "-C", str(ROOT), "commit", "-m", msg]).returncode == 0:
            subprocess.run(["git", "-C", str(ROOT), "push"], check=True)


if __name__ == "__main__":
    main()

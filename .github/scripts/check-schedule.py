#!/usr/bin/env python3
"""Fails if the sound timetable double-books a person, a room or the studio.

Reads the DATA array in sound/index.html. Two lectures clash when they fall on
the same day, their times overlap, and they are for a different level or group.
A person or room clash is an error and stops the deploy. The studio also takes
one practical course a day: two different courses booked into it on the same
day are an error even when their times do not overlap, because each needs the
studio set up for it. Office hours must fall on a day the person does not
teach (supervising the graduation project does not count as teaching).

Run with --json to print the clashes as JSON (used by the schedule editor tests).
"""
import itertools
import json
import re
import sys
from pathlib import Path

PROJECT = "مشروع"
PAGE = Path(__file__).resolve().parents[2] / "sound" / "index.html"
TITLE = re.compile(r"^\s*(أ\.م\.د|ا\.م\.د|أ\.د|ا\.د|م\.د|م\.م|د|م)\s*/\s*")
ROOM = re.compile(r"قاعة|مدرج|استديو")


def load(page=PAGE):
    text = page.read_text(encoding="utf-8")
    m = re.search(r"const DATA = (\[.*?\]);\n", text, re.S)
    if not m:
        sys.exit(f"Could not find the DATA array in {page}.")
    return json.loads(m.group(1))


def person_key(name):
    """One key per person, whatever title or spelling the sheet used."""
    s = TITLE.sub("", name.strip())
    s = re.sub("[أإآ]", "ا", s).replace("ى", "ي").replace("ة", "ه")
    return re.sub(r"\s+", "", s)


def hours(text):
    """'12-3' -> (12, 15). Afternoon hours are written 1-8 on the sheet."""
    a, b = (int(x) for x in re.split(r"\s*-\s*", text.strip()))
    fix = lambda h: h + 12 if h < 9 else h
    return fix(a), fix(b)


def parse(entry):
    slot = hours(entry["slot"])
    people, rooms, span, bad_time = [], [], slot, None
    for line in entry["lines"][1:]:
        line = line.strip()
        if re.fullmatch(r"\d{1,2}\s*-\s*\d{1,2}", line):
            t = hours(line)
            # A time outside its own slot is a copying mistake on the sheet: trust the slot.
            if slot[0] <= t[0] and t[1] <= slot[1]:
                span = t
            else:
                bad_time = line
        elif ROOM.search(line):
            # 'قاعة 504/استديو' is room 504 plus the studio.
            rooms += [r.strip() for r in line.split("/") if r.strip()]
        elif "/" in line:
            people += [p.strip() for p in re.split(r"\s+-\s+", line) if p.strip()]
    return {"entry": entry, "people": people, "rooms": rooms, "span": span, "bad_time": bad_time}


def clashes(data):
    rows = [parse(e) for e in data]
    found = [{"type": "time", "who": r["bad_time"], "a": r["entry"], "b": None} for r in rows if r["bad_time"]]
    for a, b in itertools.combinations(rows, 2):
        ea, eb = a["entry"], b["entry"]
        if ea["day"] != eb["day"]:
            continue
        if ea["level"] == eb["level"] and ea["kind"] == eb["kind"]:
            continue
        if not (a["span"][0] < b["span"][1] and b["span"][0] < a["span"][1]):
            continue
        # Graduation-project supervision runs alongside teaching, so it never
        # makes a person clash; its time still counts for rooms and studio.
        project = PROJECT in (ea["lines"][0], eb["lines"][0])
        pa = {person_key(p): p for p in a["people"]} if not project else {}
        pb = {person_key(p) for p in b["people"]}
        for key in sorted(pa.keys() & pb):
            found.append({"type": "person", "who": pa[key], "a": ea, "b": eb})
        ra = {re.sub(r"\s+", "", r) for r in a["rooms"]}
        rb = {re.sub(r"\s+", "", r) for r in b["rooms"]}
        for room in sorted(ra & rb):
            found.append({"type": "room", "who": room, "a": ea, "b": eb})
    studio = [r for r in rows if any("استديو" in x for x in r["rooms"])]
    for a, b in itertools.combinations(studio, 2):
        ea, eb = a["entry"], b["entry"]
        same_course = ea["level"] == eb["level"] and ea["lines"][0] == eb["lines"][0]
        if ea["day"] == eb["day"] and not same_course and ea["slot"] != eb["slot"]:
            found.append({"type": "studio", "who": "studio", "a": ea, "b": eb})
    return found


def load_office(page=PAGE):
    """(day, person) pairs from the OFFICE array: { day: "...", people: [...] }."""
    text = page.read_text(encoding="utf-8")
    m = re.search(r"const OFFICE = \[(.*?)\];", text, re.S)
    if not m:
        return []
    pairs = []
    for day, people in re.findall(r'day:\s*"([^"]+)",\s*people:\s*\[([^\]]*)\]', m.group(1)):
        pairs += [(day, p) for p in re.findall(r'"([^"]+)"', people)]
    return pairs


def office_clashes(data, office):
    """Office hours on a day the person teaches, or for a name no lecture uses."""
    teaching = {}
    for e in data:
        if e["lines"][0] == PROJECT:
            continue
        for p in parse(e)["people"]:
            teaching.setdefault(person_key(p), set()).add(e["day"])
    found = []
    for day, who in office:
        days = teaching.get(person_key(who))
        if days is None:
            found.append({"type": "office-name", "who": who, "day": day})
        elif day in days:
            found.append({"type": "office", "who": who, "day": day})
    return found


def describe(e):
    return f"المستوى {e['level']} ({e['kind']}) {e['lines'][0]} {e['slot']}"


def main():
    data = load()
    found = clashes(data)
    if "--json" in sys.argv:
        print(json.dumps(found, ensure_ascii=False, indent=2))
        return
    people = [c for c in found if c["type"] == "person"]
    rooms = [c for c in found if c["type"] == "room"]
    studio = [c for c in found if c["type"] == "studio"]
    for c in found:
        if c["type"] == "time":
            print(f"::warning::Time {c['who']} is outside its slot, {c['a']['day']}: {describe(c['a'])}")
    for c in rooms:
        print(f"::error::Room {c['who']} is booked twice on {c['a']['day']}: {describe(c['a'])} | {describe(c['b'])}")
    for c in studio:
        print(f"::error::Two practical courses share the studio on {c['a']['day']}: {describe(c['a'])} | {describe(c['b'])}")
    for c in people:
        print(f"::error::{c['who']} is booked twice on {c['a']['day']}: {describe(c['a'])} | {describe(c['b'])}")
    office = office_clashes(data, load_office())
    for c in office:
        if c["type"] == "office":
            print(f"::error::{c['who']} has office hours on {c['day']}, a day they teach. Move them to a free day.")
        else:
            print(f"::warning::{c['who']} has office hours on {c['day']} but teaches no lecture under that name.")
    busy = [c for c in office if c["type"] == "office"]
    errors = len(people) + len(rooms) + len(studio) + len(busy)
    if errors:
        sys.exit(f"{errors} clash(es) in sound/index.html "
                 f"({len(people)} person, {len(rooms)} room, {len(studio)} studio, {len(busy)} office hours). "
                 "Fix them before publishing.")
    print("Schedule OK: no person, room, studio or office-hours clashes.")


if __name__ == "__main__":
    main()

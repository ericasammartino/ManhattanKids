#!/usr/bin/env python3
"""Apply Session 14 catalog edits, restore age-level summer camp sessions, then group camps."""

from __future__ import annotations

import csv
import json
import re
from collections import defaultdict
from copy import deepcopy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
CSV_PATH = Path(
    "/cursor/stores/bc-696397a0-dcb0-413a-87ec-e05bb04a2c84/media/session14-camps/manual-entry-session-14.csv"
)

ORG_ALIASES = {
    "the baseball center nyc": "The Baseball Center",
    "robofun": "Robofun",
    "playday": "PLAYDAY UWS",
    "soccer stars": "Super Soccer Stars",
    "wise wonder enrichment – uws": "Wise Wonder Enrichment",
    "wise wonder enrichment – w59th": "Wise Wonder Enrichment",
    "uws kenshikai karate & bjj": "Upper West Side Brazilian Jiu-Jitsu / Kenshikai",
}

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
DAY_ALIASES = {
    "monday": "Monday",
    "mon": "Monday",
    "tuesday": "Tuesday",
    "tue": "Tuesday",
    "tues": "Tuesday",
    "wednesday": "Wednesday",
    "wed": "Wednesday",
    "thursday": "Thursday",
    "thu": "Thursday",
    "thur": "Thursday",
    "thurs": "Thursday",
    "friday": "Friday",
    "fri": "Friday",
    "saturday": "Saturday",
    "sat": "Saturday",
    "sunday": "Sunday",
    "sun": "Sunday",
}

PLAYDAY_DROPIN = {
    "Drawing & Painting",
    "Mixed Media",
    "Doodle Hour",
    "Sculpture",
    "Bookmaking",
    "Watercolor World",
    "Little Architects",
    "Color Explosion",
    "Paper Play",
    "Printmaking",
    "Collage Creations",
    "Cartooning",
    "Create a Character",
}


def load_json(name: str):
    return json.loads((DATA / name).read_text())


def write_json(name: str, data) -> None:
    (DATA / name).write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def norm(value: str | None) -> str:
    return re.sub(r"\s+", " ", (value or "").replace("\u2019", "'").replace("\u2018", "'")).strip().lower()


def canon_org(name: str) -> str:
    return ORG_ALIASES.get(norm(name), name.strip())


def text(value) -> str | None:
    if value is None:
        return None
    s = str(value).strip()
    return s or None


def num(value) -> float | int | None:
    s = text(value)
    if not s:
        return None
    cleaned = re.sub(r"[^0-9.]", "", s)
    if not cleaned:
        return None
    n = float(cleaned)
    return int(n) if n.is_integer() else n


def parse_price(value) -> float | int | None:
    s = text(value)
    if not s:
        return None
    m = re.search(r"(\d+(?:\.\d+)?)", s.replace(",", ""))
    if not m:
        return None
    n = float(m.group(1))
    return int(n) if n.is_integer() else n


def to24h(value) -> str | None:
    s = text(value)
    if not s:
        return None
    m = re.match(r"^(\d{1,2}):(\d{2})\s*(AM|PM)?$", s, re.I)
    if not m:
        return s
    h = int(m.group(1))
    minute = m.group(2)
    ap = (m.group(3) or "").upper()
    if ap == "PM" and h < 12:
        h += 12
    if ap == "AM" and h == 12:
        h = 0
    return f"{h:02d}:{minute}"


def expand_days(raw: str | None) -> list[str | None]:
    if not raw or not raw.strip() or raw.strip().lower() == "none":
        return [None]
    lower = raw.strip().lower()
    if re.search(r"\b(every\s*day|daily|all\s*week|7\s*days?)\b", lower):
        return list(DAYS)
    if re.search(r"\bweekdays?\b", lower):
        return DAYS[:5]
    found: set[str] = set()
    token = r"monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thur|thu|fri|sat|sun"
    for m in re.finditer(rf"\b({token})\.?\s*(?:[–—-]|to|thru|through)\s*({token})\.?\b", lower):
        start = DAY_ALIASES[m.group(1)]
        end = DAY_ALIASES[m.group(2)]
        si, ei = DAYS.index(start), DAYS.index(end)
        if si <= ei:
            found.update(DAYS[si : ei + 1])
        else:
            found.update(DAYS[si:])
            found.update(DAYS[: ei + 1])
    for m in re.finditer(rf"\b({token})\.?\b", lower):
        found.add(DAY_ALIASES[m.group(1)])
    if not found:
        return [raw.strip()]
    return [d for d in DAYS if d in found]


def max_id(rows, key: str) -> int:
    best = 0
    for row in rows:
        raw = str(row.get(key) or "")
        digits = re.sub(r"\D", "", raw)
        if digits:
            best = max(best, int(digits))
    return best


def pad_id(prefix: str, n: int) -> str:
    return f"{prefix}-{n:04d}" if n < 10000 else f"{prefix}-{n}"


def apply_catalog_edits(acts, sessions):
    org_by_id = {o["Organization ID"]: o["Organization Name"] for o in load_json("organizations.json")}

    # Bonjour mini-camp rename / replacement
    remove_names = {
        "Mini-Camp – Midwinter Recess (daily)",
        "Mini-Camp – Spring Recess (daily)",
    }
    remove_ids = {
        a["Activity ID"]
        for a in acts
        if org_by_id.get(a["Organization ID"]) == "Bonjour" and a["Activity Name"] in remove_names
    }
    template = next(a for a in acts if a["Activity ID"] in remove_ids)
    template_session = next(s for s in sessions if s["Activity ID"] == template["Activity ID"])

    acts = [a for a in acts if a["Activity ID"] not in remove_ids]
    sessions = [s for s in sessions if s["Activity ID"] not in remove_ids]

    next_act = max_id(acts, "Activity ID") + 1
    next_sess = max_id(sessions, "Session ID") + 1
    new_act = deepcopy(template)
    new_id = pad_id("ACT", next_act)
    new_act["Activity ID"] = new_id
    new_act["Activity Name"] = "Mini-Camp – Midwinter Recess (single day)"
    acts.append(new_act)

    # CSV dates for the replacement listing
    csv_rows = list(csv.DictReader(CSV_PATH.open(encoding="utf-8-sig")))
    day_for = {
        "Feb 15, 2027": ("Monday", "2/15/27"),
        "Feb 16, 2027": ("Tuesday", "2/16/27"),
        "Feb 17, 2027": ("Wednesday", "2/17/27"),
        "Feb 18, 2027": ("Thursday", "2/18/27"),
        "Feb 19, 2027": ("Friday", "2/19/27"),
        "Apr 26, 2027": ("Monday", "4/26/27"),
        "Apr 27, 2027": ("Tuesday", "4/27/27"),
        "Apr 28, 2027": ("Wednesday", "4/28/27"),
        "Apr 29, 2027": ("Thursday", "4/29/27"),
        "Apr 30, 2027": ("Friday", "4/30/27"),
    }
    added = 0
    for row in csv_rows:
        if row["Organization"] != "Bonjour":
            continue
        if row["Class/Session Name"] != "Mini-Camp – Midwinter Recess (single day)":
            continue
        date_label = row["Session Dates (as shown)"].strip()
        day, notes = day_for[date_label]
        sess = deepcopy(template_session)
        sess["Session ID"] = pad_id("SES", next_sess)
        sess["Activity ID"] = new_id
        sess["Days of the Week"] = day
        sess["Session Name"] = f"{day} · 09:00–16:00"
        sess["Price Notes"] = notes
        sessions.append(sess)
        next_sess += 1
        added += 1
    if added != 10:
        raise SystemExit(f"Expected 10 Bonjour single-day rows, got {added}")

    # Color Me Mine gingerbread removal
    ginger_ids = {
        a["Activity ID"]
        for a in acts
        if a["Activity Name"] == "Gingerbread House Painting"
        and org_by_id.get(a["Organization ID"]) == "Color Me Mine"
    }
    acts = [a for a in acts if a["Activity ID"] not in ginger_ids]
    sessions = [s for s in sessions if s["Activity ID"] not in ginger_ids]

    # Children's Acting Academy session removals
    caa_ids = {
        a["Activity Name"]: a
        for a in acts
        if org_by_id.get(a["Organization ID"]) == "Children's Acting Academy"
    }
    drop_slots = {
        ("Acting", "Tuesday", "17:00", "Spring 2027"),
        ("Acting", "Thursday", "16:30", "Spring 2027"),
        ("Creative Drama", "Saturday", "10:30", "Spring 2027"),
        ("Performing Arts Audition Prep", "Monday", "17:00", "Winter 2026–27"),
    }
    kept_sessions = []
    removed_caa = 0
    for s in sessions:
        act = next((a for a in acts if a["Activity ID"] == s["Activity ID"]), None)
        if not act or org_by_id.get(act["Organization ID"]) != "Children's Acting Academy":
            kept_sessions.append(s)
            continue
        slot = (
            act["Activity Name"],
            s.get("Days of the Week"),
            s.get("Start Time"),
            s.get("Price Notes"),
        )
        if slot in drop_slots:
            removed_caa += 1
            continue
        kept_sessions.append(s)
    sessions = kept_sessions
    if removed_caa != 4:
        raise SystemExit(f"Expected 4 CAA session removals, got {removed_caa}")
    audition = caa_ids["Performing Arts Audition Prep"]
    audition["Price Minimum"] = 125
    audition["Price Maximum"] = 125

    # Playday drop-in registration
    playday_updated = 0
    for a in acts:
        if org_by_id.get(a["Organization ID"]) == "PLAYDAY UWS" and a["Activity Name"] in PLAYDAY_DROPIN:
            a["Registration Requirement"] = "No Registration Required"
            playday_updated += 1
    if playday_updated != 13:
        raise SystemExit(f"Expected 13 Playday drop-in listings, got {playday_updated}")

    print(
        f"Catalog edits: Bonjour +1/-2, Color Me Mine -{len(ginger_ids)}, "
        f"CAA sessions -{removed_caa}, Playday registration {playday_updated}"
    )
    return acts, sessions


def rebuild_summer_camp_sessions(acts, sessions):
    """Keep current summer camp listings, but restore age-specific session rows from the CSV."""
    orgs = load_json("organizations.json")
    org_by_id = {o["Organization ID"]: o["Organization Name"] for o in orgs}
    csv_rows = [
        r
        for r in csv.DictReader(CSV_PATH.open(encoding="utf-8-sig"))
        if (r.get("Format") or "").strip() == "Summer Camp"
    ]

    camp_acts = [a for a in acts if (a.get("Activity Type") or "") == "Summer Camp"]
    camp_ids = {a["Activity ID"] for a in camp_acts}
    sessions = [s for s in sessions if s["Activity ID"] not in camp_ids]

    by_key = {}
    for a in camp_acts:
        org = org_by_id.get(a["Organization ID"])
        by_key[(org, a["Activity Name"].strip().lower())] = a

    next_sess = max_id(sessions, "Session ID") + 1
    unmatched = []
    created = 0
    for row in csv_rows:
        org = canon_org(row["Organization"])
        name = row["Class/Session Name"].strip()
        act = by_key.get((org, name.lower()))
        if not act:
            unmatched.append((org, name))
            continue
        days = expand_days(text(row.get("Day(s)")))
        start = to24h(row.get("Start Time"))
        end = to24h(row.get("End Time"))
        dates = text(row.get("Session Dates (as shown)"))
        price = parse_price(row.get("Price"))
        age_min = num(row.get("Minimum Age"))
        age_max = num(row.get("Maximum Age"))
        freq = None
        priced = text(row.get("Priced Per"))
        if priced:
            freq = re.sub(r"^per\s+", "", priced.strip().lower())
        cost = text(row.get("Price"))
        if cost and re.fullmatch(r"\d+(?:\.\d+)?", cost):
            cost = f"${cost}"
        source = text(row.get("Website")) or act.get("Registration URL")
        for day in days:
            sess = {
                "Session ID": pad_id("SES", next_sess),
                "Activity ID": act["Activity ID"],
                "Location ID": act["Default Location ID"],
                "Session Name": " · ".join(
                    p for p in [day, f"{start}–{end}" if start and end else None] if p
                )
                or name,
                "Start Date": None,
                "End Date": None,
                "Start Time": start,
                "End Time": end,
                "Days of the Week": day,
                "Schedule Pattern": "Seasonal",
                "Minimum Age Override": age_min,
                "Maximum Age Override": age_max,
                "Price Amount": price,
                "Cost Structure": cost,
                "Frequency": freq,
                "Price Notes": dates,
                "Availability": "Available",
                "Registration Opens": None,
                "Registration Closes": None,
                "Registration URL": source,
                "Status": "Active",
                "Source URL": source,
                "Last Verified": None,
                "Description": text(row.get("Class Description")) or act.get("Description"),
                "Notes": text(row.get("Notes")) or act.get("Notes"),
            }
            sessions.append(sess)
            next_sess += 1
            created += 1

        # Widen ages/prices from CSV age variants
        if age_min is not None:
            prev = act.get("Age Minimum")
            act["Age Minimum"] = age_min if prev is None else min(prev, age_min)
        if age_max is not None:
            prev = act.get("Age Maximum")
            act["Age Maximum"] = age_max if prev is None else max(prev, age_max)
        if price is not None:
            prev_min = act.get("Price Minimum")
            prev_max = act.get("Price Maximum")
            act["Price Minimum"] = price if prev_min is None else min(prev_min, price)
            act["Price Maximum"] = price if prev_max is None else max(prev_max, price)

    if unmatched:
        uniq = sorted(set(unmatched))
        print("Unmatched summer camp CSV rows (kept current listing if any):")
        for item in uniq:
            print("  ", item)
    print(f"Rebuilt {created} summer camp sessions from CSV with age bands")
    return acts, sessions


OPTION_SPLIT = re.compile(r"\s*[–—]\s*")


def parent_name_for(org: str, name: str) -> str | None:
    if org == "AoPS Academy":
        return None
    if org == "Marlene Meyerson JCC Manhattan":
        if name.startswith("Day Camp"):
            return "Day Camp"
        if name.startswith("Sports"):
            return "Sports"
        if name.startswith("Dance"):
            return "Dance"
        if name.startswith("Cooking"):
            return "Cooking"
    if org == "Broadway Dance Center Children & Teens" and name.startswith("Summer Dance Camp"):
        return "Summer Dance Camp"
    if org == "Kidville":
        if name.startswith("Blue Whales"):
            return "Blue Whales Camp"
        if name.startswith("Lions"):
            return "Lions Camp"
        if name.startswith("Elephants"):
            return "Elephants Camp"
    if org == "The Baseball Center" and "Baseball Camp" in name:
        return "Summer Baseball Camp"
    if org == "Robofun" and "Summer Camp" in name:
        return OPTION_SPLIT.split(name)[0].strip()
    if org == "Chess Max Academy" and name.startswith("Summer Chess Camp"):
        return "Summer Chess Camp"
    if org == "Bonjour":
        if name.startswith("French"):
            return "French Immersion Camp"
        if name.startswith("Spanish"):
            return "Spanish Immersion Camp"
    if org == "West Side YMCA":
        m = re.match(r"^(.*) – Session \d+$", name)
        if m:
            return m.group(1)
    if org == "Kids in the Game":
        m = re.match(r"^(UWS Summer Camp – (?:Teddies|K–7|K-7)) – Session \d+$", name)
        if m:
            return m.group(1)
    if org == "The Art Studio NY" and name.startswith("Art Safari"):
        return "Art Safari"
    if org == "Russian Children Studio" and "Week" in name:
        return re.sub(r"\s*[–—-]\s*Week\s+\d+\s*$", "", name).strip()
    if org == "Children's Acting Academy" and "Younger Section" in name or (
        org == "Children's Acting Academy" and "Older Section" in name
    ):
        return "Acting & Performing Arts Camp"
    if org == "Kids of Summer Sports NYC" and name.startswith("Rookie Sports Camp"):
        return "Rookie Sports Camp"
    if org == "New York Empire Baseball" and name.startswith("Summer Baseball Day Camp"):
        return "Summer Baseball Day Camp"
    if org == "Tim Morehouse Fencing Club" and name.startswith("Summer Fencing Camp"):
        return "Summer Fencing Camp"
    return None


def option_label(parent: str, original: str, session: dict) -> str:
    rest = original
    if original.lower().startswith(parent.lower()):
        rest = original[len(parent) :].lstrip(" –—-")
    bits = []
    if rest:
        bits.append(rest)
    amin = session.get("Minimum Age Override")
    amax = session.get("Maximum Age Override")
    if amin is not None or amax is not None:
        if amin is not None and amax is not None and amin == amax:
            bits.append(f"Ages {amin}")
        elif amin is not None and amax is not None:
            bits.append(f"Ages {amin}–{amax}")
        elif amin is not None:
            bits.append(f"Ages {amin}+")
    dates = text(session.get("Price Notes"))
    if dates and dates.lower() not in (rest or "").lower() and "week" not in (rest or "").lower():
        bits.append(dates)
    elif dates and "Week" not in (rest or "") and "Session" not in (rest or ""):
        # Keep week dates visible for half/full packages that share a season span.
        if dates not in bits:
            bits.append(dates)
    return " · ".join(bits) if bits else original


def group_summer_camps(acts, sessions):
    orgs = load_json("organizations.json")
    org_by_id = {o["Organization ID"]: o["Organization Name"] for o in orgs}
    sess_by_act = defaultdict(list)
    for s in sessions:
        sess_by_act[s["Activity ID"]].append(s)

    groups: dict[tuple[str, str], list] = defaultdict(list)
    for a in acts:
        if (a.get("Activity Type") or "") != "Summer Camp":
            continue
        org = org_by_id.get(a["Organization ID"], "")
        parent = parent_name_for(org, a["Activity Name"])
        if not parent:
            continue
        groups[(a["Organization ID"], parent)].append(a)

    before_counts = defaultdict(int)
    after_counts = defaultdict(int)
    for a in acts:
        if (a.get("Activity Type") or "") == "Summer Camp":
            before_counts[org_by_id.get(a["Organization ID"], "?")] += 1

    remove_ids = set()
    grouped_report = []
    for (org_id, parent), members in groups.items():
        org = org_by_id.get(org_id, org_id)
        if len(members) < 2 and members[0]["Activity Name"] == parent:
            continue
        members = sorted(members, key=lambda a: a["Activity Name"])
        original_names = {m["Activity ID"]: m["Activity Name"] for m in members}
        keeper = members[0]
        keeper_id = keeper["Activity ID"]
        ages_min = [a.get("Age Minimum") for a in members if a.get("Age Minimum") is not None]
        ages_max = [a.get("Age Maximum") for a in members if a.get("Age Maximum") is not None]
        prices_min = [a.get("Price Minimum") for a in members if a.get("Price Minimum") is not None]
        prices_max = [a.get("Price Maximum") for a in members if a.get("Price Maximum") is not None]
        keeper["Activity Name"] = parent
        if ages_min:
            keeper["Age Minimum"] = min(ages_min)
        if ages_max:
            keeper["Age Maximum"] = max(ages_max)
        if prices_min:
            keeper["Price Minimum"] = min(prices_min)
        if prices_max:
            keeper["Price Maximum"] = max(prices_max)
        notes = []
        for m in members:
            n = text(m.get("Notes"))
            if n and n not in notes:
                notes.append(n)
        if notes:
            keeper["Notes"] = " · ".join(notes[:3])
        for m in members:
            for s in sess_by_act[m["Activity ID"]]:
                s["Activity ID"] = keeper_id
                s["Option Label"] = option_label(parent, original_names[m["Activity ID"]], s)
            if m["Activity ID"] != keeper_id:
                remove_ids.add(m["Activity ID"])
        grouped_report.append((org, parent, len(members), keeper_id))

    acts = [a for a in acts if a["Activity ID"] not in remove_ids]
    sessions = [s for s in sessions if s["Activity ID"] not in remove_ids or True]
    # sessions already retargeted; drop none unless activity missing
    live_ids = {a["Activity ID"] for a in acts}
    sessions = [s for s in sessions if s["Activity ID"] in live_ids]

    for a in acts:
        if (a.get("Activity Type") or "") == "Summer Camp":
            after_counts[org_by_id.get(a["Organization ID"], "?")] += 1

    print("Grouped summer camps:")
    for org, parent, n, kid in grouped_report:
        print(f"  {org}: {n} → {parent} ({kid})")
    print("Summer camp listing counts:")
    for org in sorted(set(before_counts) | set(after_counts)):
        if before_counts[org] != after_counts[org]:
            print(f"  {org}: {before_counts[org]} → {after_counts[org]}")
    return acts, sessions, dict(before_counts), dict(after_counts)


def main():
    acts = load_json("activities.json")
    sessions = load_json("sessions.json")
    acts, sessions = apply_catalog_edits(acts, sessions)
    acts, sessions = rebuild_summer_camp_sessions(acts, sessions)
    acts, sessions, before, after = group_summer_camps(acts, sessions)
    write_json("activities.json", acts)
    write_json("sessions.json", sessions)
    print("Wrote activities", len(acts), "sessions", len(sessions))
    report = {"before": before, "after": after}
    Path("/tmp/session14-group-counts.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()

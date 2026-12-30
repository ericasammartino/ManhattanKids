#!/usr/bin/env python3
"""
Sync organization-profiles.json from Primary Database Organizations sheet.

- Prefer Manual Entry / organizations.json IDs when name matches (afterschool linking).
- Do not touch activities/sessions.
- Keep existing logos/photos unless a better local public/ asset is wired in LOGO_MAP / PHOTO_MAP.
- Conservancy logos: Central Park playgrounds → CPC; Riverside playgrounds → RPC.
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

try:
    import openpyxl
except ImportError:
    sys.path.insert(0, "/home/ubuntu/.local/lib/python3.12/site-packages")
    import openpyxl

ROOT = Path(__file__).resolve().parents[1]
PROFILES_PATH = ROOT / "src/data/organization-profiles.json"
ORGS_JSON_PATH = ROOT / "src/data/organizations.json"
XLSX_DEFAULT = Path(
    "/cursor/stores/bc-696397a0-dcb0-413a-87ec-e05bb04a2c84/uploads/"
    "Manhattan Kids Activities - Primary Database (38).xlsx"
)

# Explicit logo wiring for new/updated orgs (local public paths only).
LOGO_MAP: dict[str, tuple[str, str]] = {
    "school-of-math-new-york": ("/__cursor/assets/logos/school-of-math.png", "School of Math logo"),
    "wise-wonder-enrichment": ("/__cursor/assets/logos/wise-wonder.png", "Wise Wonder Enrichment logo"),
    "broadway-rise": ("/__cursor/assets/logos/broadway-rise.png", "Broadway Rise logo"),
    "the-marjorie-s-deane-little-theater": ("/__cursor/assets/logos/ymca.png", "West Side YMCA logo"),
    "shuffles": ("/__cursor/assets/logos/shuffles-nyc.png", "Shuffles logo"),
    "riverside-tennis-association": (
        "/__cursor/assets/logos/riverside-park-conservancy.png",
        "Riverside Park Conservancy logo",
    ),
    "arts-in-action-visual-program": ("/__cursor/assets/logos/arts-in-action.png", "Arts in Action Visual Program logo"),
    "west-side-ymca": ("/__cursor/assets/logos/ymca.png", "West Side YMCA logo"),
    "childrens-aid-frederick-douglass-community-center": (
        "/__cursor/assets/logos/childrens-aid.png",
        "Children's Aid logo",
    ),
    "goddard-riverside-lincoln-center": ("/__cursor/assets/logos/goddard-riverside.png", "Goddard Riverside logo"),
    "goddard-riverside-beacon": ("/__cursor/assets/logos/goddard-riverside.png", "Goddard Riverside logo"),
    "supermud-pottery": ("/__cursor/assets/logos/supermud.png", "Supermud Pottery logo"),
    "bloomingdale-library": ("/__cursor/assets/logos/bloomingdale-library.png", "Bloomingdale Library logo"),
    "st-agnes-library": ("/__cursor/assets/logos/st-agnes-library.png", "St. Agnes Library logo"),
    "wollman-rink": ("/__cursor/assets/logos/nyc-parks.png", "NYC Parks logo"),
    "riverside-library": ("/__cursor/assets/logos/riverside-library.png", "Riverside Library logo"),
    "zplayschool": ("/__cursor/assets/logos/z-play.png", "ZPlaySchool logo"),
    "writopia-lab-upper-west-side": ("/__cursor/assets/logos/writopia-lab.png", "Writopia Lab logo"),
    "tim-morehouse-fencing-club": ("/__cursor/assets/logos/tim-morehouse-fencing.png", "Tim Morehouse Fencing Club logo"),
    "nyc-elite-gymnastics": ("/__cursor/assets/logos/nyc-elite-gymnastics.png", "NYC Elite Gymnastics logo"),
    "elliotts-classes": ("/__cursor/assets/logos/elliotts-classes.png", "Elliott's Classes logo"),
    "central-park-tennis-center": ("/__cursor/assets/logos/central-park-tennis.png", "Central Park Tennis Center logo"),
    "harmony-by-karate": ("/__cursor/assets/logos/harmony-by-karate.png", "Harmony By Karate logo"),
    "broadway-taekwondo": ("/__cursor/assets/logos/broadway-taekwondo.png", "Broadway TaeKwonDo logo"),
    "broadway-dance-center-children-teens": (
        "/__cursor/assets/logos/broadway-dance-center.png",
        "Broadway Dance Center logo",
    ),
    "spotlight-kids-ny": ("/__cursor/assets/logos/spotlight-kids-ny.png", "Spotlight Kids NY logo"),
    "west-side-dance-studio": ("/__cursor/assets/logos/west-side-dance-studio.png", "West Side Dance Studio logo"),
    "dance-with-miss-rachel": ("/__cursor/assets/logos/dance-with-miss-rachel.png", "Dance with Miss Rachel logo"),
    "chess-max-academy": ("/__cursor/assets/logos/chess-max-academy.png", "Chess Max Academy logo"),
    "somath": ("/__cursor/assets/logos/school-of-math.png", "School of Math / SOMATH logo"),
    "bonjour": ("/__cursor/assets/logos/bonjour.png", "Bonjour logo"),
    "new-york-empire-baseball": ("/__cursor/assets/logos/ny-empire-baseball.png", "New York Empire Baseball logo"),
    "modern-martial-arts": ("/__cursor/assets/logos/modern-martial-arts.png", "Modern Martial Arts logo"),
    "steps-on-broadway-academy": ("/__cursor/assets/logos/steps-on-broadway.png", "Steps on Broadway Academy logo"),
    "baker-piano-studio": ("/__cursor/assets/logos/baker-piano-studio.png", "Baker Piano Studio logo"),
    "uws-piano-school": ("/__cursor/assets/logos/uws-piano.png", "UWS Piano School logo"),
    "upper-west-side-brazilian-jiu-jitsu-kenshikai": (
        "/__cursor/assets/logos/uws-brazilian-jiu-jitsu.png",
        "Upper West Side Brazilian Jiu-Jitsu / Kenshikai logo",
    ),
    "launch-funfit-kids": ("/__cursor/assets/logos/launch-math.png", "Launch Math logo"),
    "west-amadeus-music-studio": ("/__cursor/assets/logos/west-amadeus.png", "West Amadeus Music Studio logo"),
    "imagine-skateboarding": ("/__cursor/assets/logos/imagine-skateboarding.png", "Imagine Skateboarding logo"),
    "sayninja": ("/__cursor/assets/logos/say-ninja.png", "SayNinja logo"),
    "russian-children-studio": ("/__cursor/assets/logos/russian-children-studio.png", "Russian Children Studio logo"),
    "music-with-rivka": ("/__cursor/assets/logos/music-with-rivka.png", "Music with Rivka logo"),
    "abigail-lumsden-piano-studio": (
        "/__cursor/assets/logos/abigail-lumsden-piano-studio.png",
        "Abigail Lumsden Piano Studio logo",
    ),
    "aops-academy": ("/__cursor/assets/logos/aops-academy.png", "AoPS Academy logo"),
    "bloomingdale-family-program": (
        "/__cursor/assets/logos/bloomingdale-family-program.png",
        "Bloomingdale Family Program logo",
    ),
    "born-kickers": ("/__cursor/assets/logos/born-kickers.png", "Born Kickers logo"),
    "rocket-club-math": ("/__cursor/assets/logos/rocket-club-math.png", "Rocket Club logo"),
    "russian-school-of-mathematics": (
        "/__cursor/assets/logos/russian-school-of-mathematics.png",
        "Russian School of Mathematics logo",
    ),
    "stellar-soccer": ("/__cursor/assets/logos/stellar-soccer.png", "Stellar Soccer logo"),
    "west-side-soccer-league": (
        "/__cursor/assets/logos/west-side-soccer-league.png",
        "West Side Soccer League logo",
    ),
    "amc-84th-street-6": ("/__cursor/assets/logos/amc-84th-street-6.png", "AMC Theatres logo"),
}

# Featured photos already in public/ for new orgs (rare — most new orgs have logos only).
PHOTO_MAP: dict[str, tuple[str, str]] = {
    "broadway-taekwondo": (
        "/__cursor/assets/images/organizations/broadway-taekwondo.jpg",
        "Martial arts class at Broadway TaeKwonDo",
    ),
    "crossbar-coffee-food-soccer": (
        "/__cursor/assets/images/organizations/crossbar-coffee-food-soccer.jpg",
        "Toddlers playing soccer on indoor turf at Crossbar",
    ),
    "tim-morehouse-fencing-club": (
        "/__cursor/assets/images/organizations/tim-morehouse-fencing-club.jpg",
        "Young fencers and coaches from Tim Morehouse Fencing Club",
    ),
    "uws-piano-school": (
        "/__cursor/assets/images/organizations/uws-piano-school.jpg",
        "UWS Piano School students holding recital certificates",
    ),
    "upper-west-side-brazilian-jiu-jitsu-kenshikai": (
        "/__cursor/assets/images/organizations/upper-west-side-brazilian-jiu-jitsu-kenshikai.jpg",
        "Children practicing karate and Brazilian Jiu-Jitsu at Upper West Side Brazilian Jiu-Jitsu / Kenshikai",
    ),
    "west-side-dance-studio": (
        "/__cursor/assets/images/organizations/west-side-dance-studio.png",
        "Dance studio with a mirrored wall and gray floor",
    ),
    "wollman-rink": (
        "/__cursor/assets/images/organizations/wollman-rink.png",
        "Night view of skaters on Wollman Rink with the Manhattan skyline",
    ),
    "writopia-lab-upper-west-side": (
        "/__cursor/assets/images/organizations/writopia-lab-upper-west-side.jpg",
        "Writopia Lab logo on a pink illustrated background",
    ),
    "abraham-and-joseph-spector-playground": (
        "/__cursor/assets/images/organizations/abraham-and-joseph-spector-playground.jpg",
        "Aerial rendering of Abraham and Joseph Spector Playground",
    ),
    "amc-84th-street-6": (
        "/__cursor/assets/images/organizations/amc-84th-street-6.jpg",
        "AMC 84th Street 6 theater entrance at night",
    ),
    "school-of-math-new-york": (
        "/__cursor/assets/images/organizations/school-of-math-new-york.png",
        "School of Math storefront sign",
    ),
    "stellar-soccer": (
        "/__cursor/assets/images/organizations/stellar-soccer.jpg",
        "Young children practicing soccer outdoors with a coach",
    ),
    "central-park-zoo": (
        "/__cursor/assets/images/organizations/central-park-zoo.jpg",
        "Peacock inside a hexagonal aviary window at the Central Park Zoo",
    ),
    "heckscher-playground": (
        "/__cursor/assets/images/organizations/heckscher-playground.jpg",
        "Children playing on rocks and climbing structures at Heckscher Playground",
    ),
    "sol-bloom-playground": (
        "/__cursor/assets/images/organizations/sol-bloom-playground.jpg",
        "Colorful climbing structure and play panels at Sol Bloom Playground",
    ),
    "diana-ross-playground": (
        "/__cursor/assets/images/organizations/diana-ross-playground.jpg",
        "Children climbing wooden play structures at Diana Ross Playground",
    ),
    "ross-pinetum-playground": (
        "/__cursor/assets/images/organizations/ross-pinetum-playground.jpg",
        "Swings and exercise bars among the trees at Ross Pinetum Playground",
    ),
    "west-110th-street-playground": (
        "/__cursor/assets/images/organizations/west-110th-street-playground.jpg",
        "Climbing nets, swings, and rock outcrops at West 110th Street Playground",
    ),
}

# Slugs that are Central Park playgrounds → CPC logo.
CPC_PLAYGROUND_SLUGS = {
    "adventure-playground",
    "tarr-coyne-wild-west-playground",
    "central-park",  # park itself
}
# Riverside playgrounds / park → RPC
RPC_PLAYGROUND_SLUGS = {
    "hippo-playground",
    "riverrun-playground",
    "dinosaur-playground",
    "pier-i",
    "riverside-park",
}

# Skip inactive editorial rows.
SKIP_NAMES = {"manhattan sideways"}

# Name aliases: sheet name → organizations.json / profile matching keys
NAME_ALIASES = {
    "shuffles": ["shuffles nyc", "shuffles"],
    "wise wonder enrichment": ["wise wonder", "wise wonder enrichment"],
    "launch": ["launch math + science centers", "launch"],
    "the little gym": ["the little gym upper westside", "the little gym"],
    "playon! studios": ["play on! studios", "playon! studios", "play on studios"],
    "playday": ["playday uws", "playday"],
    "children's art classes": ["children's art classes – nyc", "children's art classes - nyc", "children's art classes"],
    "the art studio": ["the art studio ny", "the art studio"],
    "somath": ["school of math new york", "somath", "school of math"],
    "school of math new york": ["school of math new york", "somath", "school of math"],
}


def norm(s: object) -> str:
    if s is None:
        return ""
    s = str(s).strip().lower()
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("–", "-").replace("—", "-").replace("'", "'").replace("'", "'")
    s = re.sub(r"\s+", " ", s)
    return s


def slugify(name: str) -> str:
    s = unicodedata.normalize("NFKD", name)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.lower()
    s = s.replace("&", " and ")
    s = s.replace("@", " ")
    s = re.sub(r"[’'`]", "", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s


def split_list(value: object) -> list[str]:
    if value is None:
        return []
    if isinstance(value, list):
        return [str(x).strip() for x in value if str(x).strip()]
    text = str(value).strip()
    if not text:
        return []
    parts = re.split(r"[,;/|]", text)
    return [p.strip() for p in parts if p.strip()]


def parse_days(value: object) -> list[str]:
    if value is None:
        return []
    text = str(value).strip()
    if not text:
        return []
    day_map = {
        "mon": "Monday",
        "monday": "Monday",
        "tue": "Tuesday",
        "tues": "Tuesday",
        "tuesday": "Tuesday",
        "wed": "Wednesday",
        "weds": "Wednesday",
        "wednesday": "Wednesday",
        "thu": "Thursday",
        "thur": "Thursday",
        "thurs": "Thursday",
        "thursday": "Thursday",
        "fri": "Friday",
        "friday": "Friday",
        "sat": "Saturday",
        "saturday": "Saturday",
        "sun": "Sunday",
        "sunday": "Sunday",
    }
    lower = text.lower()
    if "daily" in lower or "every day" in lower or "7 days" in lower:
        return [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
        ]
    found: list[str] = []
    for token in re.split(r"[,;/|]", text):
        key = token.strip().lower()
        if key in day_map and day_map[key] not in found:
            found.append(day_map[key])
    # Also catch "Mon-Fri" style without splitting
    if not found:
        for key, day in day_map.items():
            if re.search(rf"\b{re.escape(key)}\b", lower) and day not in found:
                found.append(day)
    order = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
    ]
    return [d for d in order if d in found]


def to_number(value: object) -> float | int | None:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        if isinstance(value, float) and value.is_integer():
            return int(value)
        return value
    text = str(value).strip()
    if not text:
        return None
    try:
        num = float(text)
        return int(num) if num.is_integer() else num
    except ValueError:
        return None


def clean_str(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text if text else None


def sheet_rows(wb, name: str) -> list[dict]:
    ws = wb[name]
    rows = list(ws.iter_rows(values_only=True))
    raw_header = list(rows[0])
    header: list[str] = []
    idxs: list[int] = []
    for i, h in enumerate(raw_header):
        if h is not None and str(h).strip():
            header.append(str(h).strip())
            idxs.append(i)
    data: list[dict] = []
    for r in rows[1:]:
        vals = [r[i] if i < len(r) else None for i in idxs]
        if all(c is None or (isinstance(c, str) and not str(c).strip()) for c in vals):
            continue
        data.append({header[j]: vals[j] for j in range(len(header))})
    return data


def resolve_manual_entry_id(sheet_name: str, sheet_id: str, orgs_by_norm: dict[str, str]) -> str:
    """Prefer organizations.json ID when names match; else sheet ID."""
    n = norm(sheet_name)
    aliases = NAME_ALIASES.get(n, [n])
    for alias in aliases:
        if alias in orgs_by_norm:
            return orgs_by_norm[alias]
    # fuzzy: exact contains for known short names
    for org_name, oid in orgs_by_norm.items():
        if org_name == n or org_name.startswith(n + " ") or n.startswith(org_name + " "):
            # avoid Launch matching Launch @ FunFit Kids incorrectly via startswith both ways carefully
            shorter, longer = (n, org_name) if len(n) <= len(org_name) else (org_name, n)
            if longer.startswith(shorter + " ") or shorter == longer:
                # Special-case: don't bind Launch to Launch @ FunFit Kids
                if n == "launch" and "funfit" in org_name:
                    continue
                if "funfit" in n and org_name == "launch":
                    continue
                return oid
    return sheet_id


def apply_conservancy_logo(profile: dict) -> None:
    slug = profile["slug"]
    if slug in CPC_PLAYGROUND_SLUGS or (
        "playground" in slug and "central" in (profile.get("name") or "").lower()
    ):
        # Also Adventure / Tarr-Coyne already in set; Central Park playgrounds by name
        name_l = (profile.get("name") or "").lower()
        notes = (profile.get("notes") or "").lower()
        loc = (profile.get("address") or "").lower() + " " + (profile.get("locationNotes") or "").lower()
        if slug in CPC_PLAYGROUND_SLUGS or "central park" in loc or "central park" in notes:
            profile["logoUrl"] = "/__cursor/assets/logos/central-park-conservancy.png"
            profile["logoAlt"] = "Central Park Conservancy logo"
    if slug in RPC_PLAYGROUND_SLUGS or (
        "playground" in slug
        and (
            "riverside" in (profile.get("name") or "").lower()
            or "riverside" in (profile.get("address") or "").lower()
            or "riverside" in (profile.get("website") or "").lower()
        )
    ):
        profile["logoUrl"] = "/__cursor/assets/logos/riverside-park-conservancy.png"
        profile["logoAlt"] = "Riverside Park Conservancy logo"

    # Name-based playground ownership when address mentions parks
    name = profile.get("name") or ""
    address = (profile.get("address") or "") + " " + (profile.get("website") or "")
    if "playground" in name.lower() or profile.get("venueType") == "Playground":
        if "central park" in address.lower() or "centralpark" in address.lower():
            profile["logoUrl"] = "/__cursor/assets/logos/central-park-conservancy.png"
            profile["logoAlt"] = "Central Park Conservancy logo"
        elif "riverside" in address.lower():
            profile["logoUrl"] = "/__cursor/assets/logos/riverside-park-conservancy.png"
            profile["logoAlt"] = "Riverside Park Conservancy logo"


def profile_from_sheet(row: dict, organization_id: str, slug: str) -> dict:
    name = clean_str(row.get("Organization Name")) or slug
    website = clean_str(row.get("Website"))
    source = clean_str(row.get("Source URL"))
    source_urls = []
    for u in (website, source):
        if u and u not in source_urls:
            source_urls.append(u)

    categories = split_list(row.get("Category"))
    subcategories = split_list(row.get("Subcategory"))
    activity_types = split_list(row.get("Activity Types"))
    amenities = split_list(row.get("Accessibility/Amenities"))
    kid_features = split_list(row.get("Kid-Friendly Features"))
    seasonal = split_list(row.get("Seasonal Tags"))
    days = parse_days(row.get("Days Open"))

    last_verified = clean_str(row.get("Last Verified"))
    if last_verified and " " in last_verified:
        last_verified = last_verified.split(" ")[0]
    # excel date objects
    lv = row.get("Last Verified")
    if hasattr(lv, "strftime"):
        last_verified = lv.strftime("%Y-%m-%d")

    logo_url = None
    logo_alt = None
    if slug in LOGO_MAP and LOGO_MAP[slug][0]:
        logo_url, logo_alt = LOGO_MAP[slug]

    featured = None
    featured_alt = None
    if slug in PHOTO_MAP and PHOTO_MAP[slug][0]:
        featured, featured_alt = PHOTO_MAP[slug]
    # Prefer local featured image URL only if already under /__cursor/assets/
    sheet_feat = clean_str(row.get("Featured Image URL"))
    if sheet_feat and (
        sheet_feat.startswith("/__cursor/assets/images/")
        or sheet_feat.startswith("/images/")
    ):
        featured = (
            sheet_feat
            if sheet_feat.startswith("/__cursor/assets/")
            else f"/__cursor/assets{sheet_feat}"
        )
        featured_alt = featured_alt or f"{name} photo"
    sheet_logo = clean_str(row.get("Logo URL"))
    if (
        sheet_logo
        and (
            sheet_logo.startswith("/__cursor/assets/logos/")
            or sheet_logo.startswith("/logos/")
        )
        and not logo_url
    ):
        sheet_logo = (
            sheet_logo
            if sheet_logo.startswith("/__cursor/assets/")
            else f"/__cursor/assets{sheet_logo}"
        )
        logo_url = sheet_logo
        logo_alt = f"{name} logo"

    profile = {
        "slug": slug,
        "organizationId": organization_id,
        "name": name,
        "organizationType": clean_str(row.get("Organization Type")),
        "venueType": clean_str(row.get("Venue Type")),
        "description": clean_str(row.get("Description")) or "",
        "categories": categories,
        "subcategories": subcategories,
        "activityTypes": activity_types,
        "locationId": clean_str(row.get("Location ID")),
        "locationName": clean_str(row.get("Location Name")),
        "address": clean_str(row.get("Address")),
        "crossStreets": clean_str(row.get("Cross Streets")),
        "neighborhood": clean_str(row.get("Neighborhood")),
        "borough": clean_str(row.get("Borough")) or "Manhattan",
        "zipCode": clean_str(row.get("Zip Code")),
        "latitude": to_number(row.get("Latitude")),
        "longitude": to_number(row.get("Longitude")),
        "setting": clean_str(row.get("Setting")),
        "locationNotes": clean_str(row.get("Location Notes")),
        "hoursOfOperation": clean_str(row.get("Hours of Operation")),
        "hoursNotes": clean_str(row.get("Hours Notes")),
        "daysOpen": days,
        "hoursUrl": clean_str(row.get("Hours URL")),
        "admission": clean_str(row.get("Admission")),
        "admissionNotes": clean_str(row.get("Admission Notes")),
        "costStructure": clean_str(row.get("Cost Structure")),
        "minimumAge": to_number(row.get("Minimum Age")),
        "maximumAge": to_number(row.get("Maximum Age")),
        "reservationRequired": clean_str(row.get("Reservation Required")),
        "amenities": amenities,
        "kidFriendlyFeatures": kid_features,
        "seasonalTags": seasonal,
        "website": website,
        "contactEmail": clean_str(row.get("Contact Email")),
        "phone": clean_str(row.get("Phone")),
        "instagramUrl": clean_str(row.get("Instagram URL")),
        "facebookUrl": clean_str(row.get("Facebook URL")),
        "featuredImage": featured,
        "featuredImageAlt": featured_alt,
        "logoUrl": logo_url,
        "logoAlt": logo_alt,
        "logoCaption": None,
        "status": clean_str(row.get("Status")) or "Active",
        "sourceUrls": source_urls,
        "lastVerified": last_verified,
        "notes": clean_str(row.get("Notes")),
    }
    apply_conservancy_logo(profile)
    return profile


# Fields to refresh on existing profiles when sheet has a non-empty value.
UPDATE_FIELDS = [
    ("Organization Type", "organizationType"),
    ("Venue Type", "venueType"),
    ("Description", "description"),
    ("Website", "website"),
    ("Contact Email", "contactEmail"),
    ("Phone", "phone"),
    ("Instagram URL", "instagramUrl"),
    ("Facebook URL", "facebookUrl"),
    ("Address", "address"),
    ("Cross Streets", "crossStreets"),
    ("Neighborhood", "neighborhood"),
    ("Borough", "borough"),
    ("Zip Code", "zipCode"),
    ("Setting", "setting"),
    ("Location Notes", "locationNotes"),
    ("Location Name", "locationName"),
    ("Location ID", "locationId"),
    ("Hours of Operation", "hoursOfOperation"),
    ("Hours Notes", "hoursNotes"),
    ("Hours URL", "hoursUrl"),
    ("Admission", "admission"),
    ("Admission Notes", "admissionNotes"),
    ("Cost Structure", "costStructure"),
    ("Reservation Required", "reservationRequired"),
    ("Status", "status"),
    ("Notes", "notes"),
]


def main() -> None:
    xlsx = Path(sys.argv[1]) if len(sys.argv) > 1 else XLSX_DEFAULT
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
    orgs_sheet = sheet_rows(wb, "Organizations")

    # Deduplicate by normalized name (Ramblin' Dan appears twice).
    unique_rows: list[dict] = []
    seen_names: set[str] = set()
    for row in orgs_sheet:
        name = clean_str(row.get("Organization Name"))
        if not name:
            continue
        n = norm(name)
        if n in seen_names:
            continue
        seen_names.add(n)
        unique_rows.append(row)

    profiles: list[dict] = json.loads(PROFILES_PATH.read_text())
    orgs_json = json.loads(ORGS_JSON_PATH.read_text())
    orgs_by_norm = {norm(o["Organization Name"]): o["Organization ID"] for o in orgs_json}

    by_slug = {p["slug"]: p for p in profiles}
    by_name = {norm(p["name"]): p for p in profiles}

    added: list[str] = []
    updated: list[str] = []

    for row in unique_rows:
        name = clean_str(row.get("Organization Name")) or ""
        if norm(name) in SKIP_NAMES:
            continue
        status = clean_str(row.get("Status")) or ""
        if status.lower() == "inactive":
            continue

        sheet_id = clean_str(row.get("Organization ID")) or ""
        slug = slugify(name)

        # Match existing profile by name (preferred) or slug.
        existing = by_name.get(norm(name)) or by_slug.get(slug)
        # Alias match
        if not existing:
            for alias in NAME_ALIASES.get(norm(name), []):
                existing = by_name.get(alias)
                if existing:
                    break

        if existing:
            changed = False
            # Fill empty fields / update description & contact when sheet has content.
            for sheet_key, profile_key in UPDATE_FIELDS:
                sv = clean_str(row.get(sheet_key))
                if sv is None:
                    continue
                pv = existing.get(profile_key)
                # Only overwrite when profile empty, OR sheet adds address/zip that were missing,
                # OR description/status/website meaningfully differ and profile value looks thinner.
                if pv is None or pv == "":
                    existing[profile_key] = sv
                    changed = True
                elif profile_key in {"address", "crossStreets", "zipCode", "phone", "contactEmail", "instagramUrl", "facebookUrl", "locationName", "locationId"} and (
                    not pv or len(sv) > len(str(pv)) + 5
                ):
                    # Prefer more complete address-like values from sheet
                    if profile_key == "address" and (not pv or (sv and pv and pv in sv)):
                        existing[profile_key] = sv
                        changed = True
                    elif profile_key != "address" and not pv:
                        existing[profile_key] = sv
                        changed = True

            # List fields: fill if empty
            for sheet_key, profile_key in [
                ("Category", "categories"),
                ("Subcategory", "subcategories"),
                ("Activity Types", "activityTypes"),
                ("Accessibility/Amenities", "amenities"),
                ("Kid-Friendly Features", "kidFriendlyFeatures"),
                ("Seasonal Tags", "seasonalTags"),
            ]:
                if existing.get(profile_key):
                    continue
                vals = split_list(row.get(sheet_key))
                if vals:
                    existing[profile_key] = vals
                    changed = True

            if not existing.get("daysOpen"):
                days = parse_days(row.get("Days Open"))
                if days:
                    existing["daysOpen"] = days
                    changed = True

            for age_key, profile_key in [("Minimum Age", "minimumAge"), ("Maximum Age", "maximumAge")]:
                if existing.get(profile_key) is None:
                    num = to_number(row.get(age_key))
                    if num is not None:
                        existing[profile_key] = num
                        changed = True

            # sourceUrls: add website if missing
            website = clean_str(row.get("Website"))
            if website:
                urls = list(existing.get("sourceUrls") or [])
                if website not in urls:
                    urls.append(website)
                    existing["sourceUrls"] = urls
                    changed = True
                if not existing.get("website"):
                    existing["website"] = website
                    changed = True

            apply_conservancy_logo(existing)
            if changed:
                updated.append(existing["slug"])
            continue

        # New profile
        org_id = resolve_manual_entry_id(name, sheet_id, orgs_by_norm)
        # Avoid slug collisions
        base_slug = slug
        i = 2
        while slug in by_slug:
            slug = f"{base_slug}-{i}"
            i += 1
        profile = profile_from_sheet(row, org_id, slug)
        profiles.append(profile)
        by_slug[slug] = profile
        by_name[norm(name)] = profile
        added.append(slug)

    # Final conservancy pass on all playgrounds
    for p in profiles:
        apply_conservancy_logo(p)

    # Stable-ish sort: existing order first (by original index), then new by name
    # Keep original order for existing; append added at end sorted by name
    original_slugs = {p["slug"] for p in json.loads(PROFILES_PATH.read_text())}
    existing_ordered = [p for p in profiles if p["slug"] in original_slugs]
    # restore original order
    orig_order = {p["slug"]: i for i, p in enumerate(json.loads(PROFILES_PATH.read_text()))}
    existing_ordered.sort(key=lambda p: orig_order.get(p["slug"], 9999))
    new_ordered = sorted(
        [p for p in profiles if p["slug"] not in original_slugs],
        key=lambda p: p["name"].lower(),
    )
    final = existing_ordered + new_ordered

    PROFILES_PATH.write_text(json.dumps(final, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {len(final)} profiles ({len(added)} added, {len(updated)} updated)")
    print("ADDED:")
    for s in added:
        print(" ", s)
    print("UPDATED:")
    for s in updated:
        print(" ", s)


if __name__ == "__main__":
    main()

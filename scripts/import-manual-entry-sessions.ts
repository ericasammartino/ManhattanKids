/**
 * Import Manual Entry Session / Manual Entry Incoming Data → site JSON.
 *
 * Usage:
 *   npx tsx scripts/import-manual-entry-sessions.ts --input path/to/database.xlsx
 *   npx tsx scripts/import-manual-entry-sessions.ts --input path/to/database.xlsx \
 *     --sheet incoming --merge --consolidate-by-name
 *
 * Groups class rows into Activities + Sessions, creates Organizations and
 * Locations from unique names/addresses.
 *
 * Defaults (Manual Entry Session): missing Format falls back to "Weekly Class"
 * and activities are keyed by name + category + age band. Afterschool listings
 * must have Format "Afterschool Program".
 *
 * Incoming Data (`--sheet incoming`): preserves the sheet's Activity Type
 * (Class / Camp / Open Play / …). Prefer `--merge` so existing Manual Entry
 * afterschool JSON is kept, and `--consolidate-by-name` so same-named classes
 * become one activity with multiple session times.
 */

import * as fs from "fs";
import * as path from "path";
import { logoForOrganization } from "../src/data/org-logos";
import {
  mergeRegistrationLabels,
  normalizeRegistrationLabel,
} from "../src/lib/registration";
import { ACTIVE_SUBCATEGORIES, splitSubcategories } from "../src/lib/taxonomy";

const CANONICAL_SUBCATEGORY_BY_LOWER = new Map<string, string>(
  ACTIVE_SUBCATEGORIES.map((s) => [s.toLowerCase(), s])
);

/** Spreadsheet aliases → ACTIVE_SUBCATEGORIES labels. */
const SUBCATEGORY_ALIASES: Record<string, string> = {
  cooking: "Cooking & Baking",
  literacy: "Reading & Literacy",
  "early literacy": "Reading & Literacy",
  reading: "Reading & Literacy",
  "reading & literacy": "Reading & Literacy",
  crafts: "Crafts",
  "hip hop": "Hip-hop",
  "hip-hop": "Hip-hop",
  "jazz dance": "Jazz Dance",
  "contemporary dance": "Contemporary Dance",
  ceramics: "Ceramics & Pottery",
  "ceramics & pottery": "Ceramics & Pottery",
  "museums & exhibits": "Museums & Exhibits",
  "indoor play": "Play Spaces",
  "play spaces": "Play Spaces",
  "multi sport": "Multi-sport",
  "multi-sport": "Multi-sport",
  "painting & drawing": "Painting & Drawing",
  language: "Languages",
  languages: "Languages",
  "board games & rpgs": "Board Games & RPGs",
};

function normalizeSubcategoryList(
  raw: string | null,
  unknownTracker?: Set<string>
): string | null {
  const tokens = splitSubcategories(raw);
  if (tokens.length === 0) return null;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const token of tokens) {
    const lower = token.toLowerCase();
    const aliased = SUBCATEGORY_ALIASES[lower];
    const canonical =
      CANONICAL_SUBCATEGORY_BY_LOWER.get(lower) ??
      (aliased
        ? CANONICAL_SUBCATEGORY_BY_LOWER.get(aliased.toLowerCase()) ?? aliased
        : token);
    if (!CANONICAL_SUBCATEGORY_BY_LOWER.has(canonical.toLowerCase())) {
      unknownTracker?.add(token);
    }
    if (!seen.has(canonical)) {
      seen.add(canonical);
      out.push(canonical);
    }
  }
  return out.length ? out.join(", ") : null;
}

function mergeSubcategories(
  existing: string | null,
  incoming: string | null
): string | null {
  if (!incoming) return existing;
  if (!existing) return incoming;
  const tokens = [...splitSubcategories(existing), ...splitSubcategories(incoming)];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tokens) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out.length ? out.join(", ") : null;
}

type Row = Record<string, unknown>;

/** Canonical Primary Categories from Lists / taxonomy (pass-through). */
const CATEGORY_MAP: Record<string, string> = {
  "Afterschool Care": "Afterschool Care",
  "Arts & Crafts": "Arts & Crafts",
  "Arts & Creativity": "Arts & Creativity",
  Dining: "Dining",
  Entertainment: "Entertainment",
  "Games & Strategy": "Games & Strategy",
  "Learning & Enrichment": "Learning & Enrichment",
  "Museums & Culture": "Museums & Culture",
  "Performing Arts": "Performing Arts",
  "Play & Exploration": "Play & Exploration",
  "Sports & Movement": "Sports & Movement",
  STEM: "STEM",
  // Legacy aliases from earlier imports / UI labels
  "STEM & Discovery": "STEM",
  "STEM & Enrichment": "STEM",
  "Nature & Outdoors": "Play & Exploration",
  "Events & Experiences": "Entertainment",
  "Food & Cooking": "Dining",
  Cooking: "Dining",
  Arts: "Arts & Crafts",
  Performing: "Performing Arts",
  Games: "Games & Strategy",
};

/** Canonical organization renames applied during import. */
const ORG_NAME_ALIASES: Record<string, string> = {
  "west side ymca y afterschool": "West Side YMCA",
  "play street museum – uws": "Play Street Museum – Upper West Side",
  "play street museum - uws": "Play Street Museum – Upper West Side",
  "play street museum uws": "Play Street Museum – Upper West Side",
  "gymboree play & music – upper west side": "Gymboree",
  "gymboree play & music - upper west side": "Gymboree",
  "hex & co. west": "Hex & Co",
  "hex & co west": "Hex & Co",
  // Sheet uses the parent name for the 114 W 91st early-childhood site.
  "goddard riverside": "Goddard Riverside - Beacon",
  "star learning center": "Goddard Riverside - Beacon",
  "my gym west 79th": "My Gym Upper West 79th",
  "ny preschool & kids club": "NY Kids Club",
  "swedish cottage marionette theatre": "Swedish Cottage Marionette Theater",
  "soccer stars": "Super Soccer Stars",
  robofun: "Robofun",
  "robo fun": "Robofun",
  playday: "PLAYDAY UWS",
  "playday uws": "PLAYDAY UWS",
  "ramblin' dan music": "Ramblin' Dan",
  "ramblin dan music": "Ramblin' Dan",
  "ramblin' dan's freewheelin' band": "Ramblin' Dan",
  "ramblin dans freewheelin band": "Ramblin' Dan",
  "nyc elite": "NYC Elite Gymnastics",
  "nyc elite gymnastics – uws": "NYC Elite Gymnastics",
  "nyc elite gymnastics - uws": "NYC Elite Gymnastics",
  "nyc elite – upper west side": "NYC Elite Gymnastics",
  "nyc elite - upper west side": "NYC Elite Gymnastics",
  "russian school of mathematics – upper west side":
    "Russian School of Mathematics",
  "russian school of mathematics - upper west side":
    "Russian School of Mathematics",
  "nypl – bloomingdale library": "Bloomingdale Library",
  "nypl - bloomingdale library": "Bloomingdale Library",
  "nypl – riverside library": "Riverside Library",
  "nypl - riverside library": "Riverside Library",
  "nypl – st. agnes library": "St. Agnes Library",
  "nypl - st. agnes library": "St. Agnes Library",
  "writopia lab": "Writopia Lab Upper West Side",
  "uws kenshikai karate & bjj":
    "Upper West Side Brazilian Jiu-Jitsu / Kenshikai",
  "uws kenshikai karate and bjj":
    "Upper West Side Brazilian Jiu-Jitsu / Kenshikai",
  "the new york historical": "The New York Historical Society",
  "the baseball center nyc": "The Baseball Center",
  "wise wonder enrichment – uws": "Wise Wonder Enrichment",
  "wise wonder enrichment - uws": "Wise Wonder Enrichment",
  "wise wonder enrichment – w59th": "Wise Wonder Enrichment",
  "wise wonder enrichment - w59th": "Wise Wonder Enrichment",
};

/** Fallback provider websites when the spreadsheet omits a URL. */
const ORG_WEBSITES: Record<string, string> = {
  "Marlene Meyerson JCC Manhattan": "https://www.mmjccm.org/children-families",
  "West Side YMCA":
    "https://ymcanyc.org/locations/west-side-ymca/programs-and-classes/kids-family/y-afterschool",
  "Goddard Riverside - Lincoln Center": "https://goddard.org/lsnc/",
  "Goddard Riverside - Beacon":
    "https://goddard.org/programs/children-and-youth/beacon/",
  "Supermud Pottery": "https://www.supermudpottery.com/",
  "Bloomingdale Library": "https://www.nypl.org/locations/bloomingdale",
  "Riverside Library": "https://www.nypl.org/locations/riverside",
  Robofun: "https://www.robofun.org/",
  ZPlaySchool: "https://zplayschool.com/",
  "Writopia Lab Upper West Side": "https://www.writopialab.org/",
  "Tim Morehouse Fencing Club": "https://www.timmorehousefencing.com/",
  "NYC Elite Gymnastics": "https://nycelite.com/",
  "Elliott’s Classes": "https://www.elliottsclasses.com/",
  "FunFit Kids": "https://www.funfitnyc.com/",
  "Central Park Tennis Center": "https://www.centralparktenniscenter.com/",
  "Discovery Programs": "https://www.discoveryprograms.com/",
  "Harmony By Karate": "https://harmonybykarate.com/",
  "Broadway Dance Center Children & Teens": "https://broadwaydancecenter.com/",
  "Play On! Studios": "https://www.playonstudios.com/",
  "The Art Farm": "https://www.theartfarminc.com/",
  "PLAYDAY UWS": "https://www.playday.com/uws",
  "Spotlight Kids NY": "https://spotlightkidsny.com",
  "West Side Dance Studio": "https://www.westsidedancestudio.com/",
  "Dance with Miss Rachel": "https://www.dancewithmissrachel.com/",
  "Chess Max Academy": "https://chessmaxacademy.com/",
  SOMATH: "https://www.schoolofmath.us/",
  "Wise Wonder": "https://wisewonder.com/",
  Bonjour: "https://bonjourny.com/",
  "The Little Gym Upper Westside":
    "https://www.thelittlegym.com/new-york-upper-westside/",
  "New York Empire Baseball": "https://newyorkempirebaseball.org/",
  "Mo’ Motion": "https://www.momotiondance.com/",
  "Soccer Stars": "https://www.soccerstars.com/super-soccer-stars/",
  "Super Soccer Stars": "https://www.soccerstars.com/super-soccer-stars/",
  "Modern Martial Arts": "https://www.mmanewyorkcity.com/",
  "Steps on Broadway Academy": "https://www.stepsnyc.com/academy/",
  "Launch Math + Science Centers": "https://launchmath.com/",
  "Launch @ FunFit": "https://launchmath.com/",
  "Launch @ FunFit Kids": "https://launchmath.com/",
  "Baker Piano Studio": "https://www.bakerpianolessons.com/",
  "UWS Piano School": "https://www.uwspianoschool.com/",
  "Upper West Side Brazilian Jiu-Jitsu / Kenshikai":
    "https://www.uwskenshikai.com/index18316m.php",
  "Broadway TaeKwonDo": "https://broadwaytkd.com/",
  "Dazzling Discoveries": "https://www.dazzlingdiscoveries.com/",
  "Children’s Aid-Frederick Douglass Community Center":
    "https://www.childrensaidnyc.org/programs/location/frederick-douglass-community-center",
  "Strycker’s Bay Neighborhood Council":
    "https://robhen.com/new-york/manhattan/dehostos-community-center/",
  "Bloomingdale School of Music": "https://www.bsmny.org/",
  "Broadway Rise": "https://www.broadwayrise.com/",
  "Children's Art Classes – NYC":
    "https://ny-new-york.childrensartclasses.com/",
  "Imagine Skateboarding": "https://www.imagineskateboarding.com/",
  "Russian Children Studio": "https://russianchildrenstudio.org/",
  SayNinja: "https://www.sayninja.com/locations/amsterdam-ave/",
  "Shuffles NYC": "https://www.shufflesnyc.com/",
  "Silver Music": "https://silvermusic.org/",
  "West Amadeus Music Studio": "https://westamadeus.com/",
  "The Art Studio NY": "https://www.theartstudiony.com/",
  "Abigail Lumsden Piano Studio": "https://pianolessonsnyc7.com/",
  "Music with Rivka": "https://musicwithrivka.com/classes",
  Kidville: "https://kidville.com/westside/",
  "Play Street Museum – Upper West Side":
    "https://www.uws.playstreetmuseum.com/",
  "Play Street Museum – UWS": "https://www.uws.playstreetmuseum.com/",
};

function normalizeName(name: string): string {
  return name
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function canonicalOrgName(raw: string): string {
  return ORG_NAME_ALIASES[normalizeName(raw)] ?? raw;
}

function validHttpUrl(value: unknown): string | null {
  const s = text(value);
  if (!s) return null;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return s;
    }
    return null;
  } catch {
    return null;
  }
}

function isPlaceholderCross(value: string | null): boolean {
  if (!value) return true;
  return /needs location/i.test(value);
}

function text(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s.length ? s : null;
}

/**
 * Session Dates cells sometimes arrive as Excel serials (e.g. 46369) when a
 * CSV was round-tripped through xlsx with date coercion. Prefer a readable
 * "Mon D, YYYY" string so upcoming/session parsers still resolve the day.
 */
function sessionDatesText(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }
  if (typeof value === "number" && Number.isFinite(value) && value > 20000) {
    // Excel serial day → UTC date (SheetJS epoch 1899-12-30).
    const utc = new Date(Date.UTC(1899, 11, 30) + value * 86400000);
    return utc.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  const s = text(value);
  if (!s) return null;
  if (/^\d{5}(?:\.\d+)?$/.test(s)) {
    const n = Number(s);
    if (Number.isFinite(n) && n > 20000) return sessionDatesText(n);
  }
  return s;
}

function num(value: unknown): number | null {
  const s = text(value);
  if (!s) return null;
  const cleaned = s.replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseCost(value: unknown): number | null {
  const s = text(value);
  if (!s) return null;
  const match = s.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

/** Class/Session Name (Session 11+) or legacy Session / Class Name. */
function sessionClassName(row: Row): string | null {
  return text(row["Class/Session Name"]) ?? text(row["Session / Class Name"]);
}

/** Format (Session 11+) or legacy Activity Type. */
function rowActivityFormat(row: Row): string | null {
  return text(row.Format) ?? text(row["Activity Type"]);
}

/** Map Priced Per sheet values onto display Frequency units. */
function mapPricedPer(raw: string | null): string | null {
  if (!raw) return null;
  const t = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!t) return null;
  if (/^per\s*term$/.test(t) || t === "term") return "term";
  if (
    /^per\s*class(?:\s*\/\s*visit)?$/.test(t) ||
    t === "class" ||
    t === "visit" ||
    t === "per class / visit"
  ) {
    return "class";
  }
  if (/^per\s*month$/.test(t) || t === "month" || t === "monthly") return "month";
  if (/^per\s*week$/.test(t) || t === "week" || t === "weekly") return "week";
  if (/^per\s*package$/.test(t) || t === "package") return "package";
  if (/^flat\s*rate$/.test(t)) return "flat rate";
  if (/^per\s*year$/.test(t) || t === "year" || t === "yearly") return "year";
  if (/^per\s*hour$/.test(t) || t === "hour" || t === "hourly") return "hour";
  if (/^per\s*session$/.test(t) || t === "session") return "session";
  if (/^per\s*semester$/.test(t) || t === "semester") return "semester";
  return t.replace(/^per\s+/, "");
}

/** Keep Cost Structure display-friendly when the sheet/xlsx drops the $. */
function formatCostStructure(priceText: string | null): string | null {
  if (!priceText) return null;
  const trimmed = priceText.trim();
  if (!trimmed) return null;
  if (/^\$/.test(trimmed) || /[a-z]/i.test(trimmed)) return trimmed;
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return `$${trimmed}`;
  return trimmed;
}

/**
 * Session 11+ cost model: Cost Type + Price + Priced Per.
 * Frequency stores Free / Included… for cost type, or the Priced Per unit for Paid.
 * Cost Structure keeps the dollar string (Price).
 */
function resolveCostFields(row: Row): {
  cost: string | null;
  price: number | null;
  frequency: string | null;
} {
  const costType = text(row["Cost Type"]);
  const priceText = text(row.Price) ?? text(row.Cost);
  const pricedPer = text(row["Priced Per"]);
  const cost = formatCostStructure(priceText);

  if (!costType) {
    return {
      cost: cost ?? priceText,
      price: parseCost(priceText),
      frequency:
        text(row["Billing Cycle"]) ??
        text(row.Frequency) ??
        text(row["Price Frequency"]) ??
        text(row["Cost Structure"]),
    };
  }

  const lower = costType.toLowerCase();
  if (lower === "free") {
    return {
      cost: cost ?? "Free",
      price: parseCost(priceText),
      frequency: "Free",
    };
  }
  if (/included\s+with\s+admission/i.test(costType)) {
    return {
      cost: cost ?? costType,
      price: parseCost(priceText),
      frequency: "Included with admission",
    };
  }
  if (/included\s+with\s+membership/i.test(costType)) {
    return {
      cost: cost ?? costType,
      price: parseCost(priceText),
      frequency: "Included with membership",
    };
  }
  if (/extra\s+ticket/i.test(costType)) {
    return {
      cost: cost ?? costType,
      price: parseCost(priceText),
      frequency: mapPricedPer(pricedPer) ?? "extra ticket",
    };
  }

  // Paid (and any other paid-like cost type)
  return {
    cost,
    price: parseCost(priceText),
    frequency: mapPricedPer(pricedPer),
  };
}

/** Excel serial fraction or "5:10 PM" / "17:10" → "17:10" */
function to24h(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;

  // Excel time serial (e.g. 0.75 = 18:00)
  if (typeof value === "number" && Number.isFinite(value)) {
    const dayFraction = value % 1;
    const totalMinutes = Math.round(dayFraction * 24 * 60);
    const h = Math.floor(totalMinutes / 60) % 24;
    const min = totalMinutes % 60;
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }

  const s = text(value);
  if (!s) return null;

  // Numeric string serial
  if (/^0?\.\d+$/.test(s) || /^\d+\.\d+$/.test(s)) {
    const n = Number(s);
    if (Number.isFinite(n) && n >= 0 && n < 1.5) return to24h(n);
  }

  const m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return s;
  let h = Number(m[1]);
  const min = m[2];
  const ap = m[3]?.toUpperCase();
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  // Bare 1:00–7:59 without AM/PM in afterschool sheets is afternoon PM (e.g. "3:45" → "15:45").
  if (!ap && h >= 1 && h <= 7) h += 12;
  return `${String(h).padStart(2, "0")}:${min}`;
}

function parseZip(address: string | null): string | null {
  if (!address) return null;
  const m = address.match(/\b(100\d{2})\b/);
  return m ? m[1] : null;
}

/** Best-effort UWS tag when the sheet omits Neighborhood/zip. */
function inferNeighborhood(
  address: string | null,
  orgName: string,
  crossStreets?: string | null
): string | null {
  const zip = parseZip(address);
  if (zip && ["10023", "10024", "10025", "10069"].includes(zip)) {
    return "Upper West Side";
  }
  const a = `${address ?? ""} ${crossStreets ?? ""}`.toLowerCase();
  if (
    /\bupper west\b/.test(a) ||
    /\bwest end ave/.test(a) ||
    /\briverside(?:\s+(?:blvd|drive|dr))?\b/.test(a) ||
    /\bamsterdam(?:\s+ave)?\b/.test(a) ||
    /\bcolumbus(?:\s+ave)?\b/.test(a) ||
    /\bcentral park west\b/.test(a) ||
    /\bbroadway\b/.test(a)
  ) {
    return "Upper West Side";
  }
  const westSt = a.match(/\b(?:w|west)\s*(\d{1,3})/);
  if (westSt) {
    const n = Number(westSt[1]);
    if (n >= 59 && n <= 110) return "Upper West Side";
  }
  const name = orgName.toLowerCase();
  if (
    name.includes("upper west") ||
    name.includes("discovery programs") ||
    name.includes("funfit") ||
    name.includes("central park tennis") ||
    name.includes("nyc elite") ||
    name.includes("robofun") ||
    name.includes("zplay") ||
    name.includes("goddard") ||
    name.includes("bloomingdale") ||
    name.includes("riverside library") ||
    name.includes("supermud") ||
    name.includes("west side ymca") ||
    name.includes("writopia") ||
    name.includes("strycker") ||
    name.includes("children") ||
    name.includes("elliott") ||
    name.includes("tim morehouse") ||
    name.includes("marlene meyerson") ||
    name.includes("kidville")
  ) {
    return "Upper West Side";
  }
  return null;
}

function pad(n: number, width = 4): string {
  return String(n).padStart(width, "0");
}

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const DAY_ALIASES: Record<string, string> = {
  monday: "Monday",
  mon: "Monday",
  tuesday: "Tuesday",
  tue: "Tuesday",
  tues: "Tuesday",
  wednesday: "Wednesday",
  wed: "Wednesday",
  thursday: "Thursday",
  thu: "Thursday",
  thur: "Thursday",
  thurs: "Thursday",
  friday: "Friday",
  fri: "Friday",
  saturday: "Saturday",
  sat: "Saturday",
  sunday: "Sunday",
  sun: "Sunday",
};

const DAY_TOKEN_PATTERN =
  "monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thur|thu|fri|sat|sun";

/**
 * Expand a Day(s) cell ("Monday, Tuesday, Wednesday, Thursday, Friday",
 * "Mon–Fri", "Every day", "Daily", "Weekdays", "Monday, Wednesday") into
 * canonical single-day names in Monday–Sunday order so each day gets its own
 * session row in the expanded card schedule.
 */
function expandDaysOfWeek(raw: string | null): (string | null)[] {
  if (!raw) return [null];
  const cleaned = raw.trim();
  if (!cleaned || /^none$/i.test(cleaned)) return [null];

  const lower = cleaned.toLowerCase();
  if (/\b(every\s*day|daily|all\s*week|7\s*days?)\b/.test(lower)) {
    return [...DAYS_OF_WEEK];
  }
  if (/\bweekdays?\b/.test(lower)) {
    return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  }
  if (/\bweekends?\b/.test(lower)) {
    return ["Saturday", "Sunday"];
  }

  const found = new Set<string>();

  const rangeRe = new RegExp(
    `\\b(${DAY_TOKEN_PATTERN})\\.?\\s*(?:[–—-]|to|thru|through)\\s*(${DAY_TOKEN_PATTERN})\\.?\\b`,
    "gi"
  );
  for (const match of lower.matchAll(rangeRe)) {
    const start = DAY_ALIASES[match[1].toLowerCase()];
    const end = DAY_ALIASES[match[2].toLowerCase()];
    if (!start || !end) continue;
    const si = DAYS_OF_WEEK.indexOf(start as (typeof DAYS_OF_WEEK)[number]);
    const ei = DAYS_OF_WEEK.indexOf(end as (typeof DAYS_OF_WEEK)[number]);
    if (si >= 0 && ei >= 0) {
      if (si <= ei) {
        for (let i = si; i <= ei; i++) found.add(DAYS_OF_WEEK[i]);
      } else {
        for (let i = si; i < DAYS_OF_WEEK.length; i++) found.add(DAYS_OF_WEEK[i]);
        for (let i = 0; i <= ei; i++) found.add(DAYS_OF_WEEK[i]);
      }
    }
  }

  const tokenRe = new RegExp(`\\b(${DAY_TOKEN_PATTERN})\\.?\\b`, "gi");
  for (const match of lower.matchAll(tokenRe)) {
    const canonical = DAY_ALIASES[match[1].toLowerCase()];
    if (canonical) found.add(canonical);
  }

  if (found.size === 0) return [cleaned];
  return DAYS_OF_WEEK.filter((d) => found.has(d));
}

function readExistingJson(filePath: string): Row[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return Array.isArray(parsed) ? (parsed as Row[]) : [];
  } catch {
    return [];
  }
}

function maxNumericId(rows: Row[], key: string): number {
  let max = 0;
  for (const row of rows) {
    const raw = text(row[key as string]);
    if (!raw) continue;
    const n = Number(raw.replace(/\D/g, ""));
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max;
}

function resolveManualEntrySheet(
  sheetNames: string[],
  sheetArg: string | null
): string {
  const normalized = (sheetArg ?? "").trim().toLowerCase();
  if (!normalized || normalized === "session" || normalized === "manual entry session") {
    return (
      sheetNames.find((n) => /manual\s*entry\s*session/i.test(n)) ??
      (sheetNames.length === 1 ? sheetNames[0] : null) ??
      sheetNames.find((n) => /^sheet1$/i.test(n)) ??
      "Manual Entry Session"
    );
  }
  if (normalized === "incoming" || /incoming/.test(normalized)) {
    return (
      sheetNames.find((n) => /manual\s*entry\s*incoming/i.test(n)) ??
      sheetArg ??
      "Manual Entry Incoming Data"
    );
  }
  const exact = sheetNames.find(
    (n) => n.trim().toLowerCase() === normalized
  );
  if (exact) return exact;
  const fuzzy = sheetNames.find((n) =>
    n.toLowerCase().includes(normalized)
  );
  return fuzzy ?? sheetArg!;
}

function schedulePatternForType(activityType: string | null): string | null {
  if (!activityType) return "Recurring Weekly";
  const lower = activityType.toLowerCase();
  if (lower.includes("birthday")) return null;
  if (lower.includes("camp")) return "Seasonal";
  return "Recurring Weekly";
}

/**
 * Align Manual Entry Activity Type labels with site taxonomy tabs.
 * Preserve seasonal camp labels (School Break Camp / Summer Camp) so Programs
 * can show them as separate tabs; only collapse bare "Camp(s)".
 */
function canonicalActivityType(
  raw: string | null,
  fallback: string
): string {
  const value = (raw ?? "").trim() || fallback;
  const lower = value.toLowerCase();
  if (lower === "camp" || lower === "camps") return "Camp";
  if (lower === "holiday camp" || lower === "holiday camps") {
    return "School Break Camp";
  }
  if (/\bcamp\b/.test(lower)) return value;
  if (lower === "weekly class" || lower === "classes" || lower === "class") {
    return "Weekly Class";
  }
  if (lower === "drop-in class" || lower === "drop in class") {
    return "Drop-in Class";
  }
  if (lower === "team / league" || lower === "team/league") {
    return "Team / League";
  }
  if (lower.includes("private")) return "Private Lesson";
  if (lower.includes("birthday")) return "Birthday Party";
  if (lower.includes("open play") || lower.includes("playspace")) {
    return "Open Play";
  }
  if (lower.includes("open house")) return "Open House / Info Session";
  return value;
}

async function main() {
  const args = process.argv.slice(2);
  const inputIdx = args.indexOf("--input");
  const outputIdx = args.indexOf("--output");
  const sheetIdx = args.indexOf("--sheet");
  const merge = args.includes("--merge");
  const consolidateByName =
    args.includes("--consolidate-by-name") ||
    (sheetIdx !== -1 &&
      /incoming/i.test(String(args[sheetIdx + 1] ?? "")));
  if (inputIdx === -1) {
    console.error(
      "Usage: npx tsx scripts/import-manual-entry-sessions.ts --input path/to/file.xlsx [--sheet session|incoming] [--merge] [--consolidate-by-name]"
    );
    process.exit(1);
  }

  const inputPath = args[inputIdx + 1];
  const outputDir = outputIdx !== -1 ? args[outputIdx + 1] : "src/data";
  const sheetArg = sheetIdx !== -1 ? args[sheetIdx + 1] : null;
  if (!fs.existsSync(inputPath)) {
    console.error(`File not found: ${inputPath}`);
    process.exit(1);
  }

  let XLSX: typeof import("xlsx");
  try {
    // CJS interop — ESM default export varies by bundler
    const mod = await import("xlsx");
    XLSX = ((mod as { default?: typeof import("xlsx") }).default ??
      mod) as typeof import("xlsx");
  } catch {
    console.error("xlsx package not found. Run: npm install xlsx");
    process.exit(1);
  }

  console.log(`📂 Reading: ${inputPath}`);
  const workbook = XLSX.readFile(inputPath, { codepage: 65001 });
  const sheetName = resolveManualEntrySheet(workbook.SheetNames, sheetArg);
  if (!workbook.Sheets[sheetName]) {
    console.error(`Sheet "${sheetName}" not found. Available: ${workbook.SheetNames.join(", ")}`);
    process.exit(1);
  }

  const isIncomingSheet = /manual\s*entry\s*incoming/i.test(sheetName);
  // Empty Format must not default to Afterschool Program — that labelled
  // dining menus and museum visits as afterschool listings.
  const defaultActivityType = "Weekly Class";

  const raw = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
    defval: null,
    raw: false,
    dateNF: "yyyy-mm-dd",
  }) as Row[];

  const rows = raw.filter((r) => sessionClassName(r) && text(r.Organization));
  const skippedMissingNameOrOrg = raw.length - rows.length;
  console.log(`Found ${rows.length} session rows on "${sheetName}"`);
  if (skippedMissingNameOrOrg > 0) {
    console.log(
      `⏭️  Skipped ${skippedMissingNameOrOrg} row(s) missing Organization or Class/Session Name`
    );
  }
  if (consolidateByName) {
    console.log("🔗 Consolidating activities by organization + class name");
  }
  if (merge) {
    console.log("🧩 Merge mode: keep existing JSON, replace orgs present in this sheet");
  }

  // Build website hints: prefer spreadsheet sheets over hardcoded fallbacks.
  const fallbackWebsiteByName = new Map<string, string>();
  for (const [name, url] of Object.entries(ORG_WEBSITES)) {
    const valid = validHttpUrl(url);
    if (valid) {
      fallbackWebsiteByName.set(normalizeName(canonicalOrgName(name)), valid);
    }
  }

  const sheetOrgWebsiteByName = new Map<string, string>();
  const discoverySheet = workbook.Sheets["Business Discovery"];
  if (discoverySheet) {
    const discovery = XLSX.utils.sheet_to_json(discoverySheet, {
      defval: null,
    }) as Row[];
    for (const row of discovery) {
      const rawName = text(row["Business Name"]) ?? text(row["Organization Name"]);
      const website = validHttpUrl(row.Website) ?? validHttpUrl(row["Website URL"]);
      if (!rawName || !website) continue;
      const key = normalizeName(canonicalOrgName(rawName));
      if (!sheetOrgWebsiteByName.has(key)) {
        sheetOrgWebsiteByName.set(key, website);
      }
    }
  }
  const orgsSheet = workbook.Sheets.Organizations;
  if (orgsSheet) {
    const orgRows = XLSX.utils.sheet_to_json(orgsSheet, {
      defval: null,
    }) as Row[];
    for (const row of orgRows) {
      const rawName = text(row["Organization Name"]);
      const website = validHttpUrl(row.Website) ?? validHttpUrl(row["Source URL"]);
      if (!rawName || !website) continue;
      const key = normalizeName(canonicalOrgName(rawName));
      // Organizations sheet overrides Business Discovery.
      sheetOrgWebsiteByName.set(key, website);
    }
  }

  function rowWebsite(row: Row): string | null {
    const trailingUrl =
      Object.entries(row)
        .filter(([k]) => /^__EMPTY/.test(k))
        .map(([, v]) => validHttpUrl(v))
        .find((v): v is string => Boolean(v)) ?? null;
    return (
      validHttpUrl(row.Website) ??
      validHttpUrl(row["Website URL"]) ??
      validHttpUrl(row["Source URL"]) ??
      validHttpUrl(row.Registration) ??
      validHttpUrl(row.p) ??
      trailingUrl
    );
  }

  // Collect per-org URLs directly from Manual Entry Session so updated
  // spreadsheet URLs always beat stale fallbacks.
  const sessionUrlsByOrg = new Map<string, Set<string>>();
  for (const row of rows) {
    const orgName = canonicalOrgName(text(row.Organization)!);
    const key = normalizeName(orgName);
    const url = rowWebsite(row);
    if (!url) continue;
    let set = sessionUrlsByOrg.get(key);
    if (!set) {
      set = new Set<string>();
      sessionUrlsByOrg.set(key, set);
    }
    set.add(url);
  }

  function websiteForOrg(orgName: string): string | null {
    const key = normalizeName(orgName);
    const sessionUrls = sessionUrlsByOrg.get(key);
    if (sessionUrls && sessionUrls.size === 1) {
      return [...sessionUrls][0];
    }
    if (sessionUrls && sessionUrls.size > 1) {
      // Provider uses class-specific URLs (e.g. Broadway Rise): prefer a matching
      // org-level URL from other sheets, else derive the shared origin.
      const sheetOrg = sheetOrgWebsiteByName.get(key);
      if (sheetOrg) return sheetOrg;
      const first = [...sessionUrls][0];
      try {
        return `${new URL(first).origin}/`;
      } catch {
        return first;
      }
    }
    return sheetOrgWebsiteByName.get(key) ?? fallbackWebsiteByName.get(key) ?? null;
  }

  const orgIds = new Map<string, string>();
  const locIds = new Map<string, string>(); // key: orgId|address
  const locById = new Map<string, Row>();
  const activityIds = new Map<string, string>(); // key: orgId|name|category|ageMin|ageMax
  const activityById = new Map<string, Row>();
  const activityNotesById = new Map<string, string[]>();
  // Deduplicates overlapping day slots created when expanding multi-day rows.
  const sessionBySlot = new Map<string, { session: Row; fromMultiDay: boolean }>();

  const organizations: Row[] = [];
  const locations: Row[] = [];
  const activities: Row[] = [];
  const sessions: Row[] = [];
  const unknownSubcategories = new Set<string>();

  let orgSeq = 1;
  let locSeq = 1;
  let actSeq = 1;
  let sessSeq = 1;
  /** When merging, reuse existing Organization IDs so profiles stay linked. */
  const reusableOrgIdsByName = new Map<string, string>();
  /** Prefer existing Location IDs for the same org + address (stable profile links). */
  const reusableLocIdsByOrgAddress = new Map<string, string>();
  /** Prefer existing Activity IDs so /activities/[id] links stay stable on re-import. */
  const reusableActIdsByKey = new Map<string, string>();
  /** Prefer existing Session IDs for matching slots on re-import. */
  const reusableSessIdsBySlot = new Map<string, string>();

  if (merge) {
    // Continue ID sequences past existing site JSON so merges don't collide.
    const existingOrgs = readExistingJson(path.join(outputDir, "organizations.json"));
    const existingLocs = readExistingJson(path.join(outputDir, "locations.json"));
    const existingActs = readExistingJson(path.join(outputDir, "activities.json"));
    const existingSess = readExistingJson(path.join(outputDir, "sessions.json"));
    orgSeq = maxNumericId(existingOrgs, "Organization ID") + 1;
    locSeq = maxNumericId(existingLocs, "Location ID") + 1;
    actSeq = maxNumericId(existingActs, "Activity ID") + 1;
    sessSeq = maxNumericId(existingSess, "Session ID") + 1;
    for (const org of existingOrgs) {
      const name = text(org["Organization Name"]);
      const id = text(org["Organization ID"]);
      if (!name || !id) continue;
      const key = normalizeName(canonicalOrgName(name));
      // Prefer the lowest/first ID if duplicates exist.
      if (!reusableOrgIdsByName.has(key)) {
        reusableOrgIdsByName.set(key, id);
      }
    }
    for (const loc of existingLocs) {
      const orgId = text(loc["Organization ID"]);
      const address = text(loc["Street Address"]) ?? text(loc["Location Name"]);
      const id = text(loc["Location ID"]);
      if (!orgId || !address || !id) continue;
      const key = `${orgId}|${address}`;
      if (!reusableLocIdsByOrgAddress.has(key)) {
        reusableLocIdsByOrgAddress.set(key, id);
      }
    }
    for (const act of existingActs) {
      const orgId = text(act["Organization ID"]);
      const name = text(act["Activity Name"]);
      const type = text(act["Activity Type"]);
      const id = text(act["Activity ID"]);
      if (!orgId || !name || !type || !id) continue;
      const key = [orgId, name.toLowerCase(), type.toLowerCase()].join("|");
      if (!reusableActIdsByKey.has(key)) {
        reusableActIdsByKey.set(key, id);
      }
    }
    for (const sess of existingSess) {
      const actId = text(sess["Activity ID"]);
      const locId = text(sess["Location ID"]) ?? "";
      const day = text(sess["Days of the Week"]) ?? "";
      const start = text(sess["Start Time"]) ?? "";
      const end = text(sess["End Time"]) ?? "";
      const dates = text(sess["Price Notes"]) ?? "";
      const id = text(sess["Session ID"]);
      if (!actId || !id) continue;
      const ageMin = sess["Minimum Age Override"] ?? "";
      const ageMax = sess["Maximum Age Override"] ?? "";
      const key = [actId, locId, day, start, end, dates, ageMin, ageMax].join("|");
      if (!reusableSessIdsBySlot.has(key)) {
        reusableSessIdsBySlot.set(key, id);
      }
    }
  }

  for (const row of rows) {
    const address = text(row.Address);
    // The sheet lists the 97th Street Launch classes under the 81st Street name.
    // Keep those classes on the Launch @ FunFit Kids profile.
    const orgName =
      canonicalOrgName(text(row.Organization)!) ===
        "Launch Math + Science Centers" &&
      Boolean(address && /\b97(?:th)?\b/i.test(address))
        ? "Launch @ FunFit Kids"
        : canonicalOrgName(text(row.Organization)!);
    const className = sessionClassName(row)!;
    const categoryRaw = text(row.Category);
    const category =
      (categoryRaw && CATEGORY_MAP[categoryRaw]) ||
      categoryRaw ||
      "Learning & Enrichment";
    const subcategory = normalizeSubcategoryList(
      text(row.Subcategory),
      unknownSubcategories
    );
    // Prefer Format (Session 11+) / Activity Type; CMOM Puppet Play → Workshop.
    const rawActivityType = rowActivityFormat(row);
    const activityType = /origamiusa/i.test(className)
      ? "Drop-in Class"
      : canonicalActivityType(
          rawActivityType ??
            (className.toLowerCase().includes("puppet play")
              ? "Workshop"
              : null),
          defaultActivityType
        );
    const schedulePattern = /origamiusa/i.test(className)
      ? "One-time"
      : schedulePatternForType(activityType);
    const ageMin = num(row["Minimum Age"]);
    const ageMax = num(row["Maximum Age"]);
    const days = text(row["Day(s)"]);
    const startTime = to24h(row["Start Time"]);
    const endTime = to24h(row["End Time"]);
    const sessionDates = sessionDatesText(row["Session Dates (as shown)"]);
    const { cost, price, frequency } = resolveCostFields(row);
    const crossStreets = text(row["Cross Streets"]);
    // DB25+: dedicated class blurb (distinct from freeform Notes).
    const classDescription =
      text(row["Class Description"]) ?? text(row["Class description"]);
    const notes = text(row.Notes);
    const registration = normalizeRegistrationLabel(
      text(row.Registration) ?? text(row.p)
    );
    const orgWebsite = websiteForOrg(orgName);
    const sourceUrl = rowWebsite(row) ?? orgWebsite;
    const sourceType = text(row["Source Type"]);
    const zip = parseZip(address);

    if (!orgIds.has(orgName)) {
      const reuseId = reusableOrgIdsByName.get(normalizeName(orgName));
      const id = reuseId ?? `ORG-${pad(orgSeq++)}`;
      orgIds.set(orgName, id);
      organizations.push({
        "Organization ID": id,
        "Organization Name": orgName,
        "Organization Type": isIncomingSheet
          ? "Business"
          : "Afterschool Provider",
        Description: null,
        Website: orgWebsite,
        "Contact Email": null,
        Phone: null,
        "Logo URL": logoForOrganization(orgName),
        "Instagram URL": null,
        Status: "Active",
        "Source URL": orgWebsite,
        "Last Verified": null,
        Notes: sourceType,
        "External ID": null,
      });
    }
    const orgId = orgIds.get(orgName)!;

    const locKey = `${orgId}|${address ?? orgName}`;
    if (!locIds.has(locKey)) {
      const id =
        reusableLocIdsByOrgAddress.get(locKey) ?? `LOC-${pad(locSeq++)}`;
      locIds.set(locKey, id);
      const loc: Row = {
        "Location ID": id,
        "Location Name": orgName,
        "Organization ID": orgId,
        "Venue Type": null,
        Description: null,
        "Street Address": address,
        "Address Line 2": null,
        "Cross Streets": isPlaceholderCross(crossStreets) ? null : crossStreets,
        Neighborhood: inferNeighborhood(address, orgName, crossStreets),
        Borough: "Manhattan",
        "Zip Code": zip,
        Latitude: null,
        Longitude: null,
        Website: orgWebsite,
        Phone: null,
        "Opening Hours": null,
        "Admission Price": null,
        "Admission Notes": null,
        Setting: null,
        "Minimum Age": null,
        "Maximum Age": null,
        "Amenities/Accessibility": null,
        "Kid Friendly Features": null,
        "Image URL": null,
        "Public Listing": "Yes",
        "Source URL": orgWebsite,
        Status: "Active",
        "Last Verified": null,
        Notes: null,
      };
      locations.push(loc);
      locById.set(id, loc);
    } else {
      const existing = locById.get(locIds.get(locKey)!)!;
      // Prefer a real cross-street over placeholder / empty.
      if (
        crossStreets &&
        !isPlaceholderCross(crossStreets) &&
        isPlaceholderCross(text(existing["Cross Streets"]))
      ) {
        existing["Cross Streets"] = crossStreets;
      }
    }
    const locId = locIds.get(locKey)!;

    // Same class name + activity type → one activity card; times become
    // separate sessions. Include type so Holiday Camp / Summer Camp rows
    // with the same name stay distinct (Dazzling Discoveries, etc.).
    // Session sheet historically also keyed category + age band.
    const actKey = consolidateByName
      ? [orgId, className.toLowerCase(), activityType.toLowerCase()].join("|")
      : [
          orgId,
          className.toLowerCase(),
          category,
          activityType.toLowerCase(),
          ageMin ?? "",
          ageMax ?? "",
        ].join("|");

    if (!activityIds.has(actKey)) {
      const stableKey = [
        orgId,
        className.toLowerCase(),
        activityType.toLowerCase(),
      ].join("|");
      const reusedActId = reusableActIdsByKey.get(stableKey);
      if (reusedActId) reusableActIdsByKey.delete(stableKey);
      const id = reusedActId ?? `ACT-${pad(actSeq++)}`;
      activityIds.set(actKey, id);
      const initialNotes = notes ? [notes] : [];
      activityNotesById.set(id, initialNotes);
      const activityRow: Row = {
        "Activity ID": id,
        "Activity Name": className,
        "Organization ID": orgId,
        "Default Location ID": locId,
        "Default Location Name": orgName,
        Description: classDescription,
        "Primary Category": category,
        Subcategory: subcategory,
        "Secondary Categories": null,
        "Activity Type": activityType,
        Setting: null,
        "Age Minimum": ageMin,
        "Age Maximum": ageMax,
        "Grade Minimum": null,
        "Grade Maximum": null,
        "Drop-Off Allowed": null,
        "Adult Required": null,
        "Schedule Pattern": schedulePattern,
        "Price Minimum": price,
        "Price Maximum": price,
        "Registration Requirement": registration,
        "Registration URL": sourceUrl,
        "Seasonal Tags": null,
        "Image URL": null,
        "Source URL": sourceUrl,
        Status: "Active",
        "Last Verified": null,
        Notes: notes,
      };
      activities.push(activityRow);
      activityById.set(id, activityRow);
    } else {
      const existing = activityById.get(activityIds.get(actKey)!)!;
      // Later rows may carry the blurb, URL, or notes when the first row was empty.
      const currentDesc = text(existing.Description);
      if (
        classDescription &&
        (!currentDesc ||
          /sawyer-listed/i.test(currentDesc) ||
          classDescription.length > currentDesc.length)
      ) {
        existing.Description = classDescription;
      }
      if (sourceUrl && !text(existing["Registration URL"])) {
        existing["Registration URL"] = sourceUrl;
      }
      if (sourceUrl && !text(existing["Source URL"])) {
        existing["Source URL"] = sourceUrl;
      }
      existing["Registration Requirement"] = mergeRegistrationLabels(
        text(existing["Registration Requirement"]),
        registration
      );
      if (subcategory) {
        existing.Subcategory = mergeSubcategories(
          text(existing.Subcategory),
          subcategory
        );
      }
      if (notes) {
        const list = activityNotesById.get(existing["Activity ID"] as string)!;
        if (!list.includes(notes)) {
          list.push(notes);
          existing.Notes = list.join(" · ");
        }
      }
      // Widen age band across consolidated same-name rows.
      if (ageMin !== null) {
        const prev = num(existing["Age Minimum"]);
        existing["Age Minimum"] =
          prev === null ? ageMin : Math.min(prev, ageMin);
      }
      if (ageMax !== null) {
        const prev = num(existing["Age Maximum"]);
        existing["Age Maximum"] =
          prev === null ? ageMax : Math.max(prev, ageMax);
      }
      if (price !== null) {
        const prevMin = num(existing["Price Minimum"]);
        const prevMax = num(existing["Price Maximum"]);
        existing["Price Minimum"] =
          prevMin === null ? price : Math.min(prevMin, price);
        existing["Price Maximum"] =
          prevMax === null ? price : Math.max(prevMax, price);
      }
    }
    const actId = activityIds.get(actKey)!;

    const expandedDays = expandDaysOfWeek(days);
    const isMultiDay = expandedDays.length > 1;

    for (const day of expandedDays) {
      const slotKey = [
        actId,
        locId ?? "",
        day ?? "",
        startTime ?? "",
        endTime ?? "",
        sessionDates ?? "",
        ageMin ?? "",
        ageMax ?? "",
      ].join("|");
      const existingSlot = sessionBySlot.get(slotKey);

      if (isMultiDay && existingSlot) {
        const existingPrice =
          typeof existingSlot.session["Price Amount"] === "number"
            ? (existingSlot.session["Price Amount"] as number)
            : null;
        if (
          price !== null &&
          (existingPrice === null || price < existingPrice)
        ) {
          existingSlot.session["Price Amount"] = price;
          existingSlot.session["Cost Structure"] = cost;
          existingSlot.session.Frequency = frequency;
        }
        if (!text(existingSlot.session.Notes) && notes) {
          existingSlot.session.Notes = notes;
        }
        if (!text(existingSlot.session.Description) && classDescription) {
          existingSlot.session.Description = classDescription;
        }
        continue;
      }

      if (!isMultiDay && existingSlot?.fromMultiDay) {
        const existingPrice =
          typeof existingSlot.session["Price Amount"] === "number"
            ? (existingSlot.session["Price Amount"] as number)
            : null;
        if (
          price !== null &&
          (existingPrice === null || price < existingPrice)
        ) {
          existingSlot.session["Price Amount"] = price;
          existingSlot.session["Cost Structure"] = cost;
          existingSlot.session.Frequency = frequency;
        }
        if (notes) {
          existingSlot.session.Notes = notes;
        }
        if (classDescription) {
          existingSlot.session.Description = classDescription;
        }
        existingSlot.fromMultiDay = false;
        continue;
      }

      // Duplicate sheet rows with the same day/time (common in Incoming Data).
      if (existingSlot) {
        const existingPrice =
          typeof existingSlot.session["Price Amount"] === "number"
            ? (existingSlot.session["Price Amount"] as number)
            : null;
        if (
          price !== null &&
          (existingPrice === null || price < existingPrice)
        ) {
          existingSlot.session["Price Amount"] = price;
          existingSlot.session["Cost Structure"] = cost;
          existingSlot.session.Frequency = frequency;
        }
        if (!text(existingSlot.session.Notes) && notes) {
          existingSlot.session.Notes = notes;
        }
        if (!text(existingSlot.session.Description) && classDescription) {
          existingSlot.session.Description = classDescription;
        }
        continue;
      }

      const reusedSessId = reusableSessIdsBySlot.get(slotKey);
      if (reusedSessId) reusableSessIdsBySlot.delete(slotKey);
      const session: Row = {
        "Session ID": reusedSessId ?? `SES-${pad(sessSeq++)}`,
        "Activity ID": actId,
        "Location ID": locId,
        "Session Name":
          [day, startTime && endTime ? `${startTime}–${endTime}` : null]
            .filter(Boolean)
            .join(" · ") || className,
        "Start Date": null,
        "End Date": null,
        "Start Time": startTime,
        "End Time": endTime,
        "Days of the Week": day,
        "Schedule Pattern": schedulePattern,
        "Minimum Age Override": ageMin,
        "Maximum Age Override": ageMax,
        "Price Amount": price,
        "Cost Structure": cost,
        Frequency: frequency,
        "Price Notes": sessionDates,
        Availability: "Available",
        "Registration Opens": null,
        "Registration Closes": null,
        "Registration URL": sourceUrl,
        Status: "Active",
        "Source URL": sourceUrl,
        "Last Verified": null,
        Description: classDescription,
        Notes: notes,
      };
      sessions.push(session);
      if (!existingSlot) {
        sessionBySlot.set(slotKey, { session, fromMultiDay: isMultiDay });
      }
    }
  }

  fs.mkdirSync(outputDir, { recursive: true });

  let outOrganizations = organizations;
  let outLocations = locations;
  let outActivities = activities;
  let outSessions = sessions;

  if (merge) {
    const existingOrgs = readExistingJson(
      path.join(outputDir, "organizations.json")
    );
    const existingLocs = readExistingJson(
      path.join(outputDir, "locations.json")
    );
    const existingActs = readExistingJson(
      path.join(outputDir, "activities.json")
    );
    const existingSess = readExistingJson(
      path.join(outputDir, "sessions.json")
    );

    const incomingOrgNames = new Set(
      organizations.map((o) =>
        normalizeName(String(o["Organization Name"] ?? ""))
      )
    );
    const removedOrgIds = new Set(
      existingOrgs
        .filter((o) =>
          incomingOrgNames.has(
            normalizeName(String(o["Organization Name"] ?? ""))
          )
        )
        .map((o) => String(o["Organization ID"] ?? "").trim())
        .filter(Boolean)
    );

    const keptOrgs = existingOrgs.filter(
      (o) =>
        !incomingOrgNames.has(
          normalizeName(String(o["Organization Name"] ?? ""))
        )
    );
    const keptLocs = existingLocs.filter(
      (l) => !removedOrgIds.has(String(l["Organization ID"] ?? "").trim())
    );
    const keptActs = existingActs.filter(
      (a) => !removedOrgIds.has(String(a["Organization ID"] ?? "").trim())
    );
    const removedActIds = new Set(
      existingActs
        .filter((a) =>
          removedOrgIds.has(String(a["Organization ID"] ?? "").trim())
        )
        .map((a) => String(a["Activity ID"] ?? "").trim())
        .filter(Boolean)
    );
    const keptSess = existingSess.filter((s) => {
      const actId = String(s["Activity ID"] ?? "").trim();
      return !removedActIds.has(actId);
    });

    outOrganizations = [...keptOrgs, ...organizations];
    outLocations = [...keptLocs, ...locations];
    outActivities = [...keptActs, ...activities];
    outSessions = [...keptSess, ...sessions];

    console.log(
      `🧩 Merged: removed ${removedOrgIds.size} prior org(s) matching sheet; kept ${keptActs.length} activities / ${keptSess.length} sessions`
    );
  }

  const writes: [string, unknown[]][] = [
    ["organizations.json", outOrganizations],
    ["locations.json", outLocations],
    ["activities.json", outActivities],
    ["sessions.json", outSessions],
  ];

  for (const [file, data] of writes) {
    const out = path.join(outputDir, file);
    fs.writeFileSync(out, JSON.stringify(data, null, 2) + "\n");
    console.log(`✅ ${file} (${data.length})`);
  }

  // Keep incoming.json if present; otherwise write empty array
  const incomingPath = path.join(outputDir, "incoming.json");
  if (!fs.existsSync(incomingPath)) {
    fs.writeFileSync(incomingPath, "[]\n");
  }

  if (unknownSubcategories.size > 0) {
    console.warn(
      `⚠️ Unrecognized subcategories not in ACTIVE_SUBCATEGORIES: ${[...unknownSubcategories].sort().join(", ")}`
    );
  }

  console.log(
    `\n🎉 Imported ${activities.length} activities / ${sessions.length} sessions from "${sheetName}"` +
      (merge
        ? ` (site totals ${outActivities.length} activities / ${outSessions.length} sessions).`
        : ".")
  );
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});

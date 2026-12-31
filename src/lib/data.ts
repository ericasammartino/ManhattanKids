import organizations from "@/data/organizations.json";
import locations from "@/data/locations.json";
import activities from "@/data/activities.json";
import sessions from "@/data/sessions.json";
import incoming from "@/data/incoming.json";
import { logoForOrganization } from "@/data/org-logos";
import type {
  Organization,
  Location,
  Activity,
  Session,
  IncomingActivity,
  EnrichedActivity,
} from "@/types";
import {
  INTEREST_CATEGORIES,
  SUBCATEGORIES,
  DAYS_OF_WEEK,
  MONTHS_OF_YEAR,
  normalizePrimaryCategory,
  normalizeMonth,
  extractSearchDays,
  activityMatchesSubcategory,
  sessionRunsOnDay,
  splitSubcategories,
  CATEGORY_PILL_FALLBACK,
  getCategoryPillStyle,
} from "@/lib/taxonomy";
import { parseMonthsFromText, sessionRunsInMonth } from "@/lib/session-display";
import { locationBandIdFromCrossStreets } from "@/lib/location-bands";
import {
  parseStartTimeMinutes,
  sessionMatchesStartTime,
  type StartTimeBucket,
} from "@/lib/activity-filters";
import {
  DURATION_OPTIONS,
  type DurationBucket,
  type LookingFor,
  type PriceBucket,
  type WhenPreset,
} from "@/lib/filter-options";
import { resolveWhenPreset } from "@/lib/when-presets";
import {
  calendarDayKey,
  formatFrequencyLabel,
  omitPastActivities,
  sessionDurationMinutes,
  todayCalendarDay,
} from "@/lib/session-display";
import { formatListingAgeRange } from "@/lib/age-format";
import { safeExternalUrl, safeImageUrl } from "@/lib/url";
export { safeExternalUrl, safeImageUrl };

/** Match category filter against single or multi-tag Primary Category values. */
function activityMatchesCategory(
  raw: string | null | undefined,
  selected: string
): boolean {
  const tokens = splitSubcategories(raw)
    .map((t) => normalizePrimaryCategory(t))
    .filter((t): t is string => Boolean(t));
  if (tokens.length === 0) {
    const whole = normalizePrimaryCategory(raw);
    return whole === selected;
  }
  return tokens.includes(selected);
}

/** Infer neighborhood when the spreadsheet left it blank (common after Sheets sync). */
const ZIP_TO_NEIGHBORHOOD: Record<string, string> = {
  "10023": "Upper West Side",
  "10024": "Upper West Side",
  "10025": "Upper West Side",
  "10069": "Upper West Side",
  "10021": "Upper East Side",
  "10028": "Upper East Side",
  "10065": "Upper East Side",
  "10075": "Upper East Side",
  "10128": "Upper East Side",
  "10019": "Midtown",
  "10022": "Midtown",
  "10036": "Midtown",
  "10001": "Chelsea",
  "10011": "Chelsea",
  "10003": "East Village",
  "10009": "East Village",
  "10012": "SoHo",
  "10013": "Tribeca",
  "10014": "Greenwich Village",
  "10026": "Harlem",
  "10027": "Harlem",
  "10029": "Harlem",
  "10030": "Harlem",
  "10031": "Harlem",
  "10032": "Washington Heights",
  "10033": "Washington Heights",
  "10034": "Washington Heights",
  "10040": "Washington Heights",
  "10004": "Financial District",
  "10005": "Financial District",
  "10006": "Financial District",
  "10007": "Financial District",
  "10038": "Financial District",
  "10280": "Battery Park City",
  "10002": "Chinatown",
};

function nonempty(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s.length > 0 ? s : null;
}

/** Providers known to be UWS when the spreadsheet omits zip/address. */
const KNOWN_UWS_ORG_NAMES = [
  "discovery programs",
  "funfit kids",
  "central park tennis center",
  "nyc elite gymnastics",
  "robofun",
  "zplayschool",
  "supermud pottery",
  "bloomingdale library",
  "riverside library",
  "goddard riverside",
  "children’s aid",
  "children's aid",
  "west side ymca",
  "elliott’s classes",
  "elliott's classes",
  "tim morehouse",
  "writopia",
  "marlene meyerson",
];

/** Infer UWS from street address text when zip is missing. */
function neighborhoodFromAddress(address: string): string | null {
  const a = address.toLowerCase();

  // Explicit zip anywhere in the string
  const zipMatch = a.match(/\b(100\d{2})\b/);
  if (zipMatch && ZIP_TO_NEIGHBORHOOD[zipMatch[1]]) {
    return ZIP_TO_NEIGHBORHOOD[zipMatch[1]];
  }

  // Classic UWS corridors
  if (
    /\bwest end ave/.test(a) ||
    /\briverside (blvd|drive|dr)\b/.test(a) ||
    /\bamsterdam ave/.test(a) ||
    /\bcolumbus ave/.test(a) ||
    /\bcentral park west\b/.test(a) ||
    /\bcpw\b/.test(a)
  ) {
    return "Upper West Side";
  }

  // West ## Street / W ## St in the UWS band (roughly 59–110)
  const westSt = a.match(/\b(?:w|west)\s*(\d{1,3})(?:st|nd|rd|th)?\s*(?:st|street)?\b/);
  if (westSt) {
    const n = Number(westSt[1]);
    if (n >= 59 && n <= 110) return "Upper West Side";
  }

  // Bare "##th Street" with Broadway / west-side context
  if (/\bbroadway\b/.test(a)) {
    const st = a.match(/\b(\d{2,3})(?:st|nd|rd|th)?\s*(?:st|street)\b/);
    if (st) {
      const n = Number(st[1]);
      if (n >= 59 && n <= 110) return "Upper West Side";
    }
    // Broadway alone with no street — often UWS in this dataset
    if (!/\beast\b/.test(a)) return "Upper West Side";
  }

  return null;
}

export function resolveNeighborhood(location?: Location | null): string | null {
  if (!location) return null;
  const explicit = nonempty(location["Neighborhood"]);
  if (explicit) return explicit;

  const zip = nonempty(location["Zip Code"]);
  if (zip && ZIP_TO_NEIGHBORHOOD[zip]) return ZIP_TO_NEIGHBORHOOD[zip];

  const address = nonempty(location["Street Address"]);
  if (address) {
    const fromAddr = neighborhoodFromAddress(address);
    if (fromAddr) return fromAddr;
  }

  const name = nonempty(location["Location Name"])?.toLowerCase() ?? "";
  if (name.includes("upper west")) return "Upper West Side";
  if (name.includes("upper east")) return "Upper East Side";
  if (KNOWN_UWS_ORG_NAMES.some((n) => name.includes(n))) {
    return "Upper West Side";
  }

  return null;
}

function withResolvedNeighborhood(location: Location): Location {
  const neighborhood = resolveNeighborhood(location);
  const borough =
    nonempty(location["Borough"]) ??
    (neighborhood ? "Manhattan" : null);
  return {
    ...location,
    Neighborhood: neighborhood,
    Borough: borough,
  };
}

function withOrgLogo(org: Organization): Organization {
  const mapped = safeImageUrl(logoForOrganization(org["Organization Name"]));
  const existing = safeImageUrl(org["Logo URL"]);
  // Prefer curated local logos so asset refreshes win over stale JSON paths.
  return {
    ...org,
    "Logo URL": mapped ?? existing,
  };
}

let organizationsCache: Organization[] | null = null;
let locationsCache: Location[] | null = null;
let rawEnrichedActivitiesCache: EnrichedActivity[] | null = null;
let activeEnrichedActivitiesCache: {
  dayKey: string;
  list: EnrichedActivity[];
} | null = null;

export const getOrganizations = (): Organization[] => {
  if (!organizationsCache) {
    organizationsCache = (organizations as unknown as Organization[]).map(
      withOrgLogo
    );
  }
  return organizationsCache;
};
export const getLocations = (): Location[] => {
  if (!locationsCache) {
    locationsCache = (locations as unknown as Location[]).map(
      withResolvedNeighborhood
    );
  }
  return locationsCache;
};
export const getActivities = (): Activity[] => activities as unknown as Activity[];
export const getSessions = (): Session[] => sessions as unknown as Session[];
export const getIncomingActivities = (): IncomingActivity[] =>
  incoming as unknown as IncomingActivity[];

export const PLACEHOLDER_IMAGES: Record<string, string> = {
  "Afterschool Care":
    "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=400&h=300&fit=crop",
  "Arts & Crafts":
    "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=400&h=300&fit=crop",
  "Arts & Creativity":
    "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=400&h=300&fit=crop",
  "Performing Arts":
    "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&h=300&fit=crop",
  "Games & Strategy":
    "https://images.unsplash.com/photo-1611195974226-ef743c8c8b2c?w=400&h=300&fit=crop",
  Dining:
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop",
  "Sports & Movement":
    "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=400&h=300&fit=crop",
  STEM:
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop",
  "STEM & Discovery":
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop",
  "Museums & Culture":
    "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400&h=300&fit=crop",
  "Learning & Enrichment":
    "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=400&h=300&fit=crop",
  Entertainment:
    "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&h=300&fit=crop",
  "Play & Exploration":
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=300&fit=crop",
  "Nature & Outdoors":
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=300&fit=crop",
  default:
    "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=400&h=300&fit=crop",
};

/** Prefer activity photo, then org logo; otherwise org-name text (no invented logos). */
export function resolveActivityImage(activity: EnrichedActivity): {
  src: string | null;
  isLogo: boolean;
  /** When set, render this org name instead of an image. */
  textFallback: string | null;
} {
  const activityImg = safeImageUrl(activity["Image URL"]);
  if (activityImg) {
    return { src: activityImg, isLogo: false, textFallback: null };
  }

  const orgName = nonempty(activity.organization?.["Organization Name"]);
  const logo =
    safeImageUrl(activity.organization?.["Logo URL"]) ??
    safeImageUrl(logoForOrganization(orgName));
  if (logo) return { src: logo, isLogo: true, textFallback: null };

  if (orgName) {
    return { src: null, isLogo: false, textFallback: orgName };
  }

  const category =
    normalizePrimaryCategory(activity["Primary Category"]) ?? "default";
  return {
    src: safeImageUrl(PLACEHOLDER_IMAGES[category] ?? PLACEHOLDER_IMAGES.default),
    isLogo: false,
    textFallback: null,
  };
}

/** Normalize punctuation so “Elliott’s” matches “elliott's” / “elliotts”. */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019\u201A\u2032`']/g, "")
    .replace(/[\u201C\u201D\u201E"]/g, "")
    .replace(/[\u2013\u2014—–-]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compactSearchText(value: string): string {
  return normalizeSearchText(value).replace(/\s+/g, "");
}

/** Light edit distance for near-miss tokens (elliots ≈ elliotts). */
function editDistanceAtMost(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  if (a === b) return true;
  const m = a.length;
  const n = b.length;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > max) return false;
    [prev, curr] = [curr, prev];
  }
  return prev[n] <= max;
}

function tokenFuzzyMatch(token: string, haystack: string): boolean {
  if (!token) return true;
  if (haystack.includes(token)) return true;
  // Near-miss only for longer tokens so short noise ("y", "a") stays strict.
  if (token.length < 4) return false;
  const words = haystack.split(/\s+/).filter(Boolean);
  const max = token.length >= 8 ? 2 : 1;
  return words.some(
    (word) =>
      Math.abs(word.length - token.length) <= max &&
      editDistanceAtMost(token, word, max)
  );
}

function activitySearchText(activity: EnrichedActivity): string {
  const parts = [
    activity["Activity Name"],
    activity["Description"],
    activity["Primary Category"],
    activity["Subcategory"],
    activity["Secondary Categories"],
    activity["Activity Type"],
    activity["Seasonal Tags"],
    activity["Default Location Name"],
    activity["Notes"],
    // Provider / org names are first-class search targets (not just class titles).
    activity.organization?.["Organization Name"],
    activity.organization?.["Organization Type"],
    activity.organization?.["Description"],
    activity.location?.["Location Name"],
    activity.location?.["Neighborhood"],
    activity.location?.["Street Address"],
    activity.location?.["Zip Code"],
    activity.location?.["Description"],
    ...(activity.sessions ?? []).map((session) => session["Option Label"]),
  ];
  return normalizeSearchText(
    parts
      .map((p) => nonempty(p) ?? "")
      .filter(Boolean)
      .join(" ")
  );
}

function organizationSearchText(activity: EnrichedActivity): string {
  return normalizeSearchText(
    [
      activity.organization?.["Organization Name"],
      activity["Default Location Name"],
      activity.location?.["Location Name"],
    ]
      .map((p) => nonempty(p) ?? "")
      .filter(Boolean)
      .join(" ")
  );
}

function matchesTextQuery(activity: EnrichedActivity, query: string): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;

  const haystack = activitySearchText(activity);
  const orgText = organizationSearchText(activity);
  const title = normalizeSearchText(activity["Activity Name"] ?? "");
  const compactQ = compactSearchText(query);
  const compactOrg = compactSearchText(
    [
      activity.organization?.["Organization Name"],
      activity["Default Location Name"],
      activity.location?.["Location Name"],
    ]
      .map((p) => nonempty(p) ?? "")
      .filter(Boolean)
      .join(" ")
  );
  const compactTitle = compactSearchText(activity["Activity Name"] ?? "");
  const compactHay = compactSearchText(haystack);

  // Phrase / substring hits (org first, then title, then full haystack).
  if (orgText.includes(q) || title.includes(q) || haystack.includes(q)) {
    return true;
  }
  if (
    compactQ.length >= 3 &&
    (compactOrg.includes(compactQ) ||
      compactTitle.includes(compactQ) ||
      compactHay.includes(compactQ))
  ) {
    return true;
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  // Prefer org-name token match so provider queries don't require title hits.
  if (orgText && tokens.every((token) => tokenFuzzyMatch(token, orgText))) {
    return true;
  }
  return tokens.every((token) => tokenFuzzyMatch(token, haystack));
}

/**
 * Match title, org/provider names, and day tokens in session schedules.
 * Supports substring, compacted near-misses ("westside" → "west side"),
 * light fuzzy token matching, and day names like "Tuesday" or "Tue".
 */
export function matchesSearch(activity: EnrichedActivity, query: string): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;

  const { days: searchDays, remainingQuery } = extractSearchDays(query);
  if (searchDays.length > 0) {
    const runsOnSearchDay = searchDays.some((d) =>
      activityRunsOnDay(activity, d)
    );
    if (
      runsOnSearchDay &&
      (!remainingQuery || matchesTextQuery(activity, remainingQuery))
    ) {
      return true;
    }
    return matchesTextQuery(activity, query);
  }

  return matchesTextQuery(activity, query);
}

export const AFTERSCHOOL_ACTIVITY_TYPE = "Afterschool Program";

/**
 * Activity-type filter match. Bare "Camp" also matches seasonal labels like
 * Holiday Camp / Summer Camp so sitewide Camp filters stay useful.
 */
function activityTypeTokens(activityType: string): string[] {
  return activityType
    .split(",")
    .map((token) => token.trim())
    .filter(Boolean);
}

export function activityTypeMatchesFilter(
  activityType: string | null | undefined,
  filterType: string
): boolean {
  const actual = nonempty(activityType);
  if (!actual) return false;
  if (actual === filterType) return true;
  const tokens = activityTypeTokens(actual);
  if (tokens.some((token) => token.toLowerCase() === filterType.toLowerCase())) {
    return true;
  }
  const a = actual.toLowerCase();
  const f = filterType.toLowerCase();
  if (f === "camp" || f === "camps") return /\bcamp\b/.test(a);
  if (a === "camp" || a === "camps") return /\bcamp\b/.test(f);
  if (
    (f === "weekly class" && (a === "class" || tokens.some((t) => t.toLowerCase() === "class"))) ||
    (f === "class" && (a === "weekly class" || tokens.some((t) => t.toLowerCase() === "weekly class")))
  ) {
    return true;
  }
  if (
    (f === "school break camp" &&
      (a === "holiday camp" ||
        tokens.some((t) => t.toLowerCase() === "holiday camp"))) ||
    (f === "holiday camp" &&
      (a === "school break camp" ||
        tokens.some((t) => t.toLowerCase() === "school break camp")))
  ) {
    return true;
  }
  return false;
}

const LAUNCH_ORGANIZATION_IDS = new Set(["ORG-0040", "ORG-0262", "ORG-0120"]);
const GODDARD_AFTERSCHOOL_ORG_IDS = new Set(["ORG-0005", "ORG-0006"]);

function activityOrganizationName(
  activity: Activity | EnrichedActivity
): string {
  const enriched = activity as EnrichedActivity;
  return (
    nonempty(enriched.organization?.["Organization Name"]) ??
    nonempty(activity["Default Location Name"]) ??
    ""
  );
}

function isLaunchOrganization(activity: Activity | EnrichedActivity): boolean {
  if (LAUNCH_ORGANIZATION_IDS.has(activity["Organization ID"])) return true;
  return /\blaunch\b/i.test(activityOrganizationName(activity));
}

function sessionStartsAfterSchool(session: Session): boolean {
  const start = parseStartTimeMinutes(session["Start Time"]);
  return start !== null && start >= AFTERSCHOOL_START_MINUTES;
}

function isLaunchAfterschoolClass(
  activity: Activity | EnrichedActivity
): boolean {
  if (!isLaunchOrganization(activity)) return false;
  const actual = nonempty(activity["Activity Type"])?.toLowerCase() ?? "";
  const launchClass =
    actual === "weekly class" ||
    actual === "class" ||
    actual === "private lesson" ||
    actual === "afterschool program";
  if (!launchClass) return false;
  const sessions = (activity as EnrichedActivity).sessions ?? [];
  // Launch Format is Weekly Class / Private Lesson, not Afterschool Program.
  // Keep the after-school Launch classes; a midday half-day is not afterschool.
  if (sessions.length === 0) return true;
  return sessions.some(sessionStartsAfterSchool);
}

function isMislabelledAfterschoolListing(
  activity: Activity | EnrichedActivity
): boolean {
  const category = nonempty(activity["Primary Category"])?.toLowerCase() ?? "";
  if (category === "dining" || category.includes("museum")) return true;
  const name = nonempty(activity["Activity Name"]) ?? "";
  if (/dimenna/i.test(name)) return true;
  if (/alice'?s tea cup/i.test(activityOrganizationName(activity))) return true;
  return false;
}

function isGenericGoddardAfterschoolDuplicate(
  activity: Activity | EnrichedActivity
): boolean {
  if (!GODDARD_AFTERSCHOOL_ORG_IDS.has(activity["Organization ID"])) {
    return false;
  }
  return (activity["Activity Name"] ?? "").trim() === "Afterschool Program";
}

export function isAfterschoolProgram(
  activity: Activity | EnrichedActivity
): boolean {
  if (isMislabelledAfterschoolListing(activity)) return false;
  if (isGenericGoddardAfterschoolDuplicate(activity)) return false;
  if (isLaunchAfterschoolClass(activity)) return true;
  const actual = nonempty(activity["Activity Type"]);
  if (!actual) return false;
  return activityTypeTokens(actual).some(
    (token) => token.toLowerCase() === AFTERSCHOOL_ACTIVITY_TYPE.toLowerCase()
  );
}

const AFTERSCHOOL_CLASS_TYPES = new Set([
  "drop-in class",
  "drop in class",
  "weekly class",
]);
const AFTERSCHOOL_WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;
const AFTERSCHOOL_START_MINUTES = 14 * 60;

function asAfterschoolAge(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function sessionIsAfterschoolClass(
  activity: Activity | EnrichedActivity,
  session: Session
): boolean {
  const weekday = AFTERSCHOOL_WEEKDAYS.some((day) =>
    sessionRunsOnDay(session["Days of the Week"], day)
  );
  if (!weekday) return false;

  const start = parseStartTimeMinutes(session["Start Time"]);
  if (start === null || start < AFTERSCHOOL_START_MINUTES) return false;

  const minAge =
    asAfterschoolAge(session["Minimum Age Override"]) ??
    asAfterschoolAge(activity["Age Minimum"]);
  return minAge !== null && minAge >= 4;
}

/**
 * Afterschool search results: labeled Afterschool Programs, plus weekday
 * drop-in and weekly classes that start at 2pm or later for ages 4 and up.
 */
function isBabyToddlerMovement(activity: EnrichedActivity): boolean {
  return splitSubcategories(activity.Subcategory).some(
    (token) => token.toLowerCase() === "baby & toddler movement"
  );
}

export function isAfterschoolSearchActivity(
  activity: EnrichedActivity
): boolean {
  if (isBabyToddlerMovement(activity)) return false;
  if (isAfterschoolProgram(activity)) return true;
  const actual = nonempty(activity["Activity Type"]);
  if (!actual) return false;
  const isClass = activityTypeTokens(actual).some((token) =>
    AFTERSCHOOL_CLASS_TYPES.has(token.toLowerCase())
  );
  if (!isClass) return false;
  return (activity.sessions ?? []).some((session) =>
    sessionIsAfterschoolClass(activity, session)
  );
}

function origamiSessionDate(session: Session): string | null {
  const notes = String(session["Price Notes"] ?? "").trim();
  const us = notes.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!us) return session["Start Date"];
  const yearRaw = Number(us[3]);
  const year = yearRaw < 100 ? 2000 + yearRaw : yearRaw;
  return `${year}-${String(Number(us[1])).padStart(2, "0")}-${String(Number(us[2])).padStart(2, "0")}`;
}

/** AMNH OrigamiUSA sessions are one-day drop-ins, not weekly classes. */
function correctOrigamiDropInListing(
  activity: EnrichedActivity
): EnrichedActivity {
  const name = (activity["Activity Name"] ?? "").trim();
  if (!name.startsWith("OrigamiUSA:")) return activity;
  const org = (
    activity.organization?.["Organization Name"] ??
    activity["Default Location Name"] ??
    ""
  ).toLowerCase();
  if (!org.includes("natural history")) return activity;
  return {
    ...activity,
    "Activity Type": "Drop-in Class",
    "Schedule Pattern": "One-time",
    sessions: (activity.sessions ?? []).map((session) => {
      const day = origamiSessionDate(session);
      return {
        ...session,
        "Start Date": day,
        "End Date": day,
        "Schedule Pattern": "One-time",
      };
    }),
  };
}

function getRawEnrichedActivities(): EnrichedActivity[] {
  if (rawEnrichedActivitiesCache) return rawEnrichedActivitiesCache;

  const orgs = getOrganizations();
  const locs = getLocations();
  const sess = getSessions();
  const acts = getActivities();
  const orgById = new Map(orgs.map((org) => [org["Organization ID"], org]));
  const locById = new Map(locs.map((loc) => [loc["Location ID"], loc]));
  const sessionsByActivity = new Map<string, Session[]>();
  for (const session of sess) {
    const activityId = session["Activity ID"];
    const list = sessionsByActivity.get(activityId);
    if (list) list.push(session);
    else sessionsByActivity.set(activityId, [session]);
  }

  rawEnrichedActivitiesCache = acts.map((activity) =>
    correctOrigamiDropInListing({
      ...activity,
      organization: orgById.get(activity["Organization ID"]),
      location: locById.get(activity["Default Location ID"]),
      sessions: sessionsByActivity.get(activity["Activity ID"]) ?? [],
    })
  );
  return rawEnrichedActivitiesCache;
}

export function getEnrichedActivities(): EnrichedActivity[] {
  const now = new Date();
  const dayKey = calendarDayKey(todayCalendarDay(now));
  if (
    activeEnrichedActivitiesCache &&
    activeEnrichedActivitiesCache.dayKey === dayKey
  ) {
    return activeEnrichedActivitiesCache.list;
  }
  const list = omitPastActivities(getRawEnrichedActivities(), now);
  activeEnrichedActivitiesCache = { dayKey, list };
  return list;
}

/** Afterschool-only list for the dedicated Afterschool tab. */
export function getAfterschoolPrograms(): EnrichedActivity[] {
  return getEnrichedActivities().filter(isAfterschoolProgram);
}

export function getActivityById(id: string): EnrichedActivity | undefined {
  return getEnrichedActivities().find((a) => a["Activity ID"] === id);
}

export const CATEGORIES = [...INTEREST_CATEGORIES];
export const SUBCATEGORY_OPTIONS = [...SUBCATEGORIES];
export const DAY_OPTIONS = [...DAYS_OF_WEEK];
export const MONTH_OPTIONS = [...MONTHS_OF_YEAR];

/**
 * Tailwind class pairs for legacy call sites. Prefer getCategoryPillStyle()
 * (inline styles) so arbitrary hex washes are never purged by Tailwind JIT.
 */
export const CATEGORY_COLORS: Record<string, string> = {
  "Arts & Crafts": "bg-[#F4D5D4] text-[#964043]",
  "Arts & Creativity": "bg-[#F4D5D4] text-[#964043]",
  "Performing Arts": "bg-[#FDD8E3] text-[#961549]",
  "Games & Strategy": "bg-[#D6E8E8] text-[#26606B]",
  Dining: "bg-[#FDE0D4] text-[#953F21]",
  "Sports & Movement": "bg-[#FEF3C8] text-[#885A13]",
  STEM: "bg-[#E8DBE4] text-[#632668]",
  "Play & Exploration": "bg-[#DFE8C9] text-[#496421]",
  "Learning & Enrichment": "bg-[#FEE0CC] text-[#973600]",
  "Afterschool Care": "bg-[#D5EFE8] text-[#216B61]",
  Entertainment: "bg-[#E9DEDD] text-[#65424A]",
  "Museums & Culture": "bg-[#E9DEDD] text-[#65424A]",
};

export { getCategoryPillStyle, CATEGORY_PILL_FALLBACK };

export const CATEGORY_ICONS: Record<string, string> = {
  "Afterschool Care": "🏫",
  "Arts & Crafts": "🎨",
  "Arts & Creativity": "🎨",
  "Performing Arts": "🎭",
  "Games & Strategy": "♟️",
  Dining: "🍽️",
  Entertainment: "🎭",
  "Learning & Enrichment": "📚",
  "Museums & Culture": "🏛️",
  "Play & Exploration": "🌿",
  "Sports & Movement": "⚽",
  STEM: "🔬",
};

export const NEIGHBORHOODS = [
  "Upper West Side",
  "Upper East Side",
  "Midtown",
  "Lower Manhattan",
  "Chelsea",
  "Greenwich Village",
  "East Village",
  "Harlem",
  "Washington Heights",
  "Tribeca",
  "SoHo",
  "Battery Park City",
  "Chinatown",
  "Financial District",
];

export type FilterState = {
  search: string;
  category: string;
  subcategory: string;
  neighborhood: string;
  /** UWS cross-street band id (e.g. "70-79") or "all". */
  locationBand: string;
  lookingFor?: LookingFor;
  categories?: string[];
  subcategories?: string[];
  locationBands?: string[];
  days?: string[];
  startTimes?: StartTimeBucket[];
  whenPreset?: WhenPreset | "";
  dateFrom?: string;
  dateTo?: string;
  customTimeFrom?: number | null;
  customTimeTo?: number | null;
  months?: string[];
  ages?: number[];
  activityTypes?: string[];
  schedulePatterns?: string[];
  prices?: PriceBucket[];
  registrations?: string[];
  commitments?: string[];
  caregivers?: string[];
  schoolPickups?: string[];
  durations?: DurationBucket[];
  accessibility?: string[];
  amenities?: string[];
  kidFeatures?: string[];
  seasons?: string[];
  schoolBreaks?: string[];
  skillLevels?: string[];
  settings?: string[];
  venueTypes?: string[];
  openNow?: boolean;
  freeAdmission?: boolean;
  /** Child's age — program must include this age in [min, max] inclusive. */
  age: number | null;
  ageMin: number | null;
  ageMax: number | null;
  activityType: string;
  schedulePattern: string;
  day: string;
  startTime?: StartTimeBucket | "all";
  month: string;
};

function splitTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return String(raw)
    .split(/[,;/|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function includesTag(
  haystack: string | null | undefined,
  needle: string
): boolean {
  const lower = needle.toLowerCase();
  return splitTags(haystack).some((t) => t.toLowerCase() === lower);
}

function textBlob(...parts: Array<string | null | undefined>): string {
  return parts
    .map((p) => nonempty(p) ?? "")
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/**
 * True when Cost Type is Free (stored on session Frequency as "Free").
 * Do not treat $0, Included with admission, or free-worded notes as free.
 */
export function isFreeActivity(activity: EnrichedActivity): boolean {
  const sessions = activity.sessions ?? [];
  return sessions.some(
    (s) => formatFrequencyLabel(s.Frequency) === "free"
  );
}

/**
 * True when the listing itself is free under Cost Type — not Included with
 * admission/membership, and not a paid program with a free note.
 */
export function isListedAsFree(activity: EnrichedActivity): boolean {
  return isFreeActivity(activity);
}

function activityMatchesPrice(
  activity: EnrichedActivity,
  bucket: PriceBucket
): boolean {
  const sessions = activity.sessions ?? [];
  const amounts = sessions
    .map((s) => s["Price Amount"])
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  const minActRaw = activity["Price Minimum"];
  const minAct =
    typeof minActRaw === "number" && Number.isFinite(minActRaw)
      ? minActRaw
      : null;
  const allAmounts = [
    ...amounts,
    ...(minAct !== null ? [minAct] : []),
  ];
  const isFree = isFreeActivity(activity);

  if (bucket === "free") return isFree;
  if (allAmounts.length === 0) return false;
  const min = Math.min(...allAmounts);
  if (bucket === "under-25") return min > 0 && min < 25;
  if (bucket === "25-75") return min >= 25 && min <= 75;
  if (bucket === "75-150") return min > 75 && min <= 150;
  if (bucket === "150-plus") return min > 150;
  return false;
}

function activityMatchesCommitment(
  activity: EnrichedActivity,
  commitment: string
): boolean {
  const type = nonempty(activity["Activity Type"])?.toLowerCase() ?? "";
  const pattern = nonempty(activity["Schedule Pattern"])?.toLowerCase() ?? "";
  const sessionPatterns = (activity.sessions ?? [])
    .map((s) => nonempty(s["Schedule Pattern"])?.toLowerCase() ?? "")
    .join(" ");
  const costs = (activity.sessions ?? [])
    .map((s) => nonempty(s["Cost Structure"])?.toLowerCase() ?? "")
    .join(" ");
  const blob = `${type} ${pattern} ${sessionPatterns} ${costs}`;

  if (commitment === "One-time") {
    return blob.includes("one-time") || blob.includes("one time");
  }
  if (commitment === "Drop-in") {
    return (
      type.includes("drop-in") ||
      blob.includes("drop-in") ||
      blob.includes("drop in") ||
      blob.includes("open play")
    );
  }
  if (commitment === "Recurring") {
    return (
      blob.includes("recurring") ||
      blob.includes("weekly") ||
      type === "afterschool program" ||
      type === "class" ||
      type === "weekly class"
    );
  }
  if (commitment === "Full Semester") {
    return blob.includes("semester") || blob.includes("yearly");
  }
  return false;
}

function activityMatchesCaregiver(
  activity: EnrichedActivity,
  caregiver: string
): boolean {
  const dropOff = nonempty(activity["Drop-Off Allowed"])?.toLowerCase() ?? "";
  const adult = nonempty(activity["Adult Required"])?.toLowerCase() ?? "";
  const blob = textBlob(
    activity["Notes"],
    activity["Description"],
    activity["Drop-Off Allowed"],
    activity["Adult Required"]
  );

  if (caregiver === "Drop-off") {
    if (dropOff === "yes" || dropOff === "true") return true;
    if (adult === "no" || adult === "false") return true;
    return /\bdrop[-\s]?off\b/.test(blob);
  }
  if (caregiver === "Caregiver Required") {
    if (adult === "yes" || adult === "true" || adult === "required") return true;
    return /caregiver (required|must)|adult required|parent[-\s]?child|baby\s*&\s*me|babies/.test(
      blob
    );
  }
  if (caregiver === "Caregiver Optional") {
    if (adult === "optional" || adult === "no") return true;
    return /caregiver optional|adult optional/.test(blob);
  }
  return false;
}

function activityMatchesSchoolPickup(
  activity: EnrichedActivity,
  pickup: string
): boolean {
  const blob = textBlob(
    activity["Notes"],
    activity["Description"],
    activity.organization?.["Notes"],
    activity.organization?.["Description"]
  );
  const available =
    /\bpick[-\s]?up\b/.test(blob) &&
    !/\bno pick[-\s]?up\b|\bpick[-\s]?up n\/?a\b|\bnot available\b/.test(blob);
  if (pickup === "Available") return available;
  if (pickup === "Not Available") {
    return (
      /\bno pick[-\s]?up\b|\bpick[-\s]?up:?\s*n\/?a\b|\bpick[-\s]?up not available\b/.test(
        blob
      ) || (!available && activity["Activity Type"] === AFTERSCHOOL_ACTIVITY_TYPE)
    );
  }
  return false;
}

function activityMatchesDuration(
  activity: EnrichedActivity,
  bucket: DurationBucket
): boolean {
  const opt = DURATION_OPTIONS.find((o) => o.id === bucket);
  if (!opt) return false;
  const durations = (activity.sessions ?? [])
    .map((s) => sessionDurationMinutes(s["Start Time"], s["End Time"]))
    .filter((n): n is number => n !== null);
  if (durations.length === 0) {
    // Full-day heuristic from notes when times are missing
    if (bucket === "full-day") {
      return /full[-\s]?day/.test(
        textBlob(activity["Notes"], activity["Description"])
      );
    }
    return false;
  }
  return durations.some((mins) => {
    const minOk =
      !("minInclusive" in opt) ||
      opt.minInclusive === undefined ||
      mins >= opt.minInclusive;
    const maxOk =
      !("maxExclusive" in opt) ||
      opt.maxExclusive === undefined ||
      mins < opt.maxExclusive;
    return minOk && maxOk;
  });
}

function activityMatchesSeasonOrBreak(
  activity: EnrichedActivity,
  tags: string[]
): boolean {
  if (tags.length === 0) return true;
  const seasonal = splitTags(activity["Seasonal Tags"]).map((t) =>
    t.toLowerCase()
  );
  const blob = textBlob(
    activity["Seasonal Tags"],
    activity["Notes"],
    activity["Description"]
  );
  return tags.some((tag) => {
    const lower = tag.toLowerCase();
    if (seasonal.includes(lower)) return true;
    if (tag === "Summer Break") {
      return (
        seasonal.includes("summer camp") ||
        seasonal.includes("school break") ||
        seasonal.includes("summer") ||
        blob.includes("summer break") ||
        blob.includes("summer camp")
      );
    }
    if (tag === "Other School Holidays") {
      return (
        seasonal.includes("school break") ||
        seasonal.includes("holiday season") ||
        seasonal.includes("thanksgiving") ||
        seasonal.includes("halloween") ||
        blob.includes("school holiday")
      );
    }
    return blob.includes(lower);
  });
}

function sessionInDateRange(
  session: Session,
  from: string,
  to: string
): boolean {
  const start = nonempty(session["Start Date"]);
  const end = nonempty(session["End Date"]) ?? start;
  if (!start) return false;
  // Overlap of [start,end] with [from,to]
  return start <= to && (end ?? start) >= from;
}

function asAge(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Effective age bounds: activity fields, else any session overrides. */
function activityAgeBounds(activity: EnrichedActivity): {
  min: number | null;
  max: number | null;
} {
  let min = asAge(activity["Age Minimum"]);
  let max = asAge(activity["Age Maximum"]);
  if (min !== null || max !== null) return { min, max };

  for (const session of activity.sessions ?? []) {
    const sMin = asAge(session["Minimum Age Override"]);
    const sMax = asAge(session["Maximum Age Override"]);
    if (sMin !== null) min = min === null ? sMin : Math.min(min, sMin);
    if (sMax !== null) max = max === null ? sMax : Math.max(max, sMax);
  }
  return { min, max };
}

function activityMatchesAge(
  activity: EnrichedActivity,
  age: number
): boolean {
  const { min, max } = activityAgeBounds(activity);
  if (min === null && max === null) return false;
  if (min !== null && age < min) return false;
  if (max !== null && age > max) return false;
  return true;
}

function activityRunsOnDay(
  activity: EnrichedActivity,
  day: string
): boolean {
  const sessions = activity.sessions ?? [];
  if (sessions.length === 0) return false;
  return sessions.some((s) => sessionRunsOnDay(s["Days of the Week"], day));
}

function activityRunsInMonth(
  activity: EnrichedActivity,
  month: string
): boolean {
  const canonical = normalizeMonth(month);
  if (!canonical) return false;
  const sessions = activity.sessions ?? [];
  if (sessions.some((s) => sessionRunsInMonth(s, canonical))) {
    return true;
  }
  return parseMonthsFromText(activity["Seasonal Tags"]).includes(canonical);
}

export function filterActivities(
  activities: EnrichedActivity[],
  filters: Partial<FilterState>
): EnrichedActivity[] {
  return activities.filter((activity) => {
    if (filters.search && !matchesSearch(activity, filters.search)) {
      return false;
    }

    const categories =
      filters.categories && filters.categories.length > 0
        ? filters.categories
        : filters.category && filters.category !== "all"
          ? [filters.category]
          : [];
    if (categories.length > 0) {
      const match = categories.some((c) =>
        activityMatchesCategory(activity["Primary Category"], c)
      );
      if (!match) return false;
    }

    const subcategories =
      filters.subcategories && filters.subcategories.length > 0
        ? filters.subcategories
        : filters.subcategory && filters.subcategory !== "all"
          ? [filters.subcategory]
          : [];
    if (subcategories.length > 0) {
      const match = subcategories.some((s) =>
        activityMatchesSubcategory(activity["Subcategory"], s)
      );
      if (!match) return false;
    }

    if (filters.neighborhood && filters.neighborhood !== "all") {
      const neighborhood =
        resolveNeighborhood(activity.location) ??
        nonempty(activity.location?.["Neighborhood"]);
      if (neighborhood !== filters.neighborhood) return false;
    }

    const locationBands =
      filters.locationBands && filters.locationBands.length > 0
        ? filters.locationBands
        : filters.locationBand && filters.locationBand !== "all"
          ? [filters.locationBand]
          : [];
    if (locationBands.length > 0) {
      const band = locationBandIdFromCrossStreets(
        activity.location?.["Cross Streets"]
      );
      if (!band || !locationBands.includes(band)) return false;
    }

    const ages =
      filters.ages && filters.ages.length > 0
        ? filters.ages
        : filters.age !== null && filters.age !== undefined
          ? [filters.age]
          : filters.ageMin !== null &&
              filters.ageMin !== undefined &&
              (filters.ageMax === null || filters.ageMax === undefined)
            ? [filters.ageMin]
            : [];

    if (ages.length > 0) {
      if (!ages.some((a) => activityMatchesAge(activity, a))) return false;
    } else {
      // Legacy range overlap (homepage used to send ageMin+ageMax buckets).
      if (filters.ageMin !== null && filters.ageMin !== undefined) {
        const { max } = activityAgeBounds(activity);
        if (max !== null && max < filters.ageMin) return false;
      }
      if (filters.ageMax !== null && filters.ageMax !== undefined) {
        const { min } = activityAgeBounds(activity);
        if (min !== null && min > filters.ageMax) return false;
      }
    }

    const activityTypes =
      filters.activityTypes && filters.activityTypes.length > 0
        ? filters.activityTypes
        : filters.activityType && filters.activityType !== "all"
          ? [filters.activityType]
          : [];
    if (activityTypes.length > 0) {
      const type = nonempty(activity["Activity Type"]);
      if (
        !type ||
        !activityTypes.some((filterType) =>
          activityTypeMatchesFilter(type, filterType)
        )
      ) {
        return false;
      }
    }

    const schedulePatterns =
      filters.schedulePatterns && filters.schedulePatterns.length > 0
        ? filters.schedulePatterns
        : filters.schedulePattern && filters.schedulePattern !== "all"
          ? [filters.schedulePattern]
          : [];
    if (schedulePatterns.length > 0) {
      const pattern = nonempty(activity["Schedule Pattern"]);
      if (!pattern || !schedulePatterns.includes(pattern)) return false;
    }

    const days =
      filters.days && filters.days.length > 0
        ? filters.days
        : filters.day && filters.day !== "all"
          ? [filters.day]
          : [];
    const startTimes =
      filters.startTimes && filters.startTimes.length > 0
        ? filters.startTimes
        : filters.startTime && filters.startTime !== "all"
          ? [filters.startTime]
          : [];

    const searchDays = filters.search
      ? extractSearchDays(filters.search).days
      : [];
    if (days.length > 0 && startTimes.length > 0) {
      const sessions = activity.sessions ?? [];
      const match = sessions.some(
        (s) =>
          days.some((d) => sessionRunsOnDay(s["Days of the Week"], d)) &&
          startTimes.some((t) => sessionMatchesStartTime(s["Start Time"], t))
      );
      if (!match) return false;
    } else if (days.length > 0) {
      if (!days.some((d) => activityRunsOnDay(activity, d))) return false;
    } else if (startTimes.length > 0) {
      const sessions = activity.sessions ?? [];
      const match =
        searchDays.length > 0
          ? sessions.some(
              (s) =>
                searchDays.some((d) =>
                  sessionRunsOnDay(s["Days of the Week"], d)
                ) &&
                startTimes.some((t) =>
                  sessionMatchesStartTime(s["Start Time"], t)
                )
            )
          : sessions.some((s) =>
              startTimes.some((t) =>
                sessionMatchesStartTime(s["Start Time"], t)
              )
            );
      if (!match) return false;
    }

    const months =
      filters.months && filters.months.length > 0
        ? filters.months
        : filters.month && filters.month !== "all"
          ? [filters.month]
          : [];
    if (months.length > 0) {
      if (!months.some((m) => activityRunsInMonth(activity, m))) return false;
    }

    // --- Extended discovery filters (degrade gracefully when data missing) ---

    if (filters.lookingFor === "places") {
      return false;
    }

    const when = resolveWhenPreset(filters.whenPreset);
    const whenDays =
      when.days.length > 0 && (!filters.days || filters.days.length === 0)
        ? when.days
        : [];
    if (whenDays.length > 0) {
      if (!whenDays.some((d) => activityRunsOnDay(activity, d))) return false;
    }
    const dateFrom = filters.dateFrom || when.range?.from || "";
    const dateTo = filters.dateTo || when.range?.to || "";
    if (dateFrom && dateTo) {
      const sessions = activity.sessions ?? [];
      const dated = sessions.filter((s) => nonempty(s["Start Date"]));
      if (dated.length > 0) {
        if (!dated.some((s) => sessionInDateRange(s, dateFrom, dateTo))) {
          return false;
        }
      }
      // If no session dates, keep day-of-week match only (already applied).
    }

    if (
      filters.customTimeFrom != null &&
      filters.customTimeTo != null &&
      filters.customTimeFrom < filters.customTimeTo
    ) {
      const sessions = activity.sessions ?? [];
      const match = sessions.some((s) => {
        const mins = (() => {
          const raw = s["Start Time"];
          if (!raw) return null;
          const m = String(raw)
            .trim()
            .match(/^(\d{1,2}):(\d{2})(?:\s*([AaPp][Mm]))?$/);
          if (!m) return null;
          let hours = Number(m[1]);
          const minutes = Number(m[2]);
          const meridiem = m[3]?.toLowerCase();
          if (meridiem === "pm" && hours < 12) hours += 12;
          if (meridiem === "am" && hours === 12) hours = 0;
          return hours * 60 + minutes;
        })();
        if (mins === null) return false;
        return mins >= filters.customTimeFrom! && mins < filters.customTimeTo!;
      });
      if (!match) return false;
    }

    if (filters.prices && filters.prices.length > 0) {
      if (!filters.prices.some((p) => activityMatchesPrice(activity, p))) {
        return false;
      }
    }

    if (filters.registrations && filters.registrations.length > 0) {
      const reg = nonempty(activity["Registration Requirement"]);
      if (!reg || !filters.registrations.includes(reg)) return false;
    }

    if (filters.commitments && filters.commitments.length > 0) {
      if (
        !filters.commitments.some((c) => activityMatchesCommitment(activity, c))
      ) {
        return false;
      }
    }

    if (filters.caregivers && filters.caregivers.length > 0) {
      if (
        !filters.caregivers.some((c) => activityMatchesCaregiver(activity, c))
      ) {
        return false;
      }
    }

    if (filters.schoolPickups && filters.schoolPickups.length > 0) {
      if (
        !filters.schoolPickups.some((p) =>
          activityMatchesSchoolPickup(activity, p)
        )
      ) {
        return false;
      }
    }

    if (filters.durations && filters.durations.length > 0) {
      if (
        !filters.durations.some((d) => activityMatchesDuration(activity, d))
      ) {
        return false;
      }
    }

    if (filters.settings && filters.settings.length > 0) {
      const setting = nonempty(activity["Setting"]) ?? nonempty(activity.location?.["Setting"]);
      if (
        !setting ||
        !filters.settings.some(
          (s) => s.toLowerCase() === setting.toLowerCase() || setting.toLowerCase() === "both"
        )
      ) {
        return false;
      }
    }

    if (filters.seasons && filters.seasons.length > 0) {
      if (!activityMatchesSeasonOrBreak(activity, filters.seasons)) return false;
    }
    if (filters.schoolBreaks && filters.schoolBreaks.length > 0) {
      if (!activityMatchesSeasonOrBreak(activity, filters.schoolBreaks)) {
        return false;
      }
    }

    // Accessibility / amenities / kid features primarily live on locations & orgs.
    const locAmenities = textBlob(
      activity.location?.["Amenities/Accessibility"],
      activity.location?.["Kid Friendly Features"],
      activity.organization?.["Description"],
      activity.organization?.["Notes"]
    );
    if (filters.accessibility && filters.accessibility.length > 0) {
      const locTags = splitTags(activity.location?.["Amenities/Accessibility"]);
      const hit = filters.accessibility.some(
        (a) =>
          locTags.some((t) => t.toLowerCase() === a.toLowerCase()) ||
          locAmenities.includes(a.toLowerCase())
      );
      if (!hit) return false;
    }
    if (filters.amenities && filters.amenities.length > 0) {
      const locTags = splitTags(activity.location?.["Amenities/Accessibility"]);
      const hit = filters.amenities.some(
        (a) =>
          locTags.some((t) => t.toLowerCase() === a.toLowerCase()) ||
          locAmenities.includes(a.toLowerCase())
      );
      if (!hit) return false;
    }
    if (filters.kidFeatures && filters.kidFeatures.length > 0) {
      const locTags = splitTags(activity.location?.["Kid Friendly Features"]);
      const hit = filters.kidFeatures.some(
        (a) =>
          locTags.some((t) => t.toLowerCase() === a.toLowerCase()) ||
          locAmenities.includes(a.toLowerCase())
      );
      if (!hit) return false;
    }

    // Skill level: no dedicated column yet — degrade (do not exclude).
    void filters.skillLevels;
    void filters.venueTypes;
    void filters.openNow;
    void filters.freeAdmission;

    return true;
  });
}

export function formatAgeRange(min: number | null, max: number | null): string {
  return formatListingAgeRange(asAge(min), asAge(max));
}

export function formatTime(time: string | null): string {
  if (!time) return "";
  const trimmed = String(time).trim();
  // Keep free-text times like "School dismissal" as-is.
  if (!/^\d{1,2}:\d{2}(\s*[AaPp][Mm])?$/.test(trimmed)) return trimmed;
  const [hRaw, mRaw] = trimmed.split(":");
  const h = Number(hRaw);
  const m = Number(mRaw.replace(/\D/g, ""));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return trimmed;
  const ampm = h >= 12 ? "pm" : "am";
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return m === 0
    ? `${hour}${ampm}`
    : `${hour}:${m.toString().padStart(2, "0")}${ampm}`;
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

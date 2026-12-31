/**
 * Canonical search taxonomy from Erica’s Categories / Subcategories lists.
 */

export const PRIMARY_CATEGORIES = [
  // Manual Entry Session 11+ primaries
  "Arts & Crafts",
  "Dining",
  "Games & Strategy",
  "Learning & Enrichment",
  "Museums & Culture",
  "Performing Arts",
  "Play & Exploration",
  "Sports & Movement",
  "STEM",
  // Legacy primaries kept for non-sheet / playground orgs
  "Afterschool Care",
  "Arts & Creativity",
  "Entertainment",
] as const;

/** Interest filter options shown in search. Learning & Enrichment stays last. */
export const INTEREST_CATEGORIES = [
  "Arts & Crafts",
  "Dining",
  "Games & Strategy",
  "Museums & Culture",
  "Performing Arts",
  "Play & Exploration",
  "Sports & Movement",
  "STEM",
  "Learning & Enrichment",
] as const;

export type PrimaryCategory = (typeof PRIMARY_CATEGORIES)[number];

/** Homepage results pills — Museums / Dining / legacy categories hidden for now. */
export const RESULT_PILL_CATEGORIES = [
  "Arts & Crafts",
  "Games & Strategy",
  "Performing Arts",
  "Play & Exploration",
  "Sports & Movement",
  "STEM",
  "Learning & Enrichment",
] as const;

/** Subcategories typically offered under each primary category (Manual Entry Session 11). */
export const CATEGORY_SUBCATEGORIES: Record<string, string[]> = {
  "Arts & Crafts": [
    "Animation",
    "Ceramics & Pottery",
    "Comics & Manga",
    "Cooking & Baking",
    "Crafts",
    "Painting & Drawing",
    "Sewing",
  ],
  Dining: ["Restaurants & Cafés"],
  "Games & Strategy": [
    "Board Games & RPGs",
    "Chess",
    "Video Games",
  ],
  "Learning & Enrichment": [
    "Creative Writing",
    "Cultural & Religious Education",
    "Debate",
    "Early Learning",
    "French",
    "Homework Help",
    "Languages",
    "Life Skills",
    "Mandarin",
    "Math",
    "Reading & Literacy",
    "Russian",
    "Spanish",
    "Storytime",
    "Test Prep",
    "Tutoring",
  ],
  "Museums & Culture": [
    "Cultural Experiences",
    "History",
    "Museums & Exhibits",
  ],
  "Performing Arts": [
    "Ballet",
    "Brass",
    "Contemporary Dance",
    "Dance",
    "Guitar & Ukulele",
    "Hip-hop",
    "Jazz Dance",
    "Music",
    "Music & Movement",
    "Musical Theater",
    "Percussion",
    "Piano",
    "Strings",
    "Tap",
    "Theater",
    "Voice & Singing",
    "Woodwinds",
  ],
  "Play & Exploration": [
    "Movies",
    "Play Spaces",
    "Sensory Play",
  ],
  "Sports & Movement": [
    "Baby & Toddler Movement",
    "Baseball",
    "Basketball",
    "Climbing",
    "Fencing",
    "Fitness",
    "Flag Football",
    "Golf",
    "Gymnastics",
    "Kickboxing",
    "Martial Arts",
    "Multi-sport",
    "Ninja Warrior",
    "Pickleball",
    "Skateboarding",
    "Soccer",
    "Softball",
    "Swimming",
    "Tennis",
    "Volleyball",
    "Yoga",
  ],
  STEM: [
    "Coding",
    "Engineering",
    "Robotics",
    "Science",
  ],
  // Legacy
  "Afterschool Care": [
    "Crafts",
    "Coding",
    "Dance",
    "General Afterschool",
    "Gymnastics",
    "Homework Help",
    "Math",
    "Music",
    "Robotics",
    "Science",
    "Tutoring",
  ],
  "Arts & Creativity": [
    "Crafts",
    "Dance",
    "Music",
    "Painting & Drawing",
    "Theater",
  ],
  Entertainment: ["Movies", "Attractions"],
};

/** Canonical subcategory list from Manual Entry Session 11 (+ legacy aliases). */
export const ACTIVE_SUBCATEGORIES = [
  "Academic",
  "Acting",
  "Animation",
  "Arts & Crafts",
  "Attractions",
  "Baby & Toddler Movement",
  "Ballet",
  "Baseball",
  "Basketball",
  "Board Games & RPGs",
  "Brass",
  "Ceramics",
  "Ceramics & Pottery",
  "Chess",
  "Climbing",
  "Coding",
  "Comics & Manga",
  "Contemporary",
  "Contemporary Dance",
  "Cooking & Baking",
  "Crafts",
  "Creative Writing",
  "Cultural & Religious Education",
  "Cultural Experiences",
  "Dance",
  "Debate",
  "Drama",
  "Drawing",
  "Early Learning",
  "Educational",
  "Engineering",
  "Fencing",
  "Fitness",
  "Flag Football",
  "French",
  "Gaming",
  "General Afterschool",
  "Golf",
  "Guitar & Ukulele",
  "Gymnastics",
  "Hip-hop",
  "History",
  "Homework Help",
  "Indoor Play",
  "Jazz",
  "Jazz Dance",
  "Kickboxing",
  "Language",
  "Languages",
  "Life Skills",
  "Mandarin",
  "Martial Arts",
  "Math",
  "Movies",
  "Multi-sport",
  "Museums",
  "Museums & Exhibits",
  "Music",
  "Music & Movement",
  "Musical Theater",
  "Ninja Warrior",
  "Outdoor Activities",
  "Painting",
  "Painting & Drawing",
  "Parks & Playgrounds",
  "Percussion",
  "Performing Arts",
  "Photography",
  "Piano",
  "Pickleball",
  "Play Spaces",
  "Reading",
  "Reading & Literacy",
  "Restaurants & Cafés",
  "Robotics",
  "Russian",
  "Science",
  "Sensory Play",
  "Sewing",
  "Skateboarding",
  "Soccer",
  "Softball",
  "Spanish",
  "Sports",
  "Storytime",
  "Strings",
  "Swimming",
  "Tap",
  "Technology",
  "Tennis",
  "Test Prep",
  "Theater",
  "Tutoring",
  "Video Games",
  "Visual Arts",
  "Voice & Singing",
  "Volleyball",
  "Woodwinds",
  "Writing",
  "Yoga",
] as const;

export const SUBCATEGORIES = [...ACTIVE_SUBCATEGORIES] as const;

export function subcategoriesForCategories(categories: string[]): string[] {
  if (categories.length === 0) return [...ACTIVE_SUBCATEGORIES];
  const set = new Set<string>();
  for (const cat of categories) {
    const canonical = normalizePrimaryCategory(cat) ?? cat;
    for (const sub of CATEGORY_SUBCATEGORIES[canonical] ?? []) set.add(sub);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

function activityHasCategory(
  raw: string | null | undefined,
  selected: string
): boolean {
  const tokens = splitSubcategories(raw)
    .map((token) => normalizePrimaryCategory(token))
    .filter((token): token is string => Boolean(token));
  if (tokens.length === 0) {
    return normalizePrimaryCategory(raw) === selected;
  }
  return tokens.includes(selected);
}

/**
 * Subcategory choices for the listings on the current page.
 * When categories are selected, only subcategories used by those listings remain.
 */
export function subcategoriesPresentOnActivities(
  activities: {
    "Primary Category"?: string | null;
    Subcategory?: string | null;
  }[],
  categories: string[]
): string[] {
  const selected = categories
    .map((category) => normalizePrimaryCategory(category) ?? category.trim())
    .filter(Boolean);
  const present = new Set<string>();
  for (const activity of activities) {
    if (
      selected.length > 0 &&
      !selected.some((category) =>
        activityHasCategory(activity["Primary Category"], category)
      )
    ) {
      continue;
    }
    for (const subcategory of splitSubcategories(activity.Subcategory)) {
      present.add(subcategory);
    }
  }
  return [...present].sort((a, b) => a.localeCompare(b));
}

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export const MONTHS_OF_YEAR = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export type MonthOfYear = (typeof MONTHS_OF_YEAR)[number];

const MONTH_INDEX_BY_TOKEN: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/** Normalize full or abbreviated month names ("Jan" / "january" → "January"). */
export function normalizeMonth(
  value: string | null | undefined
): MonthOfYear | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  const idx = MONTH_INDEX_BY_TOKEN[trimmed];
  return idx !== undefined ? MONTHS_OF_YEAR[idx] : null;
}

/**
 * Map historical / alternate primary-category labels onto the taxonomy.
 * Keys are lowercase; lookup is case-insensitive via normalizePrimaryCategory.
 */
const CATEGORY_ALIASES: Record<string, string> = {
  "stem & discovery": "STEM",
  "nature & outdoors": "Play & Exploration",
  "events & experiences": "Entertainment",
  "food & cooking": "Dining",
  seasonal: "Entertainment",
  // Short / common aliases
  arts: "Arts & Crafts",
  creativity: "Arts & Crafts",
  "arts and creativity": "Arts & Creativity",
  "arts & crafts": "Arts & Crafts",
  "performing arts": "Performing Arts",
  performing: "Performing Arts",
  "games & strategy": "Games & Strategy",
  games: "Games & Strategy",
  dining: "Dining",
  sports: "Sports & Movement",
  movement: "Sports & Movement",
  "sports and movement": "Sports & Movement",
  play: "Play & Exploration",
  exploration: "Play & Exploration",
  "play and exploration": "Play & Exploration",
  learning: "Learning & Enrichment",
  enrichment: "Learning & Enrichment",
  "learning and enrichment": "Learning & Enrichment",
  afterschool: "Afterschool Care",
  "after school": "Afterschool Care",
  "afterschool care": "Afterschool Care",
  "after school care": "Afterschool Care",
  museums: "Museums & Culture",
  culture: "Museums & Culture",
  "museums and culture": "Museums & Culture",
  entertainment: "Entertainment",
};

/** Extra tokens in Session Subcategory that should match a taxonomy value. */
const SUBCATEGORY_ALIASES: Record<string, string[]> = {
  "Creative Writing": ["Creative Writing", "Writing", "Essay Writing"],
  Writing: ["Writing", "Creative Writing", "Essay Writing"],
  Language: ["Language", "Early Literacy", "Debate"],
  Gaming: ["Gaming", "Tabletop Role-Playing"],
  Technology: ["Technology"],
  Ballet: ["Ballet"],
  Basketball: ["Basketball"],
  Ceramics: ["Ceramics"],
  Drama: ["Drama"],
  Acting: ["Acting"],
  Tennis: ["Tennis"],
  Soccer: ["Soccer"],
  Yoga: ["Yoga"],
  Piano: ["Piano"],
  Painting: ["Painting"],
  Reading: ["Reading"],
  Sewing: ["Sewing"],
  Chess: ["Chess"],
  Academic: ["Academic"],
};

export function normalizePrimaryCategory(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const canonical = PRIMARY_CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (canonical) return canonical;
  return CATEGORY_ALIASES[lower] ?? trimmed;
}

/** Soft dusty mauve fallback used on closed/open cards before the color map. */
export const CATEGORY_PILL_FALLBACK = {
  background: "#E9DEDD",
  color: "#65424A",
} as const;

/**
 * Primary-category wash + readable text (muted shades derived from Erica's
 * brand color palette, checked for WCAG AA text contrast).
 */
export const CATEGORY_PILL_COLORS: Record<
  string,
  { background: string; color: string }
> = {
  "Arts & Crafts": { background: "#F4D5D4", color: "#964043" },
  "Arts & Creativity": { background: "#F4D5D4", color: "#964043" },
  "Performing Arts": { background: "#FDD8E3", color: "#961549" },
  "Games & Strategy": { background: "#D6E8E8", color: "#26606B" },
  Dining: { background: "#FDE0D4", color: "#953F21" },
  "Sports & Movement": { background: "#FEF3C8", color: "#885A13" },
  STEM: { background: "#E8DBE4", color: "#632668" },
  "Play & Exploration": { background: "#DFE8C9", color: "#496421" },
  "Learning & Enrichment": { background: "#FEE0CC", color: "#973600" },
  "Museums & Culture": { background: "#E9DEDD", color: "#65424A" },
  "Afterschool Care": { background: "#D5EFE8", color: "#216B61" },
  Entertainment: { background: "#E9DEDD", color: "#65424A" },
};

/**
 * Visible category pill text. Legacy "Arts & Creativity" / "Art & Creativity"
 * display as "Arts & Crafts". Underlying taxonomy values stay unchanged.
 */
export function displayCategoryPillLabel(
  value: string | null | undefined
): string | null {
  const normalized = normalizePrimaryCategory(value);
  const label = normalized ?? value?.trim() ?? null;
  if (!label) return null;
  const lower = label.toLowerCase();
  if (
    lower === "arts & creativity" ||
    lower === "art & creativity" ||
    lower === "arts and creativity" ||
    lower === "art and creativity"
  ) {
    return "Arts & Crafts";
  }
  return label;
}

/** Resolve pill wash/text for any raw Primary Category label (aliases OK). */
export function getCategoryPillStyle(
  value: string | null | undefined
): { background: string; color: string } {
  const canonical = normalizePrimaryCategory(value);
  if (canonical && CATEGORY_PILL_COLORS[canonical]) {
    return CATEGORY_PILL_COLORS[canonical];
  }
  return CATEGORY_PILL_FALLBACK;
}

/** Prefer a specific subcategory over a broad companion tag like "Sports". */
const BROAD_SUBCATEGORY_TAGS = new Set([
  "Sports",
  "Educational",
  "Performing Arts",
]);

export function displaySubcategory(
  raw: string | null | undefined
): string | null {
  const tokens = splitSubcategories(raw);
  if (tokens.length === 0) return null;
  const specific = tokens.find((t) => !BROAD_SUBCATEGORY_TAGS.has(t));
  return specific ?? tokens[0];
}

/** Split multi-tag subcategory strings ("Swimming, Sports"). */
export function splitSubcategories(
  value: string | null | undefined
): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function subcategoryMatchTargets(selected: string): Set<string> {
  const targets = new Set<string>([selected]);
  const aliases = SUBCATEGORY_ALIASES[selected];
  if (aliases) aliases.forEach((a) => targets.add(a));
  return targets;
}

export function activityMatchesSubcategory(
  raw: string | null | undefined,
  selected: string
): boolean {
  const tokens = splitSubcategories(raw);
  if (tokens.length === 0) return false;
  const targets = subcategoryMatchTargets(selected);
  return tokens.some((token) => {
    if (targets.has(token)) return true;
    return token
      .split(/[/,]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .some((t) => targets.has(t));
  });
}

const DAY_ORDER = DAYS_OF_WEEK as readonly string[];

const DAY_TOKEN_MAP: Record<string, DayOfWeek> = {
  monday: "Monday",
  mondays: "Monday",
  mon: "Monday",
  tuesday: "Tuesday",
  tuesdays: "Tuesday",
  tue: "Tuesday",
  tues: "Tuesday",
  wednesday: "Wednesday",
  wednesdays: "Wednesday",
  wed: "Wednesday",
  weds: "Wednesday",
  thursday: "Thursday",
  thursdays: "Thursday",
  thu: "Thursday",
  thur: "Thursday",
  thurs: "Thursday",
  friday: "Friday",
  fridays: "Friday",
  fri: "Friday",
  saturday: "Saturday",
  saturdays: "Saturday",
  sat: "Saturday",
  sunday: "Sunday",
  sundays: "Sunday",
  sun: "Sunday",
};

/** Normalize full, plural, or abbreviated day names ("Tue" / "tuesdays" → "Tuesday"). */
export function normalizeDay(
  value: string | null | undefined
): DayOfWeek | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  return DAY_TOKEN_MAP[trimmed] ?? null;
}

/**
 * Extract canonical day tokens from a free-text search query
 * (e.g. "Tuesday", "Tue", "soccer on Tue") and return the remaining terms.
 */
export function extractSearchDays(
  query: string | null | undefined
): { days: DayOfWeek[]; remainingQuery: string } {
  if (!query) return { days: [], remainingQuery: "" };
  const normalized = String(query)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019\u201A\u2032`']/g, "")
    .replace(/[\u201C\u201D\u201E"]/g, "")
    .replace(/[\u2013\u2014—–-]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return { days: [], remainingQuery: "" };

  const tokens = normalized.split(" ");
  const matchedDays = tokens.map((token) => DAY_TOKEN_MAP[token] ?? null);
  const foundSet = new Set<DayOfWeek>();
  for (const day of matchedDays) {
    if (day) foundSet.add(day);
  }
  if (foundSet.size === 0) {
    return { days: [], remainingQuery: normalized };
  }

  const remainingTokens: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (matchedDays[i]) continue;
    const token = tokens[i];
    if (token === "on" && matchedDays[i + 1]) continue;
    if (
      (token === "and" || token === "or") &&
      matchedDays[i - 1] &&
      matchedDays[i + 1]
    ) {
      continue;
    }
    remainingTokens.push(token);
  }

  return {
    days: DAYS_OF_WEEK.filter((d) => foundSet.has(d)),
    remainingQuery: remainingTokens.join(" "),
  };
}

/** Parse "Monday, Wednesday" / "Monday–Thursday" / "Tue" into day names. */
export function parseDaysOfWeek(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const text = String(raw).trim();
  if (!text || /^none$/i.test(text)) return [];

  const found = new Set<string>();
  const lower = text.toLowerCase();

  const range = lower.match(
    /(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*[–—-]\s*(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i
  );
  if (range) {
    const start = capitalizeDay(range[1]);
    const end = capitalizeDay(range[2]);
    const si = DAY_ORDER.indexOf(start);
    const ei = DAY_ORDER.indexOf(end);
    if (si >= 0 && ei >= 0 && si <= ei) {
      for (let i = si; i <= ei; i++) found.add(DAY_ORDER[i]);
      return [...found];
    }
  }

  for (const day of DAY_ORDER) {
    const re = new RegExp(`\\b${day}\\b`, "i");
    if (re.test(text)) found.add(day);
  }

  const abbrev: Record<string, string> = {
    mon: "Monday",
    tue: "Tuesday",
    tues: "Tuesday",
    wed: "Wednesday",
    thu: "Thursday",
    thur: "Thursday",
    thurs: "Thursday",
    fri: "Friday",
    sat: "Saturday",
    sun: "Sunday",
  };
  for (const [abbr, day] of Object.entries(abbrev)) {
    if (new RegExp(`\\b${abbr}\\b`, "i").test(text)) found.add(day);
  }

  return [...found];
}

function capitalizeDay(value: string): string {
  const lower = value.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function sessionRunsOnDay(
  daysRaw: string | null | undefined,
  day: string
): boolean {
  const canonical = normalizeDay(day) ?? day;
  return parseDaysOfWeek(daysRaw).includes(canonical);
}

/** Compact day span for cards: "Tuesday–Friday" or "Mon, Wed". */
export function formatDayRange(days: string[]): string | null {
  if (days.length === 0) return null;
  const ordered = DAY_ORDER.filter((d) => days.includes(d));
  if (ordered.length === 0) return null;
  if (ordered.length === 1) return ordered[0];
  const indexes = ordered.map((d) => DAY_ORDER.indexOf(d));
  const contiguous = indexes.every(
    (idx, i) => i === 0 || idx === indexes[i - 1] + 1
  );
  if (contiguous) return `${ordered[0]}–${ordered[ordered.length - 1]}`;
  return ordered.join(", ");
}

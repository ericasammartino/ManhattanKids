/**
 * Search / filter option catalogs aligned with Primary Database Lists sheet
 * and the homepage search-filter mockups.
 */

export const LOOKING_FOR_OPTIONS = [
  { id: "everything", label: "Everything" },
  { id: "activities", label: "Activities" },
  { id: "places", label: "Places" },
] as const;

export type LookingFor = (typeof LOOKING_FOR_OPTIONS)[number]["id"];

export const WHEN_PRESET_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "this-week", label: "This Week" },
  { id: "this-weekend", label: "This Weekend" },
  { id: "next-week", label: "Next Week" },
  { id: "next-weekend", label: "Next Weekend" },
  { id: "custom", label: "Custom Dates" },
] as const;

export type WhenPreset = (typeof WHEN_PRESET_OPTIONS)[number]["id"];

/** Time-of-day buckets from mockup 02 / Search Filters sheet. */
export const TIME_OF_DAY_OPTIONS = [
  {
    id: "early-morning",
    label: "Early Morning",
    hint: "Before 9 AM",
    startMin: 0,
    endMin: 9 * 60,
  },
  {
    id: "morning",
    label: "Morning",
    hint: "9 AM–12 PM",
    startMin: 9 * 60,
    endMin: 12 * 60,
  },
  {
    id: "midday",
    label: "Midday",
    hint: "12–2 PM",
    startMin: 12 * 60,
    endMin: 14 * 60,
  },
  {
    id: "afterschool",
    label: "Afterschool",
    hint: "2–6 PM",
    startMin: 14 * 60,
    endMin: 18 * 60,
  },
  {
    id: "evening",
    label: "Evening",
    hint: "6 PM onward",
    startMin: 18 * 60,
    endMin: 24 * 60,
  },
] as const;

export type TimeOfDayBucket = (typeof TIME_OF_DAY_OPTIONS)[number]["id"];

export const PRICE_OPTIONS = [
  { id: "free", label: "Free" },
  { id: "under-25", label: "Under $25" },
  { id: "25-75", label: "$25–$75" },
  { id: "75-150", label: "$75–$150" },
  { id: "150-plus", label: "$150+" },
] as const;

export type PriceBucket = (typeof PRICE_OPTIONS)[number]["id"];

/** Registration Requirement (Lists) — mockup labels match spreadsheet. */
export const REGISTRATION_OPTIONS = [
  "Required",
  "Recommended",
  "Walk-ins Welcome",
] as const;

/**
 * Commitment options from mockup 03. Mapped onto Schedule Pattern /
 * Activity Type / Cost Structure where possible.
 */
export const COMMITMENT_OPTIONS = [
  "One-time",
  "Drop-in",
  "Recurring",
  "Full Semester",
] as const;

export const CAREGIVER_OPTIONS = [
  "Drop-off",
  "Caregiver Required",
  "Caregiver Optional",
] as const;

export const SCHOOL_PICKUP_OPTIONS = ["Available", "Not Available"] as const;

export const DURATION_OPTIONS = [
  { id: "under-30", label: "Under 30 min", maxExclusive: 30 },
  { id: "30-60", label: "30–60 min", minInclusive: 30, maxExclusive: 61 },
  { id: "1-2h", label: "1–2 hours", minInclusive: 60, maxExclusive: 121 },
  { id: "2h-plus", label: "2+ hours", minInclusive: 120, maxExclusive: 24 * 60 },
  { id: "full-day", label: "Full Day", minInclusive: 240 },
] as const;

export type DurationBucket = (typeof DURATION_OPTIONS)[number]["id"];

/** Accessibility subset of Amenities/Accessibility list. */
export const ACCESSIBILITY_OPTIONS = [
  "Wheelchair Accessible",
  "Accessible Entrance",
  "Elevator",
] as const;

/** Amenity subset of Amenities/Accessibility list. */
export const AMENITY_OPTIONS = [
  "Restrooms",
  "Changing Table",
  "Stroller Parking",
  "Food Available",
  "Seating",
  "Family Restroom",
  "Stroller Accessible",
] as const;

/** Kid-Friendly Features from Lists sheet (mockup 03 “etc.”). */
export const KID_FEATURE_OPTIONS = [
  "Sensory-Friendly Options",
  "Toddler-Friendly",
  "Hands-On Activities",
  "Kids' Classes",
  "Play Area",
  "Family Programming",
  "Storytime",
  "Children's Section",
  "Children's Menu",
] as const;

export const SEASON_OPTIONS = ["Fall", "Winter", "Spring", "Summer"] as const;

export const SCHOOL_BREAK_OPTIONS = [
  "Summer Break",
  "Winter Break",
  "Midwinter Break",
  "Spring Break",
  "Other School Holidays",
] as const;

/** Skill Level — not yet a spreadsheet column; UI-ready, filter degrades. */
export const SKILL_LEVEL_OPTIONS = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "All Levels",
] as const;

export const VENUE_TYPE_OPTIONS = [
  "Bakery / Dessert Shop",
  "Bookstore",
  "Community Center",
  "Cultural Center",
  "Garden / Nature Center",
  "Historic / Landmark Site",
  "Indoor Play Center",
  "Library",
  "Movie Theater",
  "Museum",
  "Other",
  "Park",
  "Performance Venue",
  "Playground",
  "Pool / Aquatic Center",
  "Recreation Center",
  "Restaurant / Café",
  "Retail / Specialty Shop",
  "School / Education Center",
  "Sports Facility / Gym",
  "Studio",
  "Theater",
  "Toy / Game Store",
] as const;

export const SETTING_OPTIONS = ["Indoor", "Outdoor", "Both", "Virtual"] as const;

export const DAY_SHORT_LABELS = [
  { id: "Monday", short: "Mon" },
  { id: "Tuesday", short: "Tue" },
  { id: "Wednesday", short: "Wed" },
  { id: "Thursday", short: "Thu" },
  { id: "Friday", short: "Fri" },
  { id: "Saturday", short: "Sat" },
  { id: "Sunday", short: "Sun" },
] as const;

/** Contextual filter keys surfaced by category (mockup 04). */
export const CONTEXTUAL_FILTERS_BY_FOCUS = {
  afterschool: [
    "School Pickup",
    "Days of Week",
    "End Time",
    "Grade",
    "Drop-off",
  ],
  camps: [
    "Camp Dates",
    "Full Day",
    "Half Day",
    "Extended Care",
    "Weekly Price",
  ],
  places: [
    "Open Now",
    "Venue Type",
    "Free Admission",
    "Amenities",
    "Indoor / Outdoor",
  ],
  classes: [
    "Skill Level",
    "Drop-in",
    "Trial Class",
    "Caregiver Participation",
    "Session Dates",
  ],
} as const;

export type QuickShortcutId =
  | "this-weekend"
  | "free"
  | "rainy-day"
  | "afterschool-pickup"
  | "baby-and-me"
  | "school-break-camps"
  | "drop-in"
  | "birthday-parties"
  | "outdoor"
  | "open-now";

export type QuickShortcut = {
  id: QuickShortcutId;
  label: string;
  /** Lucide icon name used by QuickShortcuts. */
  icon:
    | "Calendar"
    | "Ticket"
    | "CloudRain"
    | "Backpack"
    | "Baby"
    | "Sun"
    | "Clock"
    | "Cake"
    | "TreePine"
    | "MapPinned";
  /** URL query fragment applied on click (relative to results path). */
  params: Record<string, string>;
};

export const QUICK_SHORTCUTS: QuickShortcut[] = [
  {
    id: "this-weekend",
    label: "This Weekend",
    icon: "Calendar",
    params: { when: "this-weekend", looking: "everything" },
  },
  {
    id: "free",
    label: "Free Things to Do",
    icon: "Ticket",
    params: { price: "free", looking: "everything" },
  },
  {
    id: "rainy-day",
    label: "Rainy Day Ideas",
    icon: "CloudRain",
    params: { setting: "Indoor", looking: "everything" },
  },
  {
    id: "afterschool-pickup",
    label: "Afterschool Pickup",
    icon: "Backpack",
    params: {
      type: "Afterschool Program",
      pickup: "Available",
      looking: "activities",
    },
  },
  {
    id: "baby-and-me",
    label: "Baby & Me",
    icon: "Baby",
    params: { age: "0,1,2", caregiver: "Caregiver Required", looking: "everything" },
  },
  {
    id: "school-break-camps",
    label: "School Break Camps",
    icon: "Sun",
    params: {
      type: "Camp",
      breaks: "Summer Break,Winter Break,Midwinter Break,Spring Break",
      looking: "activities",
    },
  },
  {
    id: "drop-in",
    label: "Drop-in Activities",
    icon: "Clock",
    params: { commitment: "Drop-in", looking: "activities" },
  },
  {
    id: "birthday-parties",
    label: "Birthday Parties",
    icon: "Cake",
    params: { type: "Birthday Party", looking: "everything" },
  },
  {
    id: "outdoor",
    label: "Outdoor Fun",
    icon: "TreePine",
    params: { setting: "Outdoor", looking: "everything" },
  },
  {
    id: "open-now",
    label: "Open Now",
    icon: "MapPinned",
    params: { openNow: "1", looking: "places" },
  },
];

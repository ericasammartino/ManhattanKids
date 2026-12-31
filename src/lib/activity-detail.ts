import { formatAgeRange, formatTime } from "@/lib/data";
import { safeExternalUrl } from "@/lib/url";
import {
  formatSignUpWording,
  normalizeRegistrationLabel,
} from "@/lib/registration";
import {
  compareCalendarDays,
  formatCompactStartTime,
  formatFrequencyLabel,
  formatPriceWithFrequency,
  isIncludedWithAdmissionLabel,
  isIncludedWithMembershipLabel,
  isPlaceholderTime,
  resolveSessionOccurrenceDay,
  sessionCalendarDay,
  sessionOccursOnCalendarDay,
  sessionRepeatsWeekly,
  sessionScheduleBounds,
  sessionSeasonMeta,
  sessionStartTimeMinutes,
  todayCalendarDay,
  type CalendarDay,
} from "@/lib/session-display";
import {
  DAYS_OF_WEEK,
  formatDayRange,
  parseDaysOfWeek,
} from "@/lib/taxonomy";
import type { EnrichedActivity, Session } from "@/types";

const DROP_IN_TYPES = new Set([
  "Open Play",
  "Ongoing Attraction",
  "Exhibit",
  "Drop-in Class",
  "Drop-In Class",
]);

const CAMP_TYPES = new Set(["Camp", "Summer Camp", "School Break Camp"]);

const ONE_OFF_CLASS_TYPES = new Set([
  "Event",
  "Performance",
  "Open House / Info Session",
  "Birthday Party",
  "Facility Rental",
  "Open Play",
  "Ongoing Attraction",
  "Exhibit",
  "Drop-in Class",
  "Drop-In Class",
]);

const DAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

const CLOSED_DAY_RE =
  /closed\s+(?:on\s+)?(mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?)/gi;

export type ActivityDetailLayout = "drop-in" | "class";

export type ActivityFactTile = {
  label: string;
  value: string;
  hint: string | null;
};

export type WeekDayStatus = {
  day: string;
  short: string;
  status: "open" | "closed" | "none";
};

export type WhenToGoRow = {
  id: string;
  daysLabel: string;
  times: { timeLabel: string; ageLabel: string | null }[];
  closed: boolean;
  signUpUrl: string | null;
};

export type ClassDateRow = {
  id: string;
  dateLabel: string;
  timeLabel: string | null;
  ageLabel: string | null;
  monthLabel: string;
  signUpUrl: string | null;
  statusLabel: string | null;
};

export type CampOptionRow = {
  id: string;
  label: string;
  dateLabel: string | null;
  timeLabel: string | null;
  priceLabel: string | null;
  signUpUrl: string | null;
};

export type ClassScheduleRow = {
  id: string;
  dayLabel: string;
  timeLabel: string | null;
  durationLabel: string | null;
  ageLabel: string | null;
  signUpUrl: string | null;
  statusLabel: string | null;
};

export type ActivityDetailModel = {
  layout: ActivityDetailLayout;
  ongoingClass: boolean;
  facts: ActivityFactTile[];
  inviteLine: string | null;
  weekDays: WeekDayStatus[];
  whenToGo: WhenToGoRow[];
  scheduleNote: string | null;
  classDates: ClassDateRow[];
  campOptions: CampOptionRow[];
  classSchedule: ClassScheduleRow[];
  visitSticker: string | null;
  priceHeadline: string | null;
  nextClassLabel: string | null;
  visitUrl: string | null;
  signUpUrl: string | null;
  lastChecked: string | null;
};

function nonempty(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function addCalendarDays(day: CalendarDay, offset: number): CalendarDay {
  const date = new Date(day.year, day.month, day.day + offset);
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
}

function formatLongDate(day: CalendarDay): string {
  return new Date(day.year, day.month, day.day).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function monthName(day: CalendarDay): string {
  return new Date(day.year, day.month, day.day).toLocaleDateString("en-US", {
    month: "long",
  });
}

function calendarKey(day: CalendarDay): string {
  return `${day.year}-${String(day.month + 1).padStart(2, "0")}-${String(day.day).padStart(2, "0")}`;
}

function sessionTimeLabel(session: Session): string | null {
  const start = nonempty(session["Start Time"]);
  const end = nonempty(session["End Time"]);
  if (start && !isPlaceholderTime(start)) {
    const startLabel = formatTime(start);
    if (end && !isPlaceholderTime(end)) {
      return `${startLabel}–${formatTime(end)}`;
    }
    return startLabel;
  }
  if (end && !isPlaceholderTime(end)) return formatTime(end);
  return null;
}

function sessionAgeLabel(
  activity: EnrichedActivity,
  session: Session
): string | null {
  const min = session["Minimum Age Override"];
  const max = session["Maximum Age Override"];
  if (min == null && max == null) return null;
  const activityMin = activity["Age Minimum"];
  const activityMax = activity["Age Maximum"];
  if (min === activityMin && max === activityMax) return null;
  return formatAgeRange(min ?? activityMin, max ?? activityMax);
}

function isUpcomingSession(session: Session, today: CalendarDay): boolean {
  if (resolveSessionOccurrenceDay(session, today)) return true;
  const hasSchedule =
    sessionCalendarDay(session) != null ||
    parseDaysOfWeek(session["Days of the Week"]).length > 0;
  return !hasSchedule;
}

function upcomingSessions(
  activity: EnrichedActivity,
  today: CalendarDay
): Session[] {
  return (activity.sessions ?? []).filter((session) =>
    isUpcomingSession(session, today)
  );
}

/** Drop-in hours layout vs class dates you sign up for. */
export function activityDetailLayout(
  activity: EnrichedActivity
): ActivityDetailLayout {
  const type = nonempty(activity["Activity Type"]);
  if (type && DROP_IN_TYPES.has(type)) return "drop-in";
  const label = normalizeRegistrationLabel(
    activity["Registration Requirement"]
  );
  if (
    label === "No Registration Required" ||
    label === "Drop-in Optional"
  ) {
    return "drop-in";
  }
  if (
    label === "Advance Registration Required" ||
    label === "Ongoing Enrollment"
  ) {
    return "class";
  }
  return "class";
}

/** Drop-in detail pages live at /visit; classes keep /activities. */
export function activityDetailHref(
  activity: EnrichedActivity
): string {
  const id = activity["Activity ID"];
  return activityDetailLayout(activity) === "drop-in"
    ? `/visit/${id}`
    : `/activities/${id}`;
}

export function dropInPriceOptions(
  activity: EnrichedActivity
): { dropIn: boolean } {
  return { dropIn: activityDetailLayout(activity) === "drop-in" };
}

function collectNoteChunks(
  activity: EnrichedActivity,
  sessions: Session[] = activity.sessions ?? []
): string[] {
  const seen = new Set<string>();
  const chunks: string[] = [];
  const push = (raw: string | null | undefined) => {
    const text = nonempty(raw);
    if (!text) return;
    for (const part of text.split(/\s*(?:·|\|)\s*/)) {
      const note = part.trim();
      if (!note) continue;
      const key = note.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      chunks.push(note);
    }
  };
  const sessionNotes = sessions
    .map((session) => nonempty(session["Notes"]))
    .filter((note): note is string => Boolean(note));
  if (sessionNotes.length > 0) {
    for (const note of sessionNotes) push(note);
  } else {
    push(activity["Notes"]);
  }
  return chunks;
}

function notesMentionAdultRequired(activity: EnrichedActivity): boolean {
  const blob = collectNoteChunks(activity).join(" ").toLowerCase();
  return /\badult required\b/.test(blob) || /\bcaregiver required\b/.test(blob);
}

function closedDaysFromNotes(activity: EnrichedActivity): string[] {
  const found = new Set<string>();
  const blob = collectNoteChunks(activity).join(" ");
  for (const match of blob.matchAll(CLOSED_DAY_RE)) {
    const raw = match[1].replace(/s$/i, "");
    const day = raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
    if ((DAYS_OF_WEEK as readonly string[]).includes(day)) found.add(day);
  }
  return DAYS_OF_WEEK.filter((day) => found.has(day));
}

function notesMentionSchoolHolidays(activity: EnrichedActivity): boolean {
  return collectNoteChunks(activity).some((note) =>
    /school holidays?/i.test(note)
  );
}

function formatMoney(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

function sessionPriceAmounts(sessions: Session[]): number[] {
  return sessions
    .map((session) => session["Price Amount"])
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n));
}

function priceTile(
  activity: EnrichedActivity,
  sessions: Session[]
): ActivityFactTile | null {
  if (
    sessions.some((session) =>
      isIncludedWithAdmissionLabel(session.Frequency)
    ) ||
    sessions.some((session) =>
      isIncludedWithAdmissionLabel(session["Cost Structure"])
    )
  ) {
    return {
      label: "Cost",
      value: "Free with admission",
      hint: "Included with admission",
    };
  }
  if (
    sessions.some((session) =>
      isIncludedWithMembershipLabel(session.Frequency)
    )
  ) {
    return {
      label: "Cost",
      value: "With membership",
      hint: "Included with membership",
    };
  }
  if (sessions.some((session) => formatFrequencyLabel(session.Frequency) === "free")) {
    return { label: "Cost", value: "Free", hint: null };
  }

  const amounts = sessionPriceAmounts(sessions);
  const minAct =
    typeof activity["Price Minimum"] === "number"
      ? activity["Price Minimum"]
      : null;
  const maxAct =
    typeof activity["Price Maximum"] === "number"
      ? activity["Price Maximum"]
      : null;
  const min =
    amounts.length > 0 ? Math.min(...amounts) : minAct;
  const max =
    amounts.length > 0 ? Math.max(...amounts) : maxAct;

  if (min == null && max == null) return null;
  if (min === 0 && (max == null || max === 0)) {
    return { label: "Cost", value: "Free", hint: null };
  }

  const frequency =
    sessions
      .map((session) => formatFrequencyLabel(session.Frequency))
      .find((label) => label && label !== "flat rate") ?? null;
  const dropIn = activityDetailLayout(activity) === "drop-in";
  const unit =
    frequency === "class"
      ? dropIn
        ? "Per visit"
        : "Per class"
      : frequency === "session"
        ? "Per session"
        : frequency === "extra ticket"
          ? "Extra ticket"
          : frequency === "first hour"
            ? "First hour"
            : frequency
              ? `Per ${frequency}`
              : null;

  let value: string;
  if (min != null && max != null && min !== max) {
    value = `$${formatMoney(min)}–$${formatMoney(max)}`;
  } else if (min != null) {
    value = `$${formatMoney(min)}`;
  } else {
    value = `Up to $${formatMoney(max!)}`;
  }

  return {
    label: "Cost",
    value,
    hint: unit,
  };
}

function caregiverSmallLine(activity: EnrichedActivity): string | null {
  const dropOff = nonempty(activity["Drop-Off Allowed"]);
  if (dropOff) {
    const allowed = /^(yes|y|true|allowed|drop-?off)/i.test(dropOff);
    return allowed ? "Drop-off" : dropOff;
  }
  const adult = nonempty(activity["Adult Required"]);
  if (adult) {
    const required = !/^(no|n|false|not required)$/i.test(adult);
    return required ? "Grown-up stays" : "Drop-off";
  }
  if (notesMentionAdultRequired(activity)) {
    return "Grown-up stays";
  }
  return null;
}

function ageTile(activity: EnrichedActivity): ActivityFactTile {
  const min = activity["Age Minimum"];
  const max = activity["Age Maximum"];
  const rawRange =
    min === 0 && max == null ? "All ages" : formatAgeRange(min, max);
  const compactRange = rawRange === "All ages" ? "All ages" : rawRange;
  const caregiver = caregiverSmallLine(activity);
  const designedFor = nonempty(activity["Description"])?.match(
    /designed for ages?\s+([0-9]+(?:\s*[–-]\s*[0-9]+)?)/i
  );
  if (designedFor) {
    return {
      label: "Ages",
      value: (() => {
        const parts = designedFor[1]
          .split(/\s*[–-]\s*/)
          .map((part) => Number(part))
          .filter((part) => Number.isFinite(part));
        if (parts.length === 2) {
          return `Best for ${formatAgeRange(parts[0], parts[1])}`;
        }
        if (parts.length === 1) {
          return `Best for ${formatAgeRange(parts[0], parts[0])}`;
        }
        return `Best for ${designedFor[1].replace(/\s+/g, "")}`;
      })(),
      hint:
        caregiver ??
        (rawRange === "All ages" ? "All ages welcome" : rawRange),
    };
  }
  return {
    label: "Ages",
    value: compactRange,
    hint:
      caregiver ??
      (/preschool/i.test(activity["Description"] ?? "")
        ? "Preschool session"
        : null),
  };
}

function signupTile(activity: EnrichedActivity): ActivityFactTile | null {
  const raw = nonempty(activity["Registration Requirement"]);
  const contextText = [
    activity["Description"],
    ...collectNoteChunks(activity),
  ]
    .filter(Boolean)
    .join(" ");

  if (!raw) {
    if (activityDetailLayout(activity) === "drop-in") {
      return {
        label: "Sign-up",
        value: "Just show up",
        hint: "No sign-up needed",
      };
    }
    const fallback = formatSignUpWording(
      "Advance Registration Required",
      contextText
    );
    return fallback
      ? {
          label: "Sign-up",
          value: fallback.main,
          hint: fallback.small ?? "You\u2019ll need a spot before you go",
        }
      : null;
  }

  const wording = formatSignUpWording(raw, contextText);
  if (!wording) return null;
  const hint =
    wording.small ??
    (wording.main === "Sign up first"
      ? "You\u2019ll need a spot before you go"
      : null);
  return {
    label: "Sign-up",
    value: wording.main,
    hint,
  };
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function formatShortMonthDay(day: CalendarDay): string {
  return `${SHORT_MONTHS[day.month]} ${day.day}`;
}

function formatShortWeekdayMonthDay(day: CalendarDay): string {
  const wd = new Date(day.year, day.month, day.day).getDay();
  return `${SHORT_WEEKDAYS[wd]}, ${formatShortMonthDay(day)}`;
}

function formatCompactWeekdays(days: readonly string[]): string {
  const indices = DAYS_OF_WEEK.map((d, i) => (days.includes(d) ? i : -1)).filter(
    (i) => i >= 0
  );
  if (indices.length === 0) return "";
  const short = (idx: number) => DAY_SHORT[DAYS_OF_WEEK[idx]];
  const runs: string[] = [];
  let start = indices[0];
  let prev = indices[0];
  for (let i = 1; i <= indices.length; i += 1) {
    const cur = indices[i];
    if (cur === prev + 1) {
      prev = cur;
      continue;
    }
    if (prev - start >= 2) {
      runs.push(`${short(start)}–${short(prev)}`);
    } else if (prev === start + 1) {
      runs.push(`${short(start)}, ${short(prev)}`);
    } else {
      runs.push(short(start));
    }
    if (cur !== undefined) {
      start = cur;
      prev = cur;
    }
  }
  return runs.join(", ");
}

function formatCompactDateRange(start: CalendarDay, end: CalendarDay): string {
  if (start.year === end.year && start.month === end.month) {
    if (start.day === end.day) return formatShortMonthDay(start);
    return `${SHORT_MONTHS[start.month]} ${start.day}–${end.day}`;
  }
  return `${formatShortMonthDay(start)}–${formatShortMonthDay(end)}`;
}

function formatCompactTimeRange(
  start: string | null | undefined,
  end: string | null | undefined
): string | null {
  const s = formatCompactStartTime(start);
  const e = formatCompactStartTime(end);
  if (!s && !e) return null;
  if (!e) return s;
  if (!s) return e;
  const sMer = s.match(/(am|pm)$/i)?.[1]?.toLowerCase() ?? "";
  const eMer = e.match(/(am|pm)$/i)?.[1]?.toLowerCase() ?? "";
  if (sMer && eMer && sMer === eMer) {
    return `${s.replace(/(am|pm)$/i, "")}–${e}`;
  }
  return `${s}–${e}`;
}

function extractMonthlyPhrase(activity: EnrichedActivity, sessions: Session[]): string | null {
  const blob = [
    activity["Activity Name"],
    activity["Description"],
    ...collectNoteChunks(activity, sessions),
    ...sessions.map((s) => s["Price Notes"]),
  ]
    .filter(Boolean)
    .join(" ");
  const match = blob.match(
    /\b(first|second|third|fourth|last|1st|2nd|3rd|4th)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+of\s+(?:the|every|each)\s+month\b/i
  );
  if (!match) return null;
  const ordMap: Record<string, string> = {
    "1st": "First",
    "2nd": "Second",
    "3rd": "Third",
    "4th": "Fourth",
  };
  const rawOrd = match[1].toLowerCase();
  const ord = ordMap[rawOrd] ?? rawOrd.charAt(0).toUpperCase() + rawOrd.slice(1);
  const day =
    match[2].charAt(0).toUpperCase() + match[2].slice(1).toLowerCase();
  return `${ord} ${day} of the month`;
}

function overallTermDateRange(
  sessions: Session[],
  today: CalendarDay
): string | null {
  let minStart: CalendarDay | null = null;
  let maxEnd: CalendarDay | null = null;
  for (const session of sessions) {
    const notes = String(session["Price Notes"] ?? "").trim();
    if (/labor\s*day/i.test(notes)) continue;
    const bounds = sessionScheduleBounds(session, today);
    if (!bounds) continue;
    if (compareCalendarDays(bounds.start, bounds.end) === 0) continue;
    if (!minStart || compareCalendarDays(bounds.start, minStart) < 0) {
      minStart = bounds.start;
    }
    if (!maxEnd || compareCalendarDays(bounds.end, maxEnd) > 0) {
      maxEnd = bounds.end;
    }
  }
  if (minStart && maxEnd) {
    return formatCompactDateRange(minStart, maxEnd);
  }
  const meta = sessionSeasonMeta(sessions);
  if (meta.dateRange) {
    return meta.dateRange
      .replace(
        /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g,
        (m) => m.slice(0, 3)
      )
      .replace(/\s*[–—-]\s*/g, "–");
  }
  return null;
}

function buildWhenTile(
  activity: EnrichedActivity,
  sessions: Session[],
  today: CalendarDay
): ActivityFactTile | null {
  const pattern = (activity["Schedule Pattern"] ?? "").trim().toLowerCase();
  const layout = activityDetailLayout(activity);
  const weekdays = DAYS_OF_WEEK.filter((day) =>
    sessions.some((session) =>
      parseDaysOfWeek(session["Days of the Week"]).includes(day)
    )
  );
  const repeatsWeekly = sessions.some((session) =>
    sessionRepeatsWeekly(session, today)
  );

  const timeRanges = [
    ...new Set(
      sessions
        .map((s) => formatCompactTimeRange(s["Start Time"], s["End Time"]))
        .filter((t): t is string => Boolean(t))
    ),
  ];
  const singleTimeRange = timeRanges.length === 1 ? timeRanges[0] : null;

  const concreteDayMap = new Map<string, CalendarDay>();
  for (const session of sessions) {
    const day = sessionCalendarDay(session);
    if (!day || compareCalendarDays(day, today) < 0) continue;
    concreteDayMap.set(calendarKey(day), day);
  }
  const concreteDays = [...concreteDayMap.values()].sort(compareCalendarDays);

  const nextOccurrence = (() => {
    let best: CalendarDay | null = null;
    for (const session of sessions) {
      const day = resolveSessionOccurrenceDay(session, today);
      if (!day) continue;
      if (!best || compareCalendarDays(day, best) < 0) best = day;
    }
    return best;
  })();

  const monthlyPhrase = extractMonthlyPhrase(activity, sessions);
  if (pattern === "recurring monthly" || monthlyPhrase) {
    return {
      label: "When",
      value: monthlyPhrase ?? "Monthly",
      hint: nextOccurrence
        ? `Next one: ${formatShortMonthDay(nextOccurrence)}`
        : singleTimeRange,
    };
  }

  if (
    pattern === "one-time" ||
    (!repeatsWeekly && concreteDays.length === 1)
  ) {
    const day = concreteDays[0] ?? nextOccurrence;
    if (day) {
      return {
        label: "When",
        value: formatShortWeekdayMonthDay(day),
        hint: singleTimeRange ?? timeRanges[0] ?? null,
      };
    }
  }

  if (
    pattern === "multiple dates" ||
    (!repeatsWeekly && concreteDays.length >= 2)
  ) {
    if (concreteDays.length >= 2) {
      const first = concreteDays[0];
      const last = concreteDays[concreteDays.length - 1];
      return {
        label: "When",
        value: `${concreteDays.length} dates, ${formatCompactDateRange(first, last)}`,
        hint: `Next one: ${formatShortWeekdayMonthDay(first)}`,
      };
    }
  }

  const termRange = overallTermDateRange(sessions, today);
  const notesJoined = [
    ...collectNoteChunks(activity, sessions),
    ...sessions.map((s) => s["Price Notes"] ?? ""),
  ].join(" ");

  if (pattern === "ongoing" || (layout === "drop-in" && weekdays.length > 0)) {
    const value =
      weekdays.length === 7
        ? "Open daily"
        : weekdays.length > 0
          ? `Open ${formatCompactWeekdays(weekdays)}`
          : termRange
            ? termRange
            : "Ongoing";
    const hint =
      singleTimeRange ??
      (timeRanges.length > 1 ? "Hours vary by day" : termRange);
    return { label: "When", value, hint };
  }

  if (weekdays.length > 0) {
    let value: string;
    if (weekdays.length === 7) {
      value = "Daily";
    } else if (weekdays.length === 1) {
      value = `${weekdays[0]}s`;
    } else if (weekdays.length === 2) {
      const bothDays =
        /afterschool/i.test(activity["Activity Type"] ?? "") ||
        /\bboth\s+(?:class\s+)?days\b/i.test(
          `${activity["Description"] ?? ""} ${notesJoined}`
        );
      value = bothDays
        ? `${weekdays[0]}s & ${weekdays[1]}s`
        : `${weekdays[0]}s or ${weekdays[1]}s`;
    } else {
      value = formatCompactWeekdays(weekdays);
    }

    const isClassType = /class|afterschool|lesson|preschool/i.test(
      activity["Activity Type"] ?? ""
    );
    let hint: string | null;
    if (termRange) {
      hint = `${isClassType ? "Weekly class" : "Weekly"}, ${termRange}`;
    } else if (singleTimeRange) {
      hint = `Weekly, ${singleTimeRange}`;
    } else if (/\bschool\s*year\b/i.test(notesJoined)) {
      hint = "Weekly, school year";
    } else {
      hint = isClassType ? "Weekly class" : "Weekly";
    }

    return { label: "When", value, hint };
  }

  const openedNote = sessions
    .map((s) => nonempty(s["Price Notes"]))
    .find((n) => n && /^opened\b/i.test(n));
  if (openedNote) {
    return {
      label: "When",
      value: "Open now",
      hint: singleTimeRange ?? "Ongoing exhibit",
    };
  }

  if (termRange) {
    return {
      label: "When",
      value: termRange,
      hint: singleTimeRange ?? nonempty(activity["Activity Type"]),
    };
  }

  const monthOnlyNote = sessions
    .map((s) => nonempty(s["Price Notes"]))
    .find(
      (n) =>
        n &&
        /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*[–—-]/i.test(
          n
        )
    );
  if (monthOnlyNote) {
    return {
      label: "When",
      value: monthOnlyNote.replace(/\s*[–—-]\s*/g, "–"),
      hint: singleTimeRange,
    };
  }

  return null;
}

function buildFacts(
  activity: EnrichedActivity,
  sessions: Session[],
  today: CalendarDay
): ActivityFactTile[] {
  const tiles: ActivityFactTile[] = [ageTile(activity)];
  const price = priceTile(activity, sessions);
  if (price) tiles.push(price);
  const signup = signupTile(activity);
  if (signup) tiles.push(signup);
  const when = buildWhenTile(activity, sessions, today);
  if (when) tiles.push(when);
  return tiles;
}

function addTimeSlot(
  slots: { timeLabel: string; ageLabel: string | null; startMinutes: number }[],
  slot: { timeLabel: string; ageLabel: string | null; startMinutes: number }
) {
  if (
    slots.some(
      (item) =>
        item.timeLabel === slot.timeLabel && item.ageLabel === slot.ageLabel
    )
  ) {
    return;
  }
  slots.push(slot);
}

function buildWhenToGo(
  activity: EnrichedActivity,
  sessions: Session[],
  signUpUrl: string | null
): { rows: WhenToGoRow[]; note: string | null } {
  type TimeSlot = {
    timeLabel: string;
    ageLabel: string | null;
    startMinutes: number;
  };

  const byDay = new Map<string, TimeSlot[]>();
  const byDayUrl = new Map<string, string | null>();
  const dateRows: WhenToGoRow[] = [];
  const undated: TimeSlot[] = [];
  let undatedUrl: string | null = null;

  for (const session of sessions) {
    const days = parseDaysOfWeek(session["Days of the Week"]);
    const sessionUrl = safeExternalUrl(session["Registration URL"]);
    const slot: TimeSlot = {
      timeLabel: sessionTimeLabel(session) ?? "Time TBA",
      ageLabel: sessionAgeLabel(activity, session),
      startMinutes:
        sessionStartTimeMinutes(session["Start Time"]) ?? 24 * 60,
    };
    const calendarDay = sessionCalendarDay(session);

    if (days.length > 0) {
      for (const day of days) {
        const list = byDay.get(day) ?? [];
        addTimeSlot(list, slot);
        byDay.set(day, list);
        if (sessionUrl && !byDayUrl.get(day)) {
          byDayUrl.set(day, sessionUrl);
        }
      }
      continue;
    }

    if (calendarDay) {
      dateRows.push({
        id: `when-date-${session["Session ID"]}`,
        daysLabel: formatLongDate(calendarDay),
        times: [{ timeLabel: slot.timeLabel, ageLabel: slot.ageLabel }],
        closed: false,
        signUpUrl: sessionUrl ?? signUpUrl,
      });
      continue;
    }

    addTimeSlot(undated, slot);
    if (sessionUrl && !undatedUrl) undatedUrl = sessionUrl;
  }

  const rows: WhenToGoRow[] = [];
  for (const day of DAYS_OF_WEEK) {
    const times = byDay.get(day);
    if (!times || times.length === 0) continue;
    rows.push({
      id: `when-${day}`,
      daysLabel: day,
      times: [...times]
        .sort((a, b) => a.startMinutes - b.startMinutes)
        .map((item) => ({
          timeLabel: item.timeLabel,
          ageLabel: item.ageLabel,
        })),
      closed: false,
      signUpUrl: byDayUrl.get(day) ?? signUpUrl,
    });
  }

  rows.push(...dateRows);

  if (undated.length > 0) {
    rows.push({
      id: "when-available",
      daysLabel: "When available",
      times: [...undated]
        .sort((a, b) => a.startMinutes - b.startMinutes)
        .map((item) => ({
          timeLabel: item.timeLabel,
          ageLabel: item.ageLabel,
        })),
      closed: false,
      signUpUrl: undatedUrl ?? signUpUrl,
    });
  }

  const scheduledDays = new Set(byDay.keys());
  for (const day of closedDaysFromNotes(activity)) {
    if (scheduledDays.has(day)) continue;
    rows.push({
      id: `closed-${day}`,
      daysLabel: day,
      times: [{ timeLabel: "Closed", ageLabel: null }],
      closed: true,
      signUpUrl: null,
    });
  }

  const rowSortKey = (row: WhenToGoRow): number => {
    const dayIndex = (DAYS_OF_WEEK as readonly string[]).indexOf(row.daysLabel);
    return dayIndex >= 0 ? dayIndex : 50;
  };
  rows.sort((a, b) => rowSortKey(a) - rowSortKey(b));

  const seasonNotes = [
    ...new Set(
      sessions
        .map((session) => nonempty(session["Price Notes"]))
        .filter((note): note is string => Boolean(note))
        .filter((note) => /[–—-]/.test(note) && !note.includes(","))
    ),
  ];
  const notes: string[] = [];
  if (seasonNotes.length === 1) {
    notes.push(
      `These hours: ${seasonNotes[0]}. Hours change with the season.`
    );
  } else if (seasonNotes.length > 1) {
    notes.push(`Hours: ${seasonNotes.join("; ")}.`);
  }
  if (
    notesMentionSchoolHolidays(activity) &&
    (byDay.has("Saturday") || byDay.has("Sunday"))
  ) {
    notes.push("Also applies on school holidays.");
  }

  return { rows, note: notes.length > 0 ? notes.join(" ") : null };
}

function availabilityLabel(session: Session): string | null {
  const raw = nonempty(session["Availability"]);
  if (!raw) return null;
  const key = raw.toLowerCase();
  if (key === "available" || key === "open") return null;
  if (/wait/.test(key)) return "Join waitlist";
  if (/full|sold/.test(key)) return "Class full";
  return raw;
}

function isOngoingClass(
  activity: EnrichedActivity,
  sessions: Session[]
): boolean {
  if (activityDetailLayout(activity) !== "class") return false;
  const type = nonempty(activity["Activity Type"]);
  if (type && (CAMP_TYPES.has(type) || ONE_OFF_CLASS_TYPES.has(type))) {
    return false;
  }
  const pattern = nonempty(activity["Schedule Pattern"]) ?? "";
  const registration = normalizeRegistrationLabel(
    activity["Registration Requirement"]
  );
  const recurring =
    /recurring weekly|seasonal/i.test(pattern) ||
    registration === "Ongoing Enrollment" ||
    /weekly class|afterschool|private lesson|preschool|team/i.test(type ?? "");
  if (!recurring) return false;
  return sessions.some((session) => sessionRepeatsWeekly(session));
}

function classDurationLabel(session: Session): string | null {
  const notes = nonempty(session["Price Notes"]);
  if (!notes || /^weekly$/i.test(notes)) return null;
  return notes.replace(/\s*[–—-]\s*/g, " – ");
}

function buildOngoingClassSchedule(
  activity: EnrichedActivity,
  sessions: Session[],
  signUpUrl: string | null
): ClassScheduleRow[] {
  const groups = new Map<
    string,
    {
      days: Set<string>;
      timeLabel: string | null;
      durationLabel: string | null;
      ageLabel: string | null;
      startMinutes: number;
      fallbackLabel: string | null;
      id: string;
      signUpUrl: string | null;
      hasOpenSession: boolean;
      statusLabel: string | null;
    }
  >();

  for (const session of sessions) {
    const days = parseDaysOfWeek(session["Days of the Week"]);
    const timeLabel = sessionTimeLabel(session);
    const durationLabel = classDurationLabel(session);
    const ageLabel = sessionAgeLabel(activity, session);
    const sessionUrl = safeExternalUrl(session["Registration URL"]);
    const resolvedUrl = sessionUrl ?? signUpUrl;
    const sessionStatus = availabilityLabel(session);
    const key = `${timeLabel ?? ""}|${durationLabel}|${ageLabel ?? ""}|${resolvedUrl ?? ""}`;
    const existing = groups.get(key) ?? {
      days: new Set<string>(),
      timeLabel,
      durationLabel,
      ageLabel,
      startMinutes:
        sessionStartTimeMinutes(session["Start Time"]) ?? 24 * 60,
      fallbackLabel: nonempty(session["Session Name"]),
      id: session["Session ID"],
      signUpUrl: resolvedUrl,
      hasOpenSession: false,
      statusLabel: null,
    };
    for (const day of days) existing.days.add(day);
    if (sessionUrl && !existing.signUpUrl) {
      existing.signUpUrl = sessionUrl;
    }
    if (!sessionStatus) {
      existing.hasOpenSession = true;
    } else if (!existing.statusLabel) {
      existing.statusLabel = sessionStatus;
    }
    groups.set(key, existing);
  }

  return [...groups.values()]
    .sort((a, b) => {
      const aDay = DAYS_OF_WEEK.find((day) => a.days.has(day));
      const bDay = DAYS_OF_WEEK.find((day) => b.days.has(day));
      const dayDiff =
        (aDay ? DAYS_OF_WEEK.indexOf(aDay) : 99) -
        (bDay ? DAYS_OF_WEEK.indexOf(bDay) : 99);
      if (dayDiff !== 0) return dayDiff;
      return a.startMinutes - b.startMinutes;
    })
    .map((group) => {
      const days = DAYS_OF_WEEK.filter((day) => group.days.has(day));
      return {
        id: `${group.id}-${days.join("-") || "session"}`,
        dayLabel:
          days.length > 0
            ? formatDayRange(days) ?? days.join(", ")
            : group.fallbackLabel ?? "Upcoming",
        timeLabel: group.timeLabel,
        durationLabel: group.durationLabel,
        ageLabel: group.ageLabel,
        signUpUrl: group.signUpUrl,
        statusLabel: group.hasOpenSession ? null : group.statusLabel,
      };
    });
}

function optionPriceLabel(
  sessions: Session[],
  activity: EnrichedActivity
): string | null {
  const label = formatPriceWithFrequency(sessions, dropInPriceOptions(activity));
  if (!label || label === "Pricing varies") {
    const amount = sessions
      .map((session) => session["Price Amount"])
      .find((value) => typeof value === "number" && Number.isFinite(value));
    return typeof amount === "number" ? `$${amount}` : null;
  }
  return label.replace(/^from\s+/i, "");
}

function buildCampOptions(
  activity: EnrichedActivity,
  sessions: Session[],
  signUpUrl: string | null
): CampOptionRow[] {
  const grouped = new Map<string, Session[]>();
  for (const session of sessions) {
    const label = nonempty(session["Option Label"]);
    if (!label) continue;
    const list = grouped.get(label) ?? [];
    list.push(session);
    grouped.set(label, list);
  }
  if (grouped.size === 0) return [];

  return [...grouped.entries()]
    .sort(([a], [b]) =>
      a.localeCompare(b, "en", { numeric: true, sensitivity: "base" })
    )
    .map(([label, optionSessions]) => {
      const dates = [
        ...new Set(
          optionSessions
            .map((session) => nonempty(session["Price Notes"]))
            .filter((value): value is string => Boolean(value))
        ),
      ];
      const timeLabel =
        optionSessions.map(sessionTimeLabel).find(Boolean) ?? null;
      return {
        id: `${activity["Activity ID"]}-${label}`,
        label,
        dateLabel: dates.join(" · ") || null,
        timeLabel,
        priceLabel: optionPriceLabel(optionSessions, activity),
        signUpUrl:
          optionSessions
            .map((session) => safeExternalUrl(session["Registration URL"]))
            .find(Boolean) ?? signUpUrl,
      };
    });
}

function buildClassDates(
  activity: EnrichedActivity,
  sessions: Session[],
  today: CalendarDay,
  signUpUrl: string | null
): ClassDateRow[] {
  const rows: ClassDateRow[] = [];
  const seen = new Set<string>();
  const horizon = 56;

  const datedSessions = sessions.filter(
    (session) => resolveSessionOccurrenceDay(session, today) != null
  );

  if (datedSessions.length === 0) {
    for (const session of sessions) {
      const timeLabel = sessionTimeLabel(session);
      const days = parseDaysOfWeek(session["Days of the Week"]);
      const dateLabel =
        days.length > 0
          ? formatDayRange(days) ?? days.join(", ")
          : nonempty(session["Session Name"]) ?? "Upcoming";
      const id = session["Session ID"];
      if (seen.has(id)) continue;
      seen.add(id);
      rows.push({
        id,
        dateLabel,
        timeLabel,
        ageLabel: sessionAgeLabel(activity, session),
        monthLabel: "",
        signUpUrl:
          safeExternalUrl(session["Registration URL"]) ?? signUpUrl,
        statusLabel: availabilityLabel(session),
      });
    }
    return rows;
  }

  for (let offset = 0; offset < horizon; offset += 1) {
    const day = addCalendarDays(today, offset);
    const daySessions = datedSessions
      .filter((session) => sessionOccursOnCalendarDay(session, day))
      .sort((a, b) => {
        const timeCmp =
          (sessionStartTimeMinutes(a["Start Time"]) ?? 0) -
          (sessionStartTimeMinutes(b["Start Time"]) ?? 0);
        if (timeCmp !== 0) return timeCmp;
        const ageA =
          a["Minimum Age Override"] ?? activity["Age Minimum"] ?? null;
        const ageB =
          b["Minimum Age Override"] ?? activity["Age Minimum"] ?? null;
        if (ageA === null && ageB === null) return 0;
        if (ageA === null) return 1;
        if (ageB === null) return -1;
        return ageA - ageB;
      });
    for (const session of daySessions) {
      const timeLabel = sessionTimeLabel(session);
      const ageLabel = sessionAgeLabel(activity, session);
      const key = `${calendarKey(day)}|${timeLabel ?? ""}|${ageLabel ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({
        id: `${session["Session ID"]}-${calendarKey(day)}`,
        dateLabel: formatLongDate(day),
        timeLabel,
        ageLabel,
        monthLabel: monthName(day),
        signUpUrl:
          safeExternalUrl(session["Registration URL"]) ?? signUpUrl,
        statusLabel: availabilityLabel(session),
      });
    }
  }

  return rows;
}

function inviteLine(
  activity: EnrichedActivity,
  sessions: Session[],
  layout: ActivityDetailLayout
): string | null {
  const blob = collectNoteChunks(activity, sessions).join(" ");
  const minutes = blob.match(/(\d+)[-\s]?minute/i);
  if (minutes) {
    return /\bfree\b/i.test(blob)
      ? `Free ${minutes[1]}-minute pass`
      : `${minutes[1]}-minute visit`;
  }
  if (layout === "drop-in") {
    const registration = normalizeRegistrationLabel(
      activity["Registration Requirement"]
    );
    if (!registration || registration === "No Registration Required") {
      return null;
    }
  }
  const age =
    activity["Age Minimum"] === 0 && activity["Age Maximum"] == null
      ? "All ages"
      : formatAgeRange(activity["Age Minimum"], activity["Age Maximum"]);
  const signup = signupTile(activity)?.value;
  const parts = [age, signup].filter(
    (part): part is string => Boolean(part) && part !== "Just show up"
  );
  return parts.length > 0 ? parts.join(" · ") : null;
}

function weekDaysFor(
  activity: EnrichedActivity,
  sessions: Session[]
): WeekDayStatus[] {
  const open = new Set(
    sessions.flatMap((session) => parseDaysOfWeek(session["Days of the Week"]))
  );
  const closed = new Set(closedDaysFromNotes(activity));
  if (open.size === 0 && closed.size === 0) return [];
  return DAYS_OF_WEEK.map((day) => ({
    day,
    short: DAY_SHORT[day],
    status:
      closed.has(day) && !open.has(day)
        ? "closed"
        : open.has(day)
          ? "open"
          : "none",
  }));
}

function visitSticker(
  activity: EnrichedActivity,
  sessions: Session[]
): string | null {
  const blob = collectNoteChunks(activity, sessions).join(" ");
  const parts: string[] = [];
  const floor = blob.match(/\bfloor\s+(\d+)\b/i);
  if (floor) parts.push(`Floor ${floor[1]}`);
  if (/\bfree\b/i.test(blob) && /\bpass\b/i.test(blob)) {
    parts.push("free pass at the door");
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

function formatLastChecked(activity: EnrichedActivity): string | null {
  const raw =
    nonempty(activity["Last Verified"]) ??
    (activity.sessions ?? [])
      .map((session) => nonempty(session["Last Verified"]))
      .find(Boolean) ??
    null;
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return `Last checked ${raw}`;
  return `Last checked ${parsed.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })}`;
}

export function mapsDirectionsUrl(activity: EnrichedActivity): string | null {
  const street = nonempty(activity.location?.["Street Address"]);
  const name =
    nonempty(activity.location?.["Location Name"]) ??
    nonempty(activity.organization?.["Organization Name"]);
  const query = [street, name, "New York, NY"].filter(Boolean).join(", ");
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mapsEmbedUrl(
  activity: EnrichedActivity,
  fallback?: {
    address?: string | null;
    neighborhood?: string | null;
    borough?: string | null;
    zipCode?: string | null;
    crossStreets?: string | null;
  }
): string | null {
  const activityStreet = nonempty(activity.location?.["Street Address"]);
  if (activityStreet) {
    if (/\b(new york|ny)\b/i.test(activityStreet)) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(activityStreet)}&z=15&output=embed`;
    }
    const parts = [
      activityStreet,
      nonempty(activity.location?.["Neighborhood"]),
      nonempty(activity.location?.["Borough"]) ?? "Manhattan",
      "NY",
      nonempty(activity.location?.["Zip Code"]),
    ].filter(Boolean);
    return `https://maps.google.com/maps?q=${encodeURIComponent(parts.join(", "))}&z=15&output=embed`;
  }

  const fallbackStreet = nonempty(fallback?.address);
  if (fallbackStreet) {
    if (/\b(new york|ny)\b/i.test(fallbackStreet)) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackStreet)}&z=15&output=embed`;
    }
    const parts = [
      fallbackStreet,
      nonempty(fallback?.neighborhood),
      nonempty(fallback?.borough) ?? "Manhattan",
      "NY",
      nonempty(fallback?.zipCode),
    ].filter(Boolean);
    return `https://maps.google.com/maps?q=${encodeURIComponent(parts.join(", "))}&z=15&output=embed`;
  }

  const neighborhood =
    nonempty(activity.location?.["Neighborhood"]) ??
    nonempty(fallback?.neighborhood);
  const borough =
    nonempty(activity.location?.["Borough"]) ??
    nonempty(fallback?.borough) ??
    "Manhattan";
  const name =
    nonempty(activity.location?.["Location Name"]) ??
    nonempty(activity.organization?.["Organization Name"]);
  const cross =
    nonempty(activity.location?.["Cross Streets"]) ??
    nonempty(fallback?.crossStreets);
  const fallbackParts = [name, cross, neighborhood || "Upper West Side", borough, "NY"].filter(Boolean);
  if (fallbackParts.length <= 2) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackParts.join(", "))}&z=15&output=embed`;
}

export function buildActivityDetailModel(
  activity: EnrichedActivity,
  urls: {
    registrationUrl: string | null;
    sourceUrl: string | null;
    organizationWebsite: string | null;
  }
): ActivityDetailModel {
  const today = todayCalendarDay();
  const layout = activityDetailLayout(activity);
  const sessions = upcomingSessions(activity, today);
  const visitUrl =
    urls.registrationUrl ?? urls.sourceUrl ?? urls.organizationWebsite;
  // Sign-up buttons use the activity registration URL only.
  const signUpUrl = layout === "drop-in" ? null : urls.registrationUrl;
  const facts = buildFacts(activity, sessions, today);
  const price = priceTile(activity, sessions);
  const when =
    layout === "drop-in" ? buildWhenToGo(activity, sessions, signUpUrl) : null;
  const ongoingClass = isOngoingClass(activity, sessions);
  const classSchedule = ongoingClass
    ? buildOngoingClassSchedule(activity, sessions, signUpUrl)
    : [];
  const campOptions = buildCampOptions(
    activity,
    sessions,
    layout === "drop-in" ? null : signUpUrl
  );
  const classDates =
    layout === "class" && campOptions.length === 0
      ? buildClassDates(activity, sessions, today, signUpUrl)
      : [];
  const nextDates =
    layout === "class"
      ? buildClassDates(activity, sessions, today, signUpUrl)
      : [];
  const next = nextDates[0];

  const whenRows = when?.rows ?? [];
  const invite = inviteLine(activity, sessions, layout);
  const sticker = visitSticker(activity, sessions);
  return {
    layout,
    ongoingClass,
    facts,
    inviteLine: invite,
    weekDays: layout === "drop-in" ? weekDaysFor(activity, sessions) : [],
    whenToGo: whenRows,
    scheduleNote: when?.note ?? null,
    classDates,
    campOptions,
    classSchedule,
    visitSticker: sticker,
    priceHeadline: price?.value ?? null,
    nextClassLabel: next
      ? [next.dateLabel.replace(/^[^,]+,\s*/, ""), next.timeLabel]
          .filter(Boolean)
          .join(" · ")
      : null,
    visitUrl,
    signUpUrl,
    lastChecked: formatLastChecked(activity),
  };
}

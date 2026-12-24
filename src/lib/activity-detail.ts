import { formatAgeRange, formatTime } from "@/lib/data";
import { normalizeRegistrationLabel } from "@/lib/registration";
import {
  formatFrequencyLabel,
  isIncludedWithAdmissionLabel,
  isIncludedWithMembershipLabel,
  isPlaceholderTime,
  resolveSessionOccurrenceDay,
  sessionCalendarDay,
  sessionOccursOnCalendarDay,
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

export type GoodToKnowCard = {
  title: string;
  body: string;
};

export type HoursSummary = {
  timeLabel: string;
  detail: string | null;
};

export type WhenToGoRow = {
  id: string;
  daysLabel: string;
  times: { timeLabel: string; ageLabel: string | null }[];
  closed: boolean;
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

export type ActivityDetailModel = {
  layout: ActivityDetailLayout;
  facts: ActivityFactTile[];
  inviteLine: string | null;
  weekDays: WeekDayStatus[];
  hoursSummary: HoursSummary | null;
  whenToGo: WhenToGoRow[];
  scheduleNote: string | null;
  classDates: ClassDateRow[];
  goodToKnow: GoodToKnowCard[];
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

function formatShortDays(days: string[]): string {
  const ordered = DAYS_OF_WEEK.filter((day) => days.includes(day));
  if (ordered.length === 0) return "";
  const contiguous = ordered.every((day, index) => {
    if (index === 0) return true;
    return (
      DAYS_OF_WEEK.indexOf(day) === DAYS_OF_WEEK.indexOf(ordered[index - 1]) + 1
    );
  });
  if (contiguous && ordered.length > 2) {
    return `${DAY_SHORT[ordered[0]]}–${DAY_SHORT[ordered[ordered.length - 1]]}`;
  }
  return ordered.map((day) => DAY_SHORT[day] ?? day).join(", ");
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
  const label = normalizeRegistrationLabel(
    activity["Registration Requirement"]
  );
  if (
    label === "No Registration Required" ||
    label === "Drop-in Optional" ||
    label === "Advance Registration Recommended"
  ) {
    return "drop-in";
  }
  if (
    label === "Advance Registration Required" ||
    label === "Ongoing Enrollment"
  ) {
    return "class";
  }
  const type = nonempty(activity["Activity Type"]);
  if (type && DROP_IN_TYPES.has(type)) return "drop-in";
  return "class";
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
    for (const part of text.split(/\s*·\s*/)) {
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
      label: "With admission",
      value: "With admission",
      hint: "Included with museum or venue admission",
    };
  }
  if (
    sessions.some((session) =>
      isIncludedWithMembershipLabel(session.Frequency)
    )
  ) {
    return {
      label: "With membership",
      value: "With membership",
      hint: "Included with membership",
    };
  }
  if (sessions.some((session) => formatFrequencyLabel(session.Frequency) === "free")) {
    return { label: "Price", value: "Free", hint: null };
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
    return { label: "Price", value: "Free", hint: null };
  }

  const frequency =
    sessions
      .map((session) => formatFrequencyLabel(session.Frequency))
      .find((label) => label && label !== "flat rate") ?? null;
  const unit =
    frequency === "class"
      ? "per class"
      : frequency === "session"
        ? "per session"
        : frequency
          ? `per ${frequency}`
          : null;

  let value: string;
  if (min != null && max != null && min !== max) {
    value = `$${formatMoney(min)}–$${formatMoney(max)}`;
  } else if (min != null) {
    value = `$${formatMoney(min)}`;
  } else {
    value = `Up to $${formatMoney(max!)}`;
  }
  if (unit && min === max) value = `${value} ${unit}`;

  return {
    label: "Price",
    value,
    hint: unit && min !== max ? unit : null,
  };
}

function ageTile(activity: EnrichedActivity): ActivityFactTile {
  const min = activity["Age Minimum"];
  const max = activity["Age Maximum"];
  const value =
    min === 0 && max == null ? "All ages" : formatAgeRange(min, max);
  const designedFor = nonempty(activity["Description"])?.match(
    /designed for ages?\s+([0-9]+(?:\s*[–-]\s*[0-9]+)?)/i
  );
  if (designedFor) {
    return {
      label: "Ages",
      value: `Best for ${designedFor[1].replace(/\s+/g, "")}`,
      hint: value === "All ages" ? "All ages welcome" : value,
    };
  }
  return {
    label: "Ages",
    value,
    hint: null,
  };
}

function signupTile(activity: EnrichedActivity): ActivityFactTile | null {
  const label = normalizeRegistrationLabel(
    activity["Registration Requirement"]
  );
  if (!label) {
    if (activityDetailLayout(activity) === "drop-in") {
      return {
        label: "Sign-up",
        value: "Just show up",
        hint: "No registration required",
      };
    }
    return null;
  }
  if (label === "No Registration Required") {
    return {
      label: "Sign-up",
      value: "Just show up",
      hint: "No registration required",
    };
  }
  if (label === "Drop-in Optional") {
    return {
      label: "Sign-up",
      value: "Drop-in OK",
      hint: "Sign-up optional",
    };
  }
  if (label === "Advance Registration Recommended") {
    return {
      label: "Sign-up",
      value: "Sign-up recommended",
      hint: "Walk-ins may be possible",
    };
  }
  if (label === "Advance Registration Required") {
    return {
      label: "Sign-up",
      value: "Sign-up required",
      hint: "Book before you go",
    };
  }
  if (label === "Ongoing Enrollment") {
    return {
      label: "Sign-up",
      value: "Ongoing enrollment",
      hint: null,
    };
  }
  return { label: "Sign-up", value: label, hint: null };
}

function caregiverTile(activity: EnrichedActivity): ActivityFactTile | null {
  const dropOff = nonempty(activity["Drop-Off Allowed"]);
  if (dropOff) {
    const allowed = /^(yes|y|true|allowed|drop-?off)/i.test(dropOff);
    return {
      label: "Drop-off",
      value: allowed ? "Drop-off" : dropOff,
      hint: allowed ? "Grown-ups can leave" : null,
    };
  }
  const adult = nonempty(activity["Adult Required"]);
  if (adult) {
    const required = !/^(no|n|false|not required)$/i.test(adult);
    return required
      ? {
          label: "Grown-up stays",
          value: "Grown-up stays",
          hint: "Kids need an adult with them",
        }
      : {
          label: "Drop-off",
          value: "Drop-off",
          hint: "Grown-ups can leave",
        };
  }
  if (notesMentionAdultRequired(activity)) {
    return {
      label: "Grown-up stays",
      value: "Grown-up stays",
      hint: "Kids need an adult with them",
    };
  }
  const setting = nonempty(activity["Setting"]);
  if (setting) {
    return { label: "Setting", value: setting, hint: null };
  }
  const type = nonempty(activity["Activity Type"]);
  if (type) {
    return { label: "Type", value: type, hint: null };
  }
  return null;
}

function buildFacts(
  activity: EnrichedActivity,
  sessions: Session[]
): ActivityFactTile[] {
  const age = ageTile(activity);
  if (
    !age.hint &&
    /preschool/i.test(activity["Description"] ?? "")
  ) {
    age.hint = "Preschool session";
  }
  const tiles: ActivityFactTile[] = [age];
  const price = priceTile(activity, sessions);
  if (price) tiles.push(price);
  const signup = signupTile(activity);
  if (signup) tiles.push(signup);
  const caregiver = caregiverTile(activity);
  if (caregiver) {
    if (caregiver.label === "Type" && !caregiver.hint) {
      const days = [
        ...new Set(
          sessions.flatMap((session) =>
            parseDaysOfWeek(session["Days of the Week"])
          )
        ),
      ];
      if (days.length > 0) {
        caregiver.hint = formatShortDays(days);
      }
    }
    tiles.push(caregiver);
  }
  return tiles;
}

function buildWhenToGo(
  activity: EnrichedActivity,
  sessions: Session[]
): { rows: WhenToGoRow[]; note: string | null } {
  type TimeSlot = {
    timeLabel: string;
    ageLabel: string | null;
    startMinutes: number;
    days: Set<string>;
    dateLabel: string | null;
  };
  const slots = new Map<string, TimeSlot>();

  for (const session of sessions) {
    const days = parseDaysOfWeek(session["Days of the Week"]);
    const timeLabel = sessionTimeLabel(session) ?? "Time TBA";
    const ageLabel = sessionAgeLabel(activity, session);
    const startMinutes =
      sessionStartTimeMinutes(session["Start Time"]) ?? 24 * 60;
    const calendarDay = sessionCalendarDay(session);
    const dateLabel =
      days.length === 0 && calendarDay ? formatLongDate(calendarDay) : null;
    const slotKey = `${timeLabel}|${ageLabel ?? ""}|${dateLabel ?? ""}`;
    const existing = slots.get(slotKey) ?? {
      timeLabel,
      ageLabel,
      startMinutes,
      days: new Set<string>(),
      dateLabel,
    };
    for (const day of days) existing.days.add(day);
    slots.set(slotKey, existing);
  }

  const clusters = new Map<
    string,
    { daysLabel: string; times: TimeSlot[]; sortKey: number }
  >();
  for (const slot of slots.values()) {
    const days = DAYS_OF_WEEK.filter((day) => slot.days.has(day));
    const weekendish =
      days.length > 0 &&
      days.every((day) => day === "Saturday" || day === "Sunday");
    let daysLabel: string;
    let sortKey = 99;
    if (days.length > 0) {
      daysLabel = formatShortDays(days);
      if (weekendish && notesMentionSchoolHolidays(activity)) {
        daysLabel = `${daysLabel}, and school holidays`;
      }
      sortKey = DAYS_OF_WEEK.indexOf(days[0]);
    } else if (slot.dateLabel) {
      daysLabel = slot.dateLabel;
      sortKey = 50;
    } else {
      daysLabel = "When available";
    }
    const existing = clusters.get(daysLabel) ?? {
      daysLabel,
      times: [],
      sortKey,
    };
    if (
      !existing.times.some(
        (item) =>
          item.timeLabel === slot.timeLabel && item.ageLabel === slot.ageLabel
      )
    ) {
      existing.times.push(slot);
    }
    clusters.set(daysLabel, existing);
  }

  const rows: WhenToGoRow[] = [...clusters.values()].map((cluster, index) => ({
    id: `when-${index}`,
    daysLabel: cluster.daysLabel,
    times: [...cluster.times]
      .sort((a, b) => a.startMinutes - b.startMinutes)
      .map((slot) => ({
        timeLabel: slot.timeLabel,
        ageLabel: slot.ageLabel,
      })),
    closed: false,
  }));

  const scheduledDays = new Set(
    sessions.flatMap((session) => parseDaysOfWeek(session["Days of the Week"]))
  );
  for (const day of closedDaysFromNotes(activity)) {
    if (scheduledDays.has(day)) continue;
    rows.push({
      id: `closed-${day}`,
      daysLabel: day,
      times: [{ timeLabel: "Closed", ageLabel: null }],
      closed: true,
    });
  }

  const rowSortKey = (row: WhenToGoRow): number => {
    const first = DAYS_OF_WEEK.find(
      (day) =>
        row.daysLabel === day ||
        row.daysLabel.startsWith(`${DAY_SHORT[day]}`)
    );
    return first ? DAYS_OF_WEEK.indexOf(first) : 50;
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
  const note =
    seasonNotes.length === 1
      ? `These hours: ${seasonNotes[0]}. Hours change with the season.`
      : seasonNotes.length > 1
        ? `Hours: ${seasonNotes.join("; ")}.`
        : null;

  return { rows, note };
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
          nonempty(session["Registration URL"]) ?? signUpUrl,
        statusLabel: availabilityLabel(session),
      });
    }
    return rows;
  }

  for (let offset = 0; offset < horizon; offset += 1) {
    const day = addCalendarDays(today, offset);
    const daySessions = datedSessions
      .filter((session) => sessionOccursOnCalendarDay(session, day))
      .sort(
        (a, b) =>
          (sessionStartTimeMinutes(a["Start Time"]) ?? 0) -
          (sessionStartTimeMinutes(b["Start Time"]) ?? 0)
      );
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
          nonempty(session["Registration URL"]) ?? signUpUrl,
        statusLabel: availabilityLabel(session),
      });
    }
  }

  return rows;
}

function splitGoodToKnow(
  activity: EnrichedActivity,
  sessions: Session[]
): GoodToKnowCard[] {
  const cards: GoodToKnowCard[] = [];
  const seen = new Set<string>();
  for (const chunk of collectNoteChunks(activity, sessions)) {
    const sentences = chunk
      .split(/(?<=\.)\s+/)
      .map((part) => part.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    const pieces = sentences.length > 1 ? sentences : [chunk.replace(/\s+/g, " ").trim()];
    for (const piece of pieces) {
      if (!piece) continue;
      const key = piece.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const clean = piece.replace(/\.$/, "");
      if (clean.length <= 48) {
        cards.push({ title: clean, body: "" });
        continue;
      }
      const title = /^pick up\b/i.test(clean)
        ? "Pick up a pass"
        : /^also applies\b/i.test(clean)
          ? "School holidays"
          : /^floor\b/i.test(clean)
            ? clean
            : clean.split(/\s+/).slice(0, 5).join(" ");
      cards.push({ title, body: piece });
    }
  }
  return cards.slice(0, 8);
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
      return "Just show up";
    }
  }
  const age =
    activity["Age Minimum"] === 0 && activity["Age Maximum"] == null
      ? "All ages"
      : formatAgeRange(activity["Age Minimum"], activity["Age Maximum"]);
  const signup = signupTile(activity)?.value;
  const parts = [age, signup].filter(Boolean);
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

function hoursSummaryFor(
  rows: WhenToGoRow[],
  scheduleNote: string | null
): HoursSummary | null {
  const openRows = rows.filter((row) => !row.closed);
  if (openRows.length === 0) return null;
  const times = new Set(
    openRows.flatMap((row) =>
      row.times.map((slot) => `${slot.timeLabel}|${slot.ageLabel ?? ""}`)
    )
  );
  if (times.size !== 1) return null;
  const slot = openRows[0].times[0];
  if (!slot || slot.timeLabel === "Time TBA") return null;
  return {
    timeLabel: slot.timeLabel,
    detail: scheduleNote,
  };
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
  const signUpUrl = urls.registrationUrl ?? urls.sourceUrl;
  const facts = buildFacts(activity, sessions);
  const price = priceTile(activity, sessions);
  const when = layout === "drop-in" ? buildWhenToGo(activity, sessions) : null;
  const classDates =
    layout === "class"
      ? buildClassDates(activity, sessions, today, signUpUrl)
      : [];
  const next = classDates[0];

  const whenRows = when?.rows ?? [];
  return {
    layout,
    facts,
    inviteLine: inviteLine(activity, sessions, layout),
    weekDays: layout === "drop-in" ? weekDaysFor(activity, sessions) : [],
    hoursSummary:
      layout === "drop-in"
        ? hoursSummaryFor(whenRows, when?.note ?? null)
        : null,
    whenToGo: whenRows,
    scheduleNote: when?.note ?? null,
    classDates,
    goodToKnow: splitGoodToKnow(activity, sessions),
    visitSticker: visitSticker(activity, sessions),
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

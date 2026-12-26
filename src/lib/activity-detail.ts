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
  sessionRepeatsWeekly,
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

export type GoodToKnowCard = {
  title: string;
  body: string;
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

export type ClassScheduleRow = {
  id: string;
  dayLabel: string;
  timeLabel: string | null;
  durationLabel: string | null;
  ageLabel: string | null;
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
  classSchedule: ClassScheduleRow[];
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
      label: "With admission",
      value: "Free with admission",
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
        caregiver.hint = DAYS_OF_WEEK.filter((day) => days.includes(day)).join(
          ", "
        );
      }
    }
    tiles.push(caregiver);
  }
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
  sessions: Session[]
): { rows: WhenToGoRow[]; note: string | null } {
  type TimeSlot = {
    timeLabel: string;
    ageLabel: string | null;
    startMinutes: number;
  };

  const byDay = new Map<string, TimeSlot[]>();
  const dateRows: WhenToGoRow[] = [];
  const undated: TimeSlot[] = [];

  for (const session of sessions) {
    const days = parseDaysOfWeek(session["Days of the Week"]);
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
      }
      continue;
    }

    if (calendarDay) {
      dateRows.push({
        id: `when-date-${session["Session ID"]}`,
        daysLabel: formatLongDate(calendarDay),
        times: [{ timeLabel: slot.timeLabel, ageLabel: slot.ageLabel }],
        closed: false,
      });
      continue;
    }

    addTimeSlot(undated, slot);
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
  sessions: Session[]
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
    }
  >();

  for (const session of sessions) {
    const days = parseDaysOfWeek(session["Days of the Week"]);
    const timeLabel = sessionTimeLabel(session);
    const durationLabel = classDurationLabel(session);
    const ageLabel = sessionAgeLabel(activity, session);
    const key = `${timeLabel ?? ""}|${durationLabel}|${ageLabel ?? ""}`;
    const existing = groups.get(key) ?? {
      days: new Set<string>(),
      timeLabel,
      durationLabel,
      ageLabel,
      startMinutes:
        sessionStartTimeMinutes(session["Start Time"]) ?? 24 * 60,
      fallbackLabel: nonempty(session["Session Name"]),
      id: session["Session ID"],
    };
    for (const day of days) existing.days.add(day);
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

function normalizeFactText(value: string): string {
  return value
    .toLowerCase()
    .replace(/\bpick[\s-]?ups?\b/g, "pickup")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const FACT_STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "from",
  "with",
  "that",
  "this",
  "are",
  "was",
  "available",
  "only",
]);

function factTokens(value: string): string[] {
  return normalizeFactText(value)
    .split(" ")
    .filter((token) => token.length > 2 && !FACT_STOP_WORDS.has(token));
}

function isInternalNote(text: string): boolean {
  return (
    text.trim().startsWith("|") ||
    /master database/i.test(text) ||
    /not verified against/i.test(text)
  );
}

function goodToKnowAlreadyShown(
  card: GoodToKnowCard,
  shownText: string,
  closedDays: Set<string>
): boolean {
  const text = normalizeFactText(
    [card.title, card.body].filter(Boolean).join(" ")
  );
  if (!text) return true;
  if (shownText.includes(text)) return true;
  const tokens = factTokens(text);
  if (
    tokens.length >= 3 &&
    tokens.every((token) => shownText.includes(token))
  ) {
    return true;
  }

  const closed = text.match(
    /^closed (?:on )?(mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?)$/
  );
  if (closed) {
    const day =
      closed[1].replace(/s$/, "").replace(/^./, (letter) => letter.toUpperCase());
    if (closedDays.has(day)) return true;
  }

  const floor = text.match(/^floor (\d+)$/);
  if (floor && shownText.includes(`floor ${floor[1]}`)) return true;

  if (
    /^(adult|caregiver) required$/.test(text) &&
    /\b(adult|grown up|caregiver)\b/.test(shownText)
  ) {
    return true;
  }

  return false;
}

function splitGoodToKnow(
  activity: EnrichedActivity,
  sessions: Session[],
  shownText: string,
  closedDays: Set<string>
): GoodToKnowCard[] {
  const cards: GoodToKnowCard[] = [];
  const seen = new Set<string>();
  for (const chunk of collectNoteChunks(activity, sessions)) {
    if (isInternalNote(chunk)) continue;
    const sentences = chunk
      .split(/(?<=\.)\s+/)
      .map((part) => part.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    const pieces = sentences.length > 1 ? sentences : [chunk.replace(/\s+/g, " ").trim()];
    for (const piece of pieces) {
      if (!piece || isInternalNote(piece)) continue;
      const key = piece.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const clean = piece.replace(/\.$/, "");
      let card: GoodToKnowCard;
      if (clean.length <= 48) {
        card = { title: clean, body: "" };
      } else {
        const title = /^pick up\b/i.test(clean) && /\bpass\b/i.test(clean)
          ? "Pick up a pass"
          : /^pick up\b/i.test(clean) || /^school pick/i.test(clean)
            ? "School pickup"
            : /^also applies\b/i.test(clean)
              ? "School holidays"
              : /^floor\b/i.test(clean)
                ? clean
                : null;
        card = title ? { title, body: piece } : { title: clean, body: "" };
      }
      if (goodToKnowAlreadyShown(card, shownText, closedDays)) continue;
      cards.push(card);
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
  const signUpUrl = urls.registrationUrl ?? urls.sourceUrl;
  const facts = buildFacts(activity, sessions);
  const price = priceTile(activity, sessions);
  const when = layout === "drop-in" ? buildWhenToGo(activity, sessions) : null;
  const ongoingClass = isOngoingClass(activity, sessions);
  const classSchedule = ongoingClass
    ? buildOngoingClassSchedule(activity, sessions)
    : [];
  const classDates =
    layout === "class" && !ongoingClass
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
  const closedDays = new Set(
    whenRows.filter((row) => row.closed).map((row) => row.daysLabel)
  );
  const shownText = normalizeFactText(
    [
      activity["Activity Name"],
      activity["Description"],
      invite,
      sticker,
      when?.note,
      activity.location?.["Street Address"],
      activity.location?.["Cross Streets"],
      activity.location?.["Location Name"],
      ...facts.flatMap((fact) => [fact.label, fact.value, fact.hint]),
      ...whenRows.flatMap((row) => [
        row.daysLabel,
        row.closed ? "Closed" : null,
        ...row.times.flatMap((slot) => [slot.timeLabel, slot.ageLabel]),
      ]),
      ...classDates.flatMap((row) => [
        row.dateLabel,
        row.timeLabel,
        row.ageLabel,
      ]),
      ...classSchedule.flatMap((row) => [
        row.dayLabel,
        row.timeLabel,
        row.durationLabel,
        row.ageLabel,
      ]),
    ]
      .filter((part): part is string => Boolean(part))
      .join(" ")
  );
  return {
    layout,
    ongoingClass,
    facts,
    inviteLine: invite,
    weekDays: layout === "drop-in" ? weekDaysFor(activity, sessions) : [],
    whenToGo: whenRows,
    scheduleNote: when?.note ?? null,
    classDates,
    classSchedule,
    goodToKnow: splitGoodToKnow(activity, sessions, shownText, closedDays),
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

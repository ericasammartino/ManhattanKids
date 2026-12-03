import type { WhenPreset } from "@/lib/filter-options";
import { DAYS_OF_WEEK, type DayOfWeek } from "@/lib/taxonomy";

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
}

function dayName(d: Date): DayOfWeek {
  return DAYS_OF_WEEK[d.getDay() === 0 ? 6 : d.getDay() - 1];
}

/**
 * Resolve a When preset into matching weekdays and/or an inclusive date window.
 * Custom dates are handled by the caller via dateFrom/dateTo.
 */
export function resolveWhenPreset(
  preset: WhenPreset | "" | null | undefined,
  now = new Date()
): {
  days: DayOfWeek[];
  /** Inclusive ISO date bounds when the preset implies a calendar window. */
  range: { from: string; to: string } | null;
} {
  if (!preset || preset === "custom") {
    return { days: [], range: null };
  }

  const today = startOfDay(now);
  const toIso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  if (preset === "today") {
    return { days: [dayName(today)], range: { from: toIso(today), to: toIso(today) } };
  }
  if (preset === "tomorrow") {
    const tmr = addDays(today, 1);
    return { days: [dayName(tmr)], range: { from: toIso(tmr), to: toIso(tmr) } };
  }

  // Week starts Monday
  const jsDay = today.getDay(); // 0 Sun … 6 Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const thisMonday = addDays(today, mondayOffset);
  const thisSunday = addDays(thisMonday, 6);
  const thisSat = addDays(thisMonday, 5);
  const nextMonday = addDays(thisMonday, 7);
  const nextSunday = addDays(nextMonday, 6);
  const nextSat = addDays(nextMonday, 5);

  if (preset === "this-week") {
    return {
      days: [...DAYS_OF_WEEK],
      range: { from: toIso(today), to: toIso(thisSunday) },
    };
  }
  if (preset === "this-weekend") {
    const from = today > thisSat ? today : thisSat;
    return {
      days: ["Saturday", "Sunday"],
      range: { from: toIso(from), to: toIso(thisSunday) },
    };
  }
  if (preset === "next-week") {
    return {
      days: [...DAYS_OF_WEEK],
      range: { from: toIso(nextMonday), to: toIso(nextSunday) },
    };
  }
  if (preset === "next-weekend") {
    return {
      days: ["Saturday", "Sunday"],
      range: { from: toIso(nextSat), to: toIso(nextSunday) },
    };
  }

  return { days: [], range: null };
}

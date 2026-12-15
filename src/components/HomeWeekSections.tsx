"use client";

import { useMemo, useState } from "react";
import UpcomingEventsSection from "@/components/UpcomingEventsSection";
import {
  buildUpcomingEventDayChips,
  upcomingEventDateParts,
  type UpcomingEventItem,
} from "@/lib/upcoming-events";

type Props = {
  upcomingEvents: UpcomingEventItem[];
  thingsToDo: UpcomingEventItem[];
};

/**
 * Shared "This Week" day strip that drives both Upcoming events and
 * Things to do previews on the home page.
 */
export default function HomeWeekSections({
  upcomingEvents,
  thingsToDo,
}: Props) {
  const combined = useMemo(
    () => [...upcomingEvents, ...thingsToDo],
    [upcomingEvents, thingsToDo]
  );
  const dayChips = useMemo(
    () => buildUpcomingEventDayChips(combined),
    [combined]
  );
  const [selectedSortKey, setSelectedSortKey] = useState<number | null>(null);
  const activeSortKey = selectedSortKey ?? dayChips[0]?.sortKey ?? null;

  if (upcomingEvents.length === 0 && thingsToDo.length === 0) return null;

  const activeDay = dayChips.find((chip) => chip.sortKey === activeSortKey);
  const activeParts = activeDay
    ? upcomingEventDateParts(activeDay.sortKey)
    : null;
  const activeDayAria = activeParts
    ? `${activeParts.weekday}, ${activeParts.month} ${activeParts.day}`
    : "selected day";

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-5 md:space-y-10 md:px-6">
      <div>
        <p className="inline-flex rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#1D2B4B]">
          This Week
        </p>
        <div
          className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2.5"
          role="tablist"
          aria-label="This week"
        >
          {dayChips.map((chip) => {
            const active = chip.sortKey === activeSortKey;
            return (
              <button
                key={chip.sortKey}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedSortKey(chip.sortKey)}
                className={`flex min-w-0 flex-col items-center rounded-[1.15rem] border px-1.5 py-2.5 text-center transition-colors sm:px-3 sm:py-3.5 ${
                  active
                    ? "border-[#1D2B4B] bg-[#1D2B4B] text-white"
                    : "border-[#E5E7EB] bg-white text-[#1D2B4B] hover:border-[#D6CBB8]"
                }`}
              >
                <span
                  className={`text-[9px] font-bold uppercase tracking-[0.1em] sm:text-[10px] ${
                    active ? "text-[#F3C9A8]" : "text-[#B85B2D]"
                  }`}
                >
                  {chip.weekday}
                </span>
                <span
                  className={`font-heading mt-1 text-[1.25rem] font-extrabold leading-none tracking-tight sm:text-[1.7rem] ${
                    active ? "text-white" : "text-[#1D2B4B]"
                  }`}
                >
                  {chip.day}
                </span>
                <span
                  className={`mt-1.5 text-[9.5px] font-semibold leading-none sm:text-[10.5px] ${
                    active ? "text-white/85" : "text-[#1D2B4B]/75"
                  }`}
                >
                  {chip.eventCount === 1
                    ? "1 listing"
                    : `${chip.eventCount} listings`}
                </span>
              </button>
            );
          })}
        </div>
        <p className="sr-only">Showing listings for {activeDayAria}</p>
      </div>

      {upcomingEvents.length > 0 && (
        <UpcomingEventsSection
          events={upcomingEvents}
          selectedSortKey={activeSortKey}
          hideDayChips
          previewCount={4}
          calendarLinkLabel="See all"
        />
      )}

      {thingsToDo.length > 0 && (
        <UpcomingEventsSection
          events={thingsToDo}
          variant="things-to-do"
          selectedSortKey={activeSortKey}
          hideDayChips
          hideTypeFilters
          previewCount={4}
          calendarLinkHref="/activities?type=Drop-in%20Class,Open%20Play&looking=activities"
          calendarLinkLabel="See all"
        />
      )}
    </div>
  );
}

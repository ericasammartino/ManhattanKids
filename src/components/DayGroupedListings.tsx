"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import {
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileListingSquareCard,
  MobileSquareCardRail,
} from "@/components/MobileListingSquareCard";
import OrgLogoMark from "@/components/OrgLogoMark";
import {
  groupListingCards,
  listingDateHeading,
  type ListingCard,
} from "@/lib/listing-card";
import {
  formatListingStartTime,
  formatListingTimeRange,
  listingHasPassed,
  nyClock,
} from "@/lib/listing-clock";

type Props = {
  events: ListingCard[];
  emptyLabel: string;
  /** Grey listings whose time has already passed. */
  greyPast?: boolean;
};

export default function DayGroupedListings({
  events,
  emptyLabel,
  greyPast = true,
}: Props) {
  const [clock, setClock] = useState(() => nyClock());

  useEffect(() => {
    const tick = () => setClock(nyClock());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const groups = useMemo(() => groupListingCards(events), [events]);

  if (groups.length === 0) {
    return (
      <p className="sketch-card-dashed mt-5 bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-6 md:space-y-7">
      {groups.map((group) => {
        const heading = listingDateHeading(group.sortKey, group.dateLabel);
        return (
          <section key={group.sortKey} aria-labelledby={`day-${group.sortKey}`}>
            <div className="md:hidden">
              <MobileSquareCardRail
                title={heading}
                headingId={`day-mobile-${group.sortKey}`}
                count={group.events.length}
                ariaLabel={`Listings on ${heading}`}
                itemCount={group.events.length}
              >
                {group.events.map((item) => {
                  const passed = listingHasPassed(item, clock);
                  const timeLabel = formatListingStartTime(item);
                  const secondaryMeta =
                    item.ageLabel !== "All ages"
                      ? item.ageLabel
                      : item.priceLabel || null;
                  return (
                    <li
                      key={`${item.activityId}-${item.sessionId}-${item.sortKey}`}
                      className={MOBILE_RAIL_CARD_CLASS}
                    >
                      <MobileListingSquareCard
                        title={item.activityName}
                        href={`/activities/${item.activityId}`}
                        orgName={item.orgLabel}
                        category={item.category}
                        imageSrc={item.imageSrc}
                        imageFit={item.imageFit}
                        imageAlt={item.imageAlt}
                        textFallback={item.orgLabel}
                        timeLabel={timeLabel}
                        secondaryMeta={secondaryMeta}
                        dimmed={greyPast && passed}
                        variant="rail"
                        sizes={MOBILE_RAIL_IMAGE_SIZES}
                      />
                    </li>
                  );
                })}
              </MobileSquareCardRail>
            </div>

            <h2
              id={`day-${group.sortKey}`}
              className="hidden font-heading text-lg font-extrabold tracking-tight text-[#292336] md:block"
            >
              {heading}
            </h2>
            <ul className="sketch-card sketch-divide-y mt-3 hidden overflow-hidden bg-white md:block">
              {group.events.map((item) => {
                const passed = listingHasPassed(item, clock);
                return (
                  <li
                    key={`${item.activityId}-${item.sessionId}-${item.sortKey}`}
                  >
                    <Link
                      href={`/activities/${item.activityId}`}
                      className={`flex items-center gap-3 px-3.5 py-3.5 transition-colors hover:bg-[#FAF7F2] sm:gap-4 sm:px-5 ${
                        greyPast && passed ? "opacity-45" : ""
                      }`}
                    >
                      <p className="w-[5.75rem] shrink-0 text-[12px] font-extrabold tabular-nums text-[#292336] sm:w-[7rem] sm:text-[13px]">
                        {formatListingTimeRange(item)}
                      </p>
                      <div className="sketch-logo-box flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden bg-[#FAF7F2]">
                        <OrgLogoMark
                          src={item.logoUrl}
                          alt={
                            item.orgLabel
                              ? `${item.orgLabel} logo`
                              : "Organization logo"
                          }
                          textFallback={item.orgLabel}
                          isLogo={Boolean(item.logoUrl)}
                          className="max-h-8 max-w-[2.25rem] object-contain"
                          textClassName="text-[8px]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-extrabold text-[#292336]">
                          {item.activityName}
                        </p>
                        {(item.orgLabel || item.crossStreets) && (
                          <p className="truncate text-[12px] font-medium text-[#8A8494]">
                            {[item.orgLabel, item.crossStreets]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold text-[#6B6578]">
                          {item.ageLabel !== "All ages" && (
                            <span className="inline-flex items-center gap-1">
                              <HandDrawnIcon name="person" className="h-3.5 w-3.5 shrink-0" />
                              {item.ageLabel}
                            </span>
                          )}
                          {item.priceLabel && <span>{item.priceLabel}</span>}
                          {greyPast && passed && <span>Ended</span>}
                        </div>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-[#C5BBA8]"
                        aria-hidden
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

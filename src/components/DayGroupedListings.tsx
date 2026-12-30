"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DESKTOP_SQUARE_GRID_CLASS,
  DESKTOP_SQUARE_IMAGE_SIZES,
  MOBILE_RAIL_CARD_CLASS,
  MOBILE_RAIL_IMAGE_SIZES,
  MobileListingSquareCard,
  MobileSquareCardRail,
} from "@/components/MobileListingSquareCard";
import {
  groupListingCards,
  listingDateHeading,
  type ListingCard,
} from "@/lib/listing-card";
import {
  formatListingStartTime,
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
              >
                {group.events.map((item) => {
                  const passed = listingHasPassed(item, clock);
                  const timeLabel = formatListingStartTime(item);
                  const secondaryMeta =
                    [
                      item.dateLabel,
                      item.ageLabel !== "All ages"
                        ? item.ageLabel
                        : item.priceLabel || null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || null;
                  return (
                    <li
                      key={`${item.activityId}-${item.sessionId}-${item.sortKey}`}
                      className={MOBILE_RAIL_CARD_CLASS}
                    >
                      <MobileListingSquareCard
                        title={item.activityName}
                        href={item.href}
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
            <ul
              className={`mt-3 ${DESKTOP_SQUARE_GRID_CLASS}`}
              aria-label={`Listings on ${heading}`}
            >
              {group.events.map((item) => {
                const passed = listingHasPassed(item, clock);
                const timeLabel = formatListingStartTime(item);
                const secondaryMeta =
                  [
                    item.dateLabel,
                    item.ageLabel !== "All ages"
                      ? item.ageLabel
                      : item.priceLabel || null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || null;
                return (
                  <li
                    key={`${item.activityId}-${item.sessionId}-${item.sortKey}`}
                  >
                    <MobileListingSquareCard
                      title={item.activityName}
                      href={item.href}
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
                      sizes={DESKTOP_SQUARE_IMAGE_SIZES}
                    />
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

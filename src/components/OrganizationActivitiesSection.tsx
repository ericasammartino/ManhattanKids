"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";
import { formatAgeRange, safeExternalUrl } from "@/lib/data";
import type { EnrichedActivity } from "@/types";

interface Props {
  organizationName: string;
  afterschool: EnrichedActivity[];
  programs: EnrichedActivity[];
}

const INITIAL_VISIBLE_COUNT = 6;

function ActivityItemCard({ activity }: { activity: EnrichedActivity }) {
  const ageLabel = formatAgeRange(
    activity["Age Minimum"],
    activity["Age Maximum"]
  );
  const regUrl = safeExternalUrl(activity["Registration URL"]);
  const description = activity.Description?.trim();
  const activityType = activity["Activity Type"]?.trim();

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E8E1D5] bg-[#FDFBF7] p-4 transition-colors hover:border-[#D6CBB8] hover:bg-white">
      <div>
        <div className="flex flex-wrap items-center gap-1.5">
          {activityType && (
            <span className="inline-flex rounded-full bg-[#FFF2D6] px-2.5 py-0.5 text-[11px] font-bold text-[#8A520B]">
              {activityType}
            </span>
          )}
          <span className="inline-flex rounded-full border border-[#E8E1D5] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5A5466]">
            {ageLabel}
          </span>
        </div>

        <h3 className="mt-2 font-heading text-[15px] font-bold leading-snug text-[#1D2B4B]">
          <Link
            href={`/activities/${activity["Activity ID"]}`}
            className="transition-colors hover:text-[#B86E08]"
          >
            {activity["Activity Name"]}
          </Link>
        </h3>

        {description && (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#5A5466]">
            {description}
          </p>
        )}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE9DF] pt-2.5">
        <Link
          href={`/activities/${activity["Activity ID"]}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
        >
          <span>View listing</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>

        {regUrl && (
          <a
            href={regUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B6EA5] transition-colors hover:text-[#1D2B4B] hover:underline"
          >
            <span>Provider page</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </div>
    </div>
  );
}

export default function OrganizationActivitiesSection({
  organizationName,
  afterschool,
  programs,
}: Props) {
  const [showAllPrograms, setShowAllPrograms] = useState(false);

  if (afterschool.length === 0 && programs.length === 0) {
    return null;
  }

  const visiblePrograms = showAllPrograms
    ? programs
    : programs.slice(0, INITIAL_VISIBLE_COUNT);
  const hiddenProgramCount = Math.max(
    0,
    programs.length - INITIAL_VISIBLE_COUNT
  );

  return (
    <section className="rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86E08]">
            On Little City Life
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
            {afterschool.length > 0 && programs.length === 0
              ? `Afterschool Programs at ${organizationName}`
              : `Programs & Exhibits at ${organizationName}`}
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#5A5466] border border-[#E8E1D5]">
          <Sparkles className="h-3.5 w-3.5 text-[#F6B346]" aria-hidden />
          {afterschool.length + programs.length}{" "}
          {afterschool.length + programs.length === 1 ? "listing" : "listings"}
        </span>
      </div>

      {afterschool.length > 0 && (
        <div className="mt-5">
          {programs.length > 0 && (
            <h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-[#5A5466]">
              Afterschool Programs ({afterschool.length})
            </h3>
          )}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {afterschool.map((activity) => (
              <ActivityItemCard
                key={activity["Activity ID"]}
                activity={activity}
              />
            ))}
          </div>
        </div>
      )}

      {programs.length > 0 && (
        <div className={afterschool.length > 0 ? "mt-6" : "mt-5"}>
          {afterschool.length > 0 && (
            <h3 className="mb-3 font-heading text-sm font-bold uppercase tracking-wider text-[#5A5466]">
              Exhibits & Experiences ({programs.length})
            </h3>
          )}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {visiblePrograms.map((activity) => (
              <ActivityItemCard
                key={activity["Activity ID"]}
                activity={activity}
              />
            ))}
          </div>

          {hiddenProgramCount > 0 && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllPrograms((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6CA] bg-[#FAF7F2] px-4 py-2 text-xs font-bold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#F3ECE0]"
              >
                <span>
                  {showAllPrograms
                    ? "Show fewer listings"
                    : `Show ${hiddenProgramCount} more ${
                        hiddenProgramCount === 1 ? "listing" : "listings"
                      }`}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showAllPrograms ? "rotate-180" : ""
                  }`}
                  aria-hidden
                />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { resolveActivityImage, safeExternalUrl } from "@/lib/data";
import { formatOrganizationAgeRange } from "@/lib/organization-profiles";
import type { EnrichedActivity } from "@/types";
import OrgLogoMark from "@/components/OrgLogoMark";
import SafeFillImage from "@/components/SafeFillImage";

interface Props {
  organizationName: string;
  afterschool: EnrichedActivity[];
  programs: EnrichedActivity[];
}

interface ProgramTab {
  id: string;
  label: string;
  hint: string | null;
  activities: EnrichedActivity[];
}

function tabLabelForType(activityType: string): { label: string; hint: string | null } {
  const lower = activityType.toLowerCase();
  if (lower.includes("afterschool")) {
    return { label: "Afterschool", hint: "ongoing" };
  }
  if (lower === "class" || lower === "classes") {
    return { label: "Classes", hint: "ongoing" };
  }
  if (lower.includes("camp")) {
    return { label: "Camps", hint: "seasonal" };
  }
  if (lower.includes("birthday")) {
    return { label: "Birthday Parties", hint: null };
  }
  if (lower.includes("private")) {
    return { label: "Private Lessons", hint: null };
  }
  if (lower.includes("event")) {
    return { label: "Events", hint: null };
  }
  return { label: activityType, hint: null };
}

function buildTabs(
  afterschool: EnrichedActivity[],
  programs: EnrichedActivity[]
): ProgramTab[] {
  const tabs: ProgramTab[] = [];
  const typeBuckets = new Map<string, EnrichedActivity[]>();

  for (const activity of programs) {
    const raw = activity["Activity Type"]?.trim();
    const key = raw || "Classes";
    const list = typeBuckets.get(key) ?? [];
    list.push(activity);
    typeBuckets.set(key, list);
  }

  // Prefer Class / Camp / Birthday ordering when present
  const preferredOrder = [
    "Class",
    "Classes",
    "Camp",
    "Birthday Party",
    "Private Lesson",
    "Event",
  ];
  const orderedKeys = [
    ...preferredOrder.filter((key) => typeBuckets.has(key)),
    ...[...typeBuckets.keys()].filter((key) => !preferredOrder.includes(key)),
  ];

  for (const key of orderedKeys) {
    const activities = typeBuckets.get(key) ?? [];
    if (activities.length === 0) continue;
    const { label, hint } = tabLabelForType(key);
    tabs.push({
      id: `type:${key}`,
      label,
      hint,
      activities,
    });
  }

  if (afterschool.length > 0) {
    tabs.push({
      id: "afterschool",
      label: "Afterschool",
      hint: "programs",
      activities: afterschool,
    });
  }

  // If only afterschool existed under programs somehow, still show it once
  if (tabs.length === 0 && afterschool.length > 0) {
    tabs.push({
      id: "afterschool",
      label: "Afterschool",
      hint: "programs",
      activities: afterschool,
    });
  }

  return tabs;
}

function FeaturedProgramCard({ activity }: { activity: EnrichedActivity }) {
  const ageLabel = formatOrganizationAgeRange(
    activity["Age Minimum"],
    activity["Age Maximum"]
  );
  const description = activity.Description?.trim();
  const image = resolveActivityImage(activity);
  const href = `/activities/${activity["Activity ID"]}`;
  const regUrl = safeExternalUrl(activity["Registration URL"]);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white shadow-[0_2px_10px_rgba(29,43,75,0.03)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.07)]">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-[#F3ECE0]">
        {image.src ? (
          image.isLogo ? (
            <div className="flex h-full w-full items-center justify-center p-5">
              <OrgLogoMark
                src={image.src}
                alt={activity["Activity Name"] ?? "Program"}
                isLogo
                className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-[1.02]"
              />
            </div>
          ) : (
            <SafeFillImage
              src={image.src}
              alt={activity["Activity Name"] ?? "Program"}
              className="object-cover transition duration-300 group-hover:scale-[1.03]"
              sizes="(max-width: 768px) 100vw, 240px"
            />
          )
        ) : (
          <div className="flex h-full items-center justify-center px-4 text-center">
            <span className="font-heading text-sm font-extrabold text-[#1D2B4B]/70">
              {image.textFallback ?? activity["Activity Name"]}
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading text-[15px] font-extrabold leading-snug text-[#1D2B4B]">
          <Link href={href} className="transition-colors hover:text-[#B86E08]">
            {activity["Activity Name"]}
          </Link>
        </h3>

        {description && (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#5A5466]">
            {description}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <span className="inline-flex rounded-full border border-[#E8E1D5] bg-[#FAF7F2] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5466]">
            {ageLabel}
          </span>
          <div className="flex items-center gap-1.5">
            {regUrl && (
              <a
                href={regUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open provider page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E1D5] text-[#3B6EA5] transition hover:border-[#C5BBA8] hover:bg-[#FAF7F2]"
              >
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            )}
            <Link
              href={href}
              aria-label={`View ${activity["Activity Name"]}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1D2B4B] text-white transition hover:bg-[#273A63]"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function OrganizationActivitiesSection({
  organizationName,
  afterschool,
  programs,
}: Props) {
  const tabs = useMemo(
    () => buildTabs(afterschool, programs),
    [afterschool, programs]
  );
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  if (tabs.length === 0) return null;

  const activeTab =
    tabs.find((tab) => tab.id === (activeTabId ?? tabs[0]?.id)) ?? tabs[0];
  const totalCount = afterschool.length + programs.length;
  const browseAllHref = `/?q=${encodeURIComponent(organizationName)}`;

  return (
    <section className="rounded-[1.5rem] border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
            Programs
          </h2>
          <p className="mt-1 text-sm text-[#5A5466]">
            {totalCount} listing{totalCount === 1 ? "" : "s"} on Little City Life
          </p>
        </div>
      </div>

      {tabs.length > 1 && (
        <div
          role="tablist"
          aria-label="Program types"
          className="mt-4 flex flex-wrap gap-2"
        >
          {tabs.map((tab) => {
            const selected = tab.id === activeTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTabId(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  selected
                    ? "bg-[#1D2B4B] text-white shadow-[0_4px_12px_rgba(29,43,75,0.18)]"
                    : "border border-[#E8E1D5] bg-[#FAF7F2] text-[#1D2B4B] hover:border-[#D0C5B2] hover:bg-white"
                }`}
              >
                <span>{tab.label}</span>
                {tab.hint && (
                  <span
                    className={`font-semibold ${
                      selected ? "text-white/70" : "text-[#8A8494]"
                    }`}
                  >
                    ({tab.hint})
                  </span>
                )}
                <span
                  className={`tabular-nums ${
                    selected ? "text-[#F6B346]" : "text-[#8A8494]"
                  }`}
                >
                  {tab.activities.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-sm font-bold text-[#1D2B4B]">
            {activeTab.activities.length === totalCount
              ? "Featured Programs"
              : `${activeTab.label}`}
          </h3>
          {afterschool.length > 0 && activeTab.id === "afterschool" && (
            <Link
              href={browseAllHref}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
            >
              <span>
                View all {afterschool.length} afterschool program
                {afterschool.length === 1 ? "" : "s"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {activeTab.activities.map((activity) => (
            <FeaturedProgramCard
              key={activity["Activity ID"]}
              activity={activity}
            />
          ))}
        </div>

        {afterschool.length > 0 && activeTab.id !== "afterschool" && (
          <div className="mt-4">
            <Link
              href={browseAllHref}
              className="inline-flex items-center gap-1 text-sm font-bold text-[#1D2B4B] transition-colors hover:text-[#B86E08]"
            >
              <span>
                View all {afterschool.length} afterschool program
                {afterschool.length === 1 ? "" : "s"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

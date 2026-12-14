import Link from "next/link";
import { ArrowRight } from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import { logoForOrganization } from "@/data/org-logos";
import { formatOrganizationAgeRange } from "@/lib/organization-profiles";
import { formatPriceWithFrequency } from "@/lib/session-display";
import { safeImageUrl } from "@/lib/url";
import type { EnrichedActivity } from "@/types";

type Props = {
  eyebrow: string;
  title: string;
  seeAllHref: string;
  seeAllLabel: string;
  activities: EnrichedActivity[];
  emptyLabel: string;
  headingId: string;
};

function orgLabel(activity: EnrichedActivity): string | null {
  return (
    activity.organization?.["Organization Name"]?.trim() ||
    activity["Default Location Name"]?.trim() ||
    null
  );
}

function priceLabel(activity: EnrichedActivity): string | null {
  const sessions = activity.sessions ?? [];
  if (sessions.length === 0) return null;
  const label = formatPriceWithFrequency(sessions);
  return label === "Pricing varies" ? null : label;
}

export default function HomeActivityStripSection({
  eyebrow,
  title,
  seeAllHref,
  seeAllLabel,
  activities,
  emptyLabel,
  headingId,
}: Props) {
  if (activities.length === 0) return null;

  const visible = activities.slice(0, 18);

  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby={headingId}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#B85B2D]">
            {eyebrow}
          </p>
          <h2
            id={headingId}
            className="font-heading text-[1.65rem] font-extrabold tracking-tight text-[#1D2B4B] sm:text-[1.85rem]"
          >
            {title}
          </h2>
        </div>
        <Link
          href={seeAllHref}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#1D2B4B]/35 bg-transparent px-3.5 py-2 text-[12px] font-bold text-[#1D2B4B] transition-colors hover:border-[#1D2B4B] hover:bg-white"
        >
          <span>{seeAllLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {visible.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-[#E8E1D5] bg-[#FAF7F2] px-4 py-6 text-sm text-[#5A5466]">
          {emptyLabel}
        </p>
      ) : (
        <ul
          className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5 [-ms-overflow-style:none] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#D6CBB8]"
          aria-label={title}
        >
          {visible.map((activity, index) => {
            const href = `/activities/${activity["Activity ID"]}`;
            const org = orgLabel(activity);
            const logoSrc =
              safeImageUrl(activity.organization?.["Logo URL"]) ??
              safeImageUrl(logoForOrganization(org));
            const ageLabel = formatOrganizationAgeRange(
              activity["Age Minimum"],
              activity["Age Maximum"]
            );
            const price = priceLabel(activity);
            const typeLabel = (activity["Activity Type"] ?? "Program").trim();
            const metaBits = [
              typeLabel,
              ageLabel !== "All ages" ? ageLabel : null,
            ].filter(Boolean) as string[];

            return (
              <li
                key={activity["Activity ID"]}
                className="animate-fade-up w-[10.75rem] shrink-0 snap-start sm:w-[11.5rem]"
                style={{
                  animationDelay: `${40 + Math.min(index, 8) * 30}ms`,
                }}
              >
                <article className="group flex aspect-[6/7] flex-col rounded-2xl border border-[#E8E1D5] bg-white p-3 shadow-[0_2px_10px_rgba(29,43,75,0.03)] transition hover:border-[#D6CBB8] hover:shadow-[0_8px_22px_rgba(29,43,75,0.07)] sm:p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#EFE9DF] bg-[#FAF7F2]">
                      <OrgLogoMark
                        src={logoSrc}
                        alt={org ? `${org} logo` : "Organization logo"}
                        textFallback={org}
                        isLogo={Boolean(logoSrc)}
                        className="max-h-7 max-w-[2rem] object-contain"
                        textClassName="text-[8px]"
                      />
                    </div>
                    <Link
                      href={href}
                      aria-label={`View ${activity["Activity Name"]}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1D2B4B] text-white transition hover:bg-[#273A63]"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  </div>

                  <div className="mt-2 flex min-h-0 flex-1 flex-col">
                    <h3 className="font-heading line-clamp-3 text-[12.5px] font-extrabold leading-snug text-[#1D2B4B] sm:text-[13px]">
                      <Link
                        href={href}
                        className="transition-colors hover:text-[#B85B2D]"
                        title={activity["Activity Name"] ?? undefined}
                      >
                        {activity["Activity Name"]}
                      </Link>
                    </h3>
                    {org && (
                      <p
                        className="mt-1 line-clamp-1 text-[10.5px] font-medium text-[#5A5466]"
                        title={org}
                      >
                        {org}
                      </p>
                    )}
                    <div className="mt-auto flex min-w-0 flex-col gap-1 pt-2">
                      <p className="truncate text-[10px] font-bold uppercase tracking-[0.04em] text-[#8A8494]">
                        {metaBits.join(" · ")}
                      </p>
                      {price && (
                        <span className="line-clamp-2 text-[11px] font-semibold leading-snug text-[#1D2B4B]">
                          {price}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

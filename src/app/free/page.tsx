import type { Metadata } from "next";
import DayGroupedListings from "@/components/DayGroupedListings";
import { getOrganizationProfiles } from "@/lib/organization-profiles";
import { isListedAsFree } from "@/lib/data";
import { toListingCards } from "@/lib/listing-card";
import { isDailyListingRegistration } from "@/lib/registration";
import { getNextOccurrenceListings } from "@/lib/upcoming-events";
import Link from "next/link";
import PageBackLink from "@/components/PageBackLink";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free things to do on the Upper West Side | Little City Life",
  description:
    "Storytimes, singalongs, playgrounds, and more on the Upper West Side. No wallet required.",
};

function orgIsFree(admission: string | null, costStructure: string | null) {
  if ((costStructure ?? "").toLowerCase() === "free") return true;
  const admissionText = (admission ?? "").trim().toLowerCase();
  if (!admissionText) return false;
  if (/\$\s*\d/.test(admissionText)) return false;
  if (/select free|preview|under\s+\d/.test(admissionText)) return false;
  return /\bfree\b/.test(admissionText);
}

export default function FreePage() {
  const events = getNextOccurrenceListings(
    (activity) =>
      isListedAsFree(activity) &&
      isDailyListingRegistration(activity["Registration Requirement"])
  );
  const freePlaces = getOrganizationProfiles()
    .filter((org) => {
      const status = (org.status ?? "").toString().trim().toLowerCase();
      if (status && status !== "active") return false;
      return orgIsFree(org.admission, org.costStructure);
    })
    .sort((a, b) =>
      a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
    );

  return (
    <div className="mx-auto max-w-6xl px-5 pb-10 pt-6 md:px-6 md:pt-8">
      <div className="mb-4">
        <PageBackLink />
      </div>
      <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#E67E22]">
        Upper West Side
      </p>
      <h1 className="mt-1.5 font-heading text-3xl font-extrabold tracking-tight text-[#292336] sm:text-4xl">
        Free things to do
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5A5466]">
        Storytimes, singalongs, playgrounds, and more on the Upper West Side. No
        wallet required.
      </p>
      <DayGroupedListings
        events={toListingCards(events)}
        emptyLabel="No matching free activities with upcoming times are listed yet."
        greyPast={false}
      />
      {freePlaces.length > 0 && (
        <section className="mt-10" aria-labelledby="free-places-heading">
          <h2
            id="free-places-heading"
            className="font-heading text-lg font-extrabold tracking-tight text-[#292336]"
          >
            Free places
          </h2>
          <ul className="mt-3 divide-y divide-[#EFE9DF] overflow-hidden rounded-2xl border border-[#EAE1D4]/70 bg-white">
            {freePlaces.map((org) => (
              <li key={org.slug}>
                <Link
                  href={`/organizations/${org.slug}`}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAF7F2]"
                >
                  <span>
                    <span className="block text-[14px] font-extrabold text-[#292336]">
                      {org.name}
                    </span>
                    <span className="block text-[12px] font-medium text-[#8A8494]">
                      {[org.venueType, org.crossStreets]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span className="text-[12px] font-bold text-[#292336]">
                    Free
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

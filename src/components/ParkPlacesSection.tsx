import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import OrgLogoMark from "@/components/OrgLogoMark";
import SafeFillImage from "@/components/SafeFillImage";
import type { OrganizationProfile } from "@/lib/organization-profiles";

type Props = {
  parkName: string;
  places: OrganizationProfile[];
};

export default function ParkPlacesSection({ parkName, places }: Props) {
  if (places.length === 0) return null;

  return (
    <section className="rounded-[1.5rem] border border-[#E8E1D5] bg-white p-5 shadow-[0_4px_18px_rgba(29,43,75,0.04)] sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-extrabold tracking-tight text-[#1D2B4B] sm:text-xl">
            Programs
          </h2>
          <p className="mt-1 text-sm text-[#5A5466]">
            {parkName.toLowerCase() === "central park"
              ? "Playgrounds and Swedish Cottage"
              : parkName.toLowerCase() === "riverside park"
                ? "Playgrounds, Pier I, and Ellington in the Park"
                : "Playgrounds"}{" "}
            in {parkName}
          </p>
        </div>
      </div>

      <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {places.map((place) => (
          <li key={place.slug}>
            <Link
              href={`/organizations/${place.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8E1D5] bg-[#FDFBF7] transition hover:border-[#D5C8B3] hover:bg-white hover:shadow-[0_8px_24px_rgba(29,43,75,0.07)]"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-[#F3ECE0]">
                {place.featuredImage ? (
                  <SafeFillImage
                    src={place.featuredImage}
                    alt={place.featuredImageAlt ?? place.name}
                    className="object-cover transition duration-300 group-hover:scale-[1.02]"
                    sizes="(max-width: 640px) 100vw, 50vw"
                  />
                ) : place.logoUrl ? (
                  <div className="flex h-full items-center justify-center px-6">
                    <OrgLogoMark
                      src={place.logoUrl}
                      alt={place.logoAlt ?? `${place.name} logo`}
                      isLogo
                      className="max-h-16 w-auto max-w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm font-bold text-[#8A8494]">
                    {place.name}
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="font-heading text-sm font-extrabold leading-snug text-[#1D2B4B] transition-colors group-hover:text-[#B86E08]">
                    {place.name}
                  </h3>
                  <p className="mt-1 flex items-start gap-1 text-xs font-medium text-[#5A5466]">
                    <MapPin
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B86E08]"
                      aria-hidden
                    />
                    <span>
                      {[place.venueType, place.crossStreets]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#3B6EA5] group-hover:text-[#1D2B4B]">
                  <span>View place</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

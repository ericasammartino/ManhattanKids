"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { Building2, MessageSquare } from "lucide-react";
import { FEEDBACK_FORM_URL } from "@/lib/constants";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import brandLogo from "../../public/little-city-life-logo-dark.png";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const isOrganizationsActive =
    pathname === "/organizations" || pathname.startsWith("/organizations/");
  const isProgramsActive =
    pathname === "/" ||
    pathname === "/week" ||
    pathname === "/weekend" ||
    pathname === "/afterschool" ||
    pathname === "/holiday-events" ||
    pathname === "/holiday-camps" ||
    pathname === "/free" ||
    pathname === "/activities" ||
    pathname.startsWith("/activities/");

  return (
    <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur">
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between gap-2.5 px-4 sm:gap-4 sm:px-5 md:h-20 md:px-6 ${
          ORGANIZATION_PAGES_ENABLED ? "h-[3.75rem]" : "h-[4.25rem]"
        }`}
      >
        <Link
          href="/"
          className="inline-flex flex-shrink-0 items-center"
          aria-label="Little City Life home"
          onClick={(event: MouseEvent<HTMLAnchorElement>) => {
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey ||
              event.button !== 0
            ) {
              return;
            }
            const onHome = pathname === "/";
            const hasHomeState =
              window.location.search.length > 0 ||
              window.location.hash.length > 0;
            if (onHome) {
              event.preventDefault();
              if (hasHomeState) router.push("/");
              window.scrollTo({ top: 0, left: 0 });
            }
          }}
        >
          {/* Plain img + static import: hashed /_next/static/media ships with build */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brandLogo.src}
            alt="Little City Life"
            width={320}
            height={106}
            className="h-9 w-auto sm:h-12 md:h-14"
            decoding="async"
          />
        </Link>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {ORGANIZATION_PAGES_ENABLED && (
            <Link
              href="/organizations"
              aria-current={isOrganizationsActive ? "page" : undefined}
              className={`hidden items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors md:inline-flex ${
                isOrganizationsActive
                  ? "border-[#F6B346] bg-[#FFF6E5] text-[#1D2B4B] shadow-[0_1px_4px_rgba(246,179,70,0.2)]"
                  : "border-transparent bg-transparent text-[#1D2B4B] hover:border-[#E8E1D5] hover:bg-[#FAF7F2]"
              }`}
            >
              <Building2
                className={`h-3.5 w-3.5 flex-shrink-0 ${
                  isOrganizationsActive ? "text-[#B86E08]" : "text-[#5A5466]"
                }`}
                aria-hidden
              />
              <span>Organizations</span>
            </Link>
          )}

          <a
            href={FEEDBACK_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share feedback (opens in a new tab)"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DDD6CA] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#1D2B4B] transition-colors hover:border-[#C5BBA8] hover:bg-[#F3ECE0] sm:px-3.5 sm:py-2 sm:text-sm"
          >
            <MessageSquare
              className="h-3.5 w-3.5 flex-shrink-0 text-[#6B6578]"
              aria-hidden
            />
            <span className="sm:hidden">Feedback</span>
            <span className="hidden sm:inline">Share feedback</span>
          </a>

          <Link
            href="/activities"
            className={`${
              ORGANIZATION_PAGES_ENABLED ? "hidden md:inline-flex" : "inline-flex"
            } items-center whitespace-nowrap rounded-full border border-transparent bg-[#1D2B4B] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 sm:px-4 sm:py-2 sm:text-sm`}
          >
            Find Programs
          </Link>
        </div>
      </div>

      {ORGANIZATION_PAGES_ENABLED && (
        <div className="border-t border-[#E8E1D5]/80 bg-[#FAF7F2]/90 md:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 sm:px-5">
            <Link
              href="/activities"
              aria-current={isProgramsActive ? "page" : undefined}
              className={`inline-flex flex-1 items-center justify-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isProgramsActive
                  ? "border-transparent bg-[#1D2B4B] text-white"
                  : "border-[#E8E1D5] bg-white text-[#1D2B4B] hover:border-[#D0C5B2] hover:bg-[#F3ECE0]"
              }`}
            >
              Find Programs
            </Link>
            <Link
              href="/organizations"
              aria-current={isOrganizationsActive ? "page" : undefined}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isOrganizationsActive
                  ? "border-[#F6B346] bg-[#FFF6E5] text-[#1D2B4B] shadow-[0_1px_3px_rgba(246,179,70,0.2)]"
                  : "border-[#E8E1D5] bg-white text-[#1D2B4B] hover:border-[#D0C5B2] hover:bg-[#F3ECE0]"
              }`}
            >
              <Building2
                className={`h-3.5 w-3.5 flex-shrink-0 ${
                  isOrganizationsActive ? "text-[#B86E08]" : "text-[#5A5466]"
                }`}
                aria-hidden
              />
              <span>Organizations</span>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { FEEDBACK_FORM_URL, LIST_ACTIVITY_URL } from "@/lib/constants";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";
import brandLogo from "../../public/little-city-life-logo-nav.png";

const NAV_LINK =
  "whitespace-nowrap text-[12px] font-semibold text-[#1D2B4B] transition-colors hover:text-[#B85B2D] sm:text-[13px]";
const NAV_LINK_ACTIVE = "text-[#B85B2D]";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const isCalendarActive = pathname === "/week" || pathname.startsWith("/week/");
  const isAboutActive = pathname === "/about" || pathname.startsWith("/about/");
  const isPlacesActive =
    pathname === "/organizations" || pathname.startsWith("/organizations/");

  return (
    <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-5 md:px-6 md:py-3">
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
            width={109}
            height={85}
            className="h-12 w-auto sm:h-14 md:h-16"
            decoding="async"
          />
        </Link>

        <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1.5 sm:gap-x-4">
          <Link
            href="/week"
            aria-current={isCalendarActive ? "page" : undefined}
            className={`${NAV_LINK} ${isCalendarActive ? NAV_LINK_ACTIVE : ""}`}
          >
            Calendar
          </Link>
          <Link
            href="/about"
            aria-current={isAboutActive ? "page" : undefined}
            className={`${NAV_LINK} ${isAboutActive ? NAV_LINK_ACTIVE : ""}`}
          >
            About
          </Link>
          {ORGANIZATION_PAGES_ENABLED && (
            <Link
              href="/organizations"
              aria-current={isPlacesActive ? "page" : undefined}
              className={`${NAV_LINK} ${isPlacesActive ? NAV_LINK_ACTIVE : ""}`}
            >
              Browse Places
            </Link>
          )}
          <a
            href={FEEDBACK_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share feedback (opens in a new tab)"
            className={NAV_LINK}
          >
            Share feedback
          </a>
          {LIST_ACTIVITY_URL ? (
            <a
              href={LIST_ACTIVITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="List your activity (opens in a new tab)"
              className={NAV_LINK}
            >
              List your activity
            </a>
          ) : (
            <span
              className={`${NAV_LINK} cursor-default opacity-70`}
              title="Listing link coming soon"
            >
              List your activity
            </span>
          )}
        </div>
      </div>
    </nav>
  );
}

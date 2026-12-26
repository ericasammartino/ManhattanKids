"use client";
import { useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { FEEDBACK_FORM_URL, LIST_ACTIVITY_URL } from "@/lib/constants";
import brandLogo from "../../public/little-city-life-logo-nav.png";

const NAV_LINK =
  "whitespace-nowrap text-[12px] font-semibold text-[#1D2B4B] transition-colors hover:text-[#B85B2D] sm:text-[13px]";
const NAV_LINK_ACTIVE = "text-[#B85B2D]";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [navQuery, setNavQuery] = useState("");
  const isHome = pathname === "/";
  const isCalendarActive =
    pathname === "/week" ||
    pathname.startsWith("/week/") ||
    pathname === "/calendar" ||
    pathname.startsWith("/calendar/");
  const isAboutActive = pathname === "/about" || pathname.startsWith("/about/");
  const isBrowseActive =
    pathname === "/afterschool" ||
    pathname === "/summer-camps" ||
    pathname === "/holiday-camps" ||
    pathname === "/organizations" ||
    pathname.startsWith("/organizations/") ||
    pathname === "/classes" ||
    pathname.startsWith("/classes/");

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = navQuery.trim();
    const params = new URLSearchParams();
    if (trimmed) params.set("search", trimmed);
    params.set("searched", "1");
    router.push(`/?${params.toString()}`);
  };

  const handleBrowseClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    if (isHome) {
      const target = document.getElementById("browse");
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", "/#browse");
      }
    }
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:gap-x-4 sm:px-5 md:flex-nowrap md:px-6 md:py-3">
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
            const hasHomeState =
              window.location.search.length > 0 ||
              window.location.hash.length > 0;
            if (isHome) {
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

        {!isHome && (
          <form
            role="search"
            aria-label="Search Little City Life"
            onSubmit={handleSearchSubmit}
            className="order-3 w-full md:order-2 md:mx-2 md:max-w-xs md:flex-1 lg:max-w-sm"
          >
            <div className="flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FEFDFB] py-1 pl-3.5 pr-1 shadow-[0_2px_8px_rgba(41,35,54,0.04)] focus-within:border-[#1D2B4B]">
              <Search
                className="h-3.5 w-3.5 shrink-0 text-[#6B6578]"
                aria-hidden
              />
              <label htmlFor="nav-site-search" className="sr-only">
                Search activities or places
              </label>
              <input
                id="nav-site-search"
                type="search"
                value={navQuery}
                onChange={(event) => setNavQuery(event.target.value)}
                placeholder="Search activities, places..."
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-1 text-[13px] text-[#292336] placeholder:text-[#292336]/55 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#1D2B4B] px-3 py-1 text-[12px] font-bold text-white transition-colors hover:bg-[#2A3B63]"
              >
                Search
              </button>
            </div>
          </form>
        )}

        <div className="order-2 flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1.5 sm:gap-x-4 md:order-3 md:flex-nowrap">
          <Link
            href="/calendar"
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
          <Link
            href="/#browse"
            onClick={handleBrowseClick}
            aria-current={isBrowseActive ? "page" : undefined}
            className={`${NAV_LINK} ${isBrowseActive ? NAV_LINK_ACTIVE : ""}`}
          >
            Browse
          </Link>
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

"use client";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FEEDBACK_FORM_URL, LIST_ACTIVITY_URL } from "@/lib/constants";
import HandDrawnIcon from "@/components/HandDrawnIcon";
import brandLogo from "../../public/little-city-life-logo.png";
import navMenuIcon from "../../public/icons/nav-menu.png";
import navCloseIcon from "../../public/icons/hero-search-clear-gold.png";

const NAV_LINK =
  "whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold text-[#292336] transition-colors hover:bg-[#FFD333] hover:text-[#292336] sm:text-[13px]";
const NAV_LINK_ACTIVE = "bg-[#FFEEAE] text-[#292336]";

const MOBILE_NAV_LINK =
  "flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[15px] font-bold text-[#292336] transition-colors hover:bg-[#FFD333] hover:text-[#292336] active:bg-[#FFD333] active:text-[#292336]";
const MOBILE_NAV_LINK_ACTIVE = "bg-[#FFEEAE] text-[#292336]";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLElement>(null);
  const [navQuery, setNavQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (mobileMenuOpen) setMobileMenuOpen(false);
  }

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [mobileMenuOpen]);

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
    setMobileMenuOpen(false);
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
    setMobileMenuOpen(false);
    const target = document.getElementById("browse");
    if (isHome && target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", "/#browse");
      return;
    }
    if (!isHome) {
      event.preventDefault();
      router.push("/#browse");
    }
  };

  return (
    <>
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#292336]/25 backdrop-blur-[1px] md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden
        />
      )}
      <nav
        ref={navRef}
        className="sticky top-0 z-50 sketch-border-b-storybook bg-background/95 backdrop-blur"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-x-3 px-4 py-2 sm:px-5 md:flex-nowrap md:gap-x-4 md:px-6 md:py-3">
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
              setMobileMenuOpen(false);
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
              width={355}
              height={79}
              className="h-9 w-auto max-w-[min(100%,14.5rem)] sm:h-10 sm:max-w-none md:h-12"
              decoding="async"
            />
          </Link>

          {!isHome && (
            <form
              role="search"
              aria-label="Search Little City Life"
              onSubmit={handleSearchSubmit}
              className="hidden md:order-2 md:mx-2 md:block md:max-w-xs md:flex-1 lg:max-w-sm"
            >
              <div className="sketch-pill flex items-center gap-1.5 bg-[#FEFDFB] py-1 pl-3.5 pr-1 focus-within:border-[#292336]">
                <HandDrawnIcon name="search" className="h-[18px] w-[18px]" />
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
                  className="shrink-0 rounded-full bg-[#292336] px-3 py-1 text-[12px] font-bold text-white transition-colors hover:bg-[#FFD333] hover:text-[#292336]"
                >
                  Search
                </button>
              </div>
            </form>
          )}

          <div className="hidden md:order-3 md:flex md:min-w-0 md:flex-nowrap md:items-center md:justify-end md:gap-x-4">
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

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={
              mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center text-[#292336] transition-opacity hover:opacity-70 md:hidden"
          >
            {mobileMenuOpen ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={navCloseIcon.src}
                alt=""
                width={20}
                height={20}
                className="h-5 w-5 object-contain"
                decoding="async"
                aria-hidden
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={navMenuIcon.src}
                alt=""
                width={24}
                height={24}
                className="h-6 w-6 object-contain"
                decoding="async"
                aria-hidden
              />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div
            id="mobile-nav-menu"
            className="absolute inset-x-0 top-full z-50 sketch-border-b-storybook border-t border-[#EAE1D4]/75 bg-[#FDFBF7] px-4 pb-5 pt-3 shadow-[0_16px_36px_rgba(41,35,54,0.12)] md:hidden"
          >
            {!isHome && (
              <form
                role="search"
                aria-label="Search Little City Life"
                onSubmit={handleSearchSubmit}
                className="mb-3"
              >
                <div className="sketch-pill flex items-center gap-1.5 bg-[#FEFDFB] py-1 pl-3.5 pr-1 focus-within:border-[#292336]">
                  <HandDrawnIcon name="search" className="h-[18px] w-[18px]" />
                  <label htmlFor="nav-site-search-mobile" className="sr-only">
                    Search activities or places
                  </label>
                  <input
                    id="nav-site-search-mobile"
                    type="search"
                    value={navQuery}
                    onChange={(event) => setNavQuery(event.target.value)}
                    placeholder="Search activities, places..."
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent py-1.5 text-[14px] text-[#292336] placeholder:text-[#292336]/55 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-full bg-[#292336] px-3.5 py-1.5 text-[12.5px] font-bold text-white transition-colors hover:bg-[#FFD333] hover:text-[#292336]"
                  >
                    Search
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col gap-1">
              <Link
                href="/calendar"
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isCalendarActive ? "page" : undefined}
                className={`${MOBILE_NAV_LINK} ${
                  isCalendarActive ? MOBILE_NAV_LINK_ACTIVE : ""
                }`}
              >
                <span>Calendar</span>
              </Link>
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isAboutActive ? "page" : undefined}
                className={`${MOBILE_NAV_LINK} ${
                  isAboutActive ? MOBILE_NAV_LINK_ACTIVE : ""
                }`}
              >
                <span>About</span>
              </Link>
              <Link
                href="/#browse"
                onClick={handleBrowseClick}
                aria-current={isBrowseActive ? "page" : undefined}
                className={`${MOBILE_NAV_LINK} ${
                  isBrowseActive ? MOBILE_NAV_LINK_ACTIVE : ""
                }`}
              >
                <span>Browse</span>
              </Link>
            </div>

            <div className="mt-2.5 flex flex-col gap-1.5 sketch-border-t pt-3">
              <a
                href={FEEDBACK_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Share feedback (opens in a new tab)"
                className={MOBILE_NAV_LINK}
              >
                <span>Share feedback</span>
                <HandDrawnIcon
                  name="external-link"
                  className="h-3.5 w-3.5 opacity-60"
                />
              </a>
              {LIST_ACTIVITY_URL ? (
                <a
                  href={LIST_ACTIVITY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="List your activity (opens in a new tab)"
                  className="sketch-pill flex items-center justify-between bg-[#FAF7F2] px-3.5 py-2.5 text-[14.5px] font-bold text-[#292336] transition-colors hover:bg-[#FFD333] hover:text-[#292336]"
                >
                  <span>List your activity</span>
                  <HandDrawnIcon
                    name="external-link"
                    className="h-3.5 w-3.5 opacity-65"
                  />
                </a>
              ) : (
                <span
                  className="sketch-pill flex cursor-default items-center justify-between bg-[#FAF7F2] px-3.5 py-2.5 text-[14.5px] font-bold text-[#292336] opacity-70"
                  title="Listing link coming soon"
                >
                  <span>List your activity</span>
                </span>
              )}
            </div>
          </div>
        )}
      </nav>
    </>
  );
}

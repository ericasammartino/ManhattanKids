import Link from "next/link";
import { ArrowUpRight, MessageSquare } from "lucide-react";
import { FEEDBACK_FORM_URL } from "@/lib/constants";
import { ORGANIZATION_PAGES_ENABLED } from "@/lib/feature-flags";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[#E8E1D5] bg-[#FAF7F2] text-[#6B6578] md:mt-20">
      <div className="mx-auto max-w-6xl px-5 py-10 md:px-6 md:py-12">
        <div
          className="relative overflow-hidden rounded-2xl border border-[#E8E1D5] bg-white p-5 shadow-[0_8px_28px_rgba(29,43,75,0.06)] sm:p-6 md:rounded-3xl md:px-8 md:py-7"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 60% 90% at 96% 0%, rgba(246, 179, 70, 0.16), transparent 62%)",
          }}
        >
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F6B346] via-[#F6B346]/70 to-[#1D2B4B]/20"
          />

          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-8">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div
                aria-hidden
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F6B346]/45 bg-[#FFF6E5] text-[#1D2B4B] sm:h-12 sm:w-12"
              >
                <MessageSquare className="h-5 w-5 text-[#1D2B4B]" />
              </div>

              <div className="min-w-0 max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B86E08]">
                  Help shape Little City Life
                </p>
                <h2 className="mt-1 font-heading text-lg font-extrabold leading-snug tracking-tight text-[#1D2B4B] sm:text-xl">
                  Tell us what you think of the site
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5A5468]">
                  We&apos;re in early testing. Share what&apos;s working,
                  what&apos;s confusing, or what you&apos;d like to see next.
                  Your feedback shapes what we build.
                </p>
              </div>
            </div>

            <div className="md:shrink-0">
              <a
                href={FEEDBACK_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#1D2B4B] px-6 py-3.5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(29,43,75,0.18)] transition-all hover:bg-[#273A63] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F6B346] sm:w-auto sm:text-[15px]"
              >
                <MessageSquare
                  className="h-4 w-4 text-[#F6B346]"
                  aria-hidden
                />
                <span>Share feedback</span>
                <ArrowUpRight className="h-4 w-4 text-white/85" aria-hidden />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[#E8E1D5] pt-7">
          <div className="max-w-3xl space-y-2">
            <p className="font-heading text-sm font-bold tracking-tight text-[#1D2B4B]">
              Little City Life
            </p>
            <p className="text-[13px] leading-relaxed text-[#6B6578]">
              Little City Life lists programs for informational purposes only.
              We do our best to keep listings accurate, but schedules, prices,
              and availability are set by each organization and may change.
              Please confirm all details directly with the program provider.
              Little City Life is not affiliated with the programs listed unless
              noted.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-[#E8E1D5]/80 pt-5 text-xs text-[#6B6578]/90 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Little City Life. All rights reserved.
          </p>
          {ORGANIZATION_PAGES_ENABLED && (
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-4 font-semibold text-[#5A5466]"
            >
              <Link
                href="/#programs"
                className="transition-colors hover:text-[#1D2B4B] hover:underline underline-offset-4"
              >
                Programs
              </Link>
              <Link
                href="/organizations"
                className="transition-colors hover:text-[#1D2B4B] hover:underline underline-offset-4"
              >
                Organizations
              </Link>
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}

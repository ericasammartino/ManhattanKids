import { ArrowUpRight, MessageSquare } from "lucide-react";
import { FEEDBACK_FORM_URL } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[#E6DFD4] bg-[#FAF7F2]/85 text-[#6B6578] md:mt-20">
      <div className="mx-auto max-w-6xl px-5 py-9 md:px-6 md:py-11">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between md:gap-10">
          <div className="max-w-2xl space-y-2">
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

          <div className="flex flex-col items-start gap-2 md:items-end md:text-right">
            <p className="text-xs font-medium text-[#6B6578]">
              Spot an update or have a suggestion?
            </p>
            <a
              href={FEEDBACK_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D8CFC2] bg-white px-4 py-2 text-[13px] font-semibold text-[#1D2B4B] shadow-[0_1px_2px_rgba(29,43,75,0.05)] transition-colors hover:border-[#1D2B4B]/40 hover:bg-[#FDFBF7]"
            >
              <MessageSquare
                className="h-3.5 w-3.5 text-[#6B6578]"
                aria-hidden
              />
              <span>Share feedback</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-[#6B6578]"
                aria-hidden
              />
            </a>
          </div>
        </div>

        <div className="mt-7 border-t border-[#E6DFD4]/80 pt-5 text-xs text-[#6B6578]/90">
          <p>
            © {new Date().getFullYear()} Little City Life. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import {
  BookOpen,
  Compass,
  LayoutGrid,
  Palette,
  Bot,
  Volleyball,
} from "lucide-react";

type Props = {
  /** Where interest links should open. Defaults to homepage afterschool browse. */
  resultsPath?: string;
};

const INTERESTS = [
  {
    label: "Arts & Creativity",
    category: "Arts & Creativity",
    Icon: Palette,
    bg: "#F4D5D4",
    border: "#EAAFB1",
    icon: "#964043",
  },
  {
    label: "Sports & Movement",
    category: "Sports & Movement",
    Icon: Volleyball,
    bg: "#FEF3C8",
    border: "#F5A92E",
    icon: "#885A13",
  },
  {
    label: "STEM",
    category: "STEM",
    Icon: Bot,
    bg: "#E8DBE4",
    border: "#B78FB9",
    icon: "#632668",
  },
  {
    label: "Play & Exploration",
    category: "Play & Exploration",
    Icon: Compass,
    bg: "#DFE8C9",
    border: "#89B346",
    icon: "#496421",
  },
  {
    label: "Learning & Enrichment",
    category: "Learning & Enrichment",
    Icon: BookOpen,
    bg: "#FEE0CC",
    border: "#FFC7A4",
    icon: "#973600",
  },
  {
    label: "Explore All",
    category: null,
    Icon: LayoutGrid,
    bg: "#D5EFE8",
    border: "#75BFC4",
    icon: "#216B61",
  },
] as const;

export default function InterestOrbs({ resultsPath = "/" }: Props) {
  return (
    <div className="mx-auto flex max-w-4xl flex-wrap items-start justify-center gap-x-8 gap-y-7 sm:gap-x-10 md:gap-x-12">
      {INTERESTS.map(({ label, category, Icon, bg, border, icon }, i) => {
        const href = category
          ? `${resultsPath}?category=${encodeURIComponent(category)}&neighborhood=all`
          : `${resultsPath}?neighborhood=all`;
        return (
          <Link
            key={label}
            href={href}
            className="interest-orb group flex w-[96px] flex-col items-center gap-2.5 animate-soft-pop sm:w-[104px]"
            style={{ animationDelay: `${80 + i * 40}ms` }}
          >
            <span
              className="interest-orb-circle flex h-[76px] w-[76px] items-center justify-center rounded-full border-[2.5px]"
              style={{ background: bg, borderColor: border }}
            >
              <Icon
                className="h-7 w-7"
                strokeWidth={1.75}
                style={{ color: icon }}
              />
            </span>
            <span className="text-center text-[11px] font-semibold leading-tight text-foreground">
              {label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

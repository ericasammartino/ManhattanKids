export type RailSeeAllVariant =
  | "this-week"
  | "afterschool"
  | "summer-camps"
  | "holiday-camps"
  | "places"
  | "classes";

export type RailSeeAllTile = {
  src: string;
  bg: string;
};

export type RailSeeAllConfig = {
  title: string;
  tiles: RailSeeAllTile[];
  countLabel: (count: number, dayLabel?: string) => string;
};

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

/** Pastel 2×3 tile sets using existing shortcut and hand-drawn icons. */
export const RAIL_SEE_ALL: Record<RailSeeAllVariant, RailSeeAllConfig> = {
  "this-week": {
    title: "See all this week",
    tiles: [
      { src: "/icons/shortcut-this-weekend.png", bg: "#FEE2CF" },
      { src: "/icons/ui/clock.png", bg: "#FEF3C8" },
      { src: "/icons/ui/ticket.png", bg: "#F4D5D4" },
      { src: "/icons/ui/sun.png", bg: "#DDF8E6" },
      { src: "/icons/ui/cake.png", bg: "#FDD8E3" },
      { src: "/icons/ui/smiley.png", bg: "#D5EFE8" },
    ],
    countLabel: (count, dayLabel) => {
      const noun = plural(count, "listing", "listings");
      return dayLabel
        ? `${count} ${noun} on ${dayLabel}`
        : `${count} ${noun} this week`;
    },
  },
  afterschool: {
    title: "See all afterschool",
    tiles: [
      { src: "/icons/shortcut-afterschool.png", bg: "#DCEDEB" },
      { src: "/icons/ui/clock.png", bg: "#FEF3C8" },
      { src: "/icons/ui/clipboard.png", bg: "#FEE0CC" },
      { src: "/icons/ui/person.png", bg: "#D5EFE8" },
      { src: "/icons/ui/wand.png", bg: "#F4D5D4" },
      { src: "/icons/ui/star.png", bg: "#E8DBE4" },
    ],
    countLabel: (count) =>
      `${count} afterschool ${plural(count, "program", "programs")} on the UWS`,
  },
  "summer-camps": {
    title: "See all summer camps",
    tiles: [
      { src: "/icons/shortcut-summer-camps.png", bg: "#DDF8E6" },
      { src: "/icons/ui/sun.png", bg: "#FEF3C8" },
      { src: "/icons/ui/flag.png", bg: "#FEE2CF" },
      { src: "/icons/ui/smiley.png", bg: "#D5EFE8" },
      { src: "/icons/ui/wand.png", bg: "#F4D5D4" },
      { src: "/icons/ui/star.png", bg: "#FFEEAE" },
    ],
    countLabel: (count) =>
      `${count} summer ${plural(count, "camp", "camps")} on the UWS`,
  },
  "holiday-camps": {
    title: "See all break camps",
    tiles: [
      { src: "/icons/shortcut-holiday-camps.png", bg: "#E8DBE4" },
      { src: "/icons/ui/cake.png", bg: "#FDD8E3" },
      { src: "/icons/ui/clipboard.png", bg: "#FEE0CC" },
      { src: "/icons/ui/wand.png", bg: "#F4D5D4" },
      { src: "/icons/ui/ticket.png", bg: "#FEE2CF" },
      { src: "/icons/ui/smiley.png", bg: "#DCEDEB" },
    ],
    countLabel: (count) =>
      `${count} break ${plural(count, "camp", "camps")} on the UWS`,
  },
  places: {
    title: "See all places",
    tiles: [
      { src: "/icons/shortcut-places.png", bg: "#F4D5D4" },
      { src: "/icons/ui/pin.png", bg: "#FEE2CF" },
      { src: "/icons/ui/building.png", bg: "#D6E8E8" },
      { src: "/icons/ui/arch.png", bg: "#E9DEDD" },
      { src: "/icons/ui/sun.png", bg: "#DDF8E6" },
      { src: "/icons/ui/ticket.png", bg: "#FEF3C8" },
    ],
    countLabel: (count) =>
      `${count} ${plural(count, "place", "places")} on the UWS`,
  },
  classes: {
    title: "See all classes",
    tiles: [
      { src: "/icons/shortcut-afterschool.png", bg: "#FEE0CC" },
      { src: "/icons/ui/wand.png", bg: "#F4D5D4" },
      { src: "/icons/ui/speech-bubble.png", bg: "#D6E8E8" },
      { src: "/icons/ui/person.png", bg: "#D5EFE8" },
      { src: "/icons/ui/clipboard.png", bg: "#E8DBE4" },
      { src: "/icons/ui/star.png", bg: "#FEF3C8" },
    ],
    countLabel: (count) =>
      `${count} class ${plural(count, "studio", "studios")} on the UWS`,
  },
};

export type RailSeeAllVariant =
  | "this-week"
  | "afterschool"
  | "summer-camps"
  | "holiday-camps"
  | "places"
  | "classes";

export type RailSeeAllConfig = {
  title: string;
  /** Existing shortcut or site icon for this rail's See all card. */
  iconSrc: string;
  countLabel: (count: number, dayLabel?: string) => string;
};

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

export const RAIL_SEE_ALL: Record<RailSeeAllVariant, RailSeeAllConfig> = {
  "this-week": {
    title: "See all this week",
    iconSrc: "/icons/shortcut-this-weekend.png",
    countLabel: (count, dayLabel) => {
      const noun = plural(count, "listing", "listings");
      return dayLabel
        ? `${count} ${noun} on ${dayLabel}`
        : `${count} ${noun} this week`;
    },
  },
  afterschool: {
    title: "See all afterschool activities",
    iconSrc: "/icons/shortcut-afterschool.png",
    countLabel: (count) =>
      `${count} afterschool ${plural(count, "program", "programs")} on the UWS`,
  },
  "summer-camps": {
    title: "See all summer camps",
    iconSrc: "/icons/shortcut-summer-camps.png",
    countLabel: (count) =>
      `${count} summer ${plural(count, "camp", "camps")} on the UWS`,
  },
  "holiday-camps": {
    title: "See all school spring break camps",
    iconSrc: "/icons/shortcut-holiday-camps.png",
    countLabel: (count) =>
      `${count} spring break ${plural(count, "camp", "camps")} on the UWS`,
  },
  places: {
    title: "See all places to visit",
    iconSrc: "/icons/shortcut-places.png",
    countLabel: (count) =>
      `${count} ${plural(count, "place", "places")} on the UWS`,
  },
  classes: {
    title: "See all classes",
    iconSrc: "/icons/ui/wand.png",
    countLabel: (count) =>
      `${count} ${plural(count, "class", "classes")} on the UWS`,
  },
};

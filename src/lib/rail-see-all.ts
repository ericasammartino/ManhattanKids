export type RailSeeAllVariant =
  | "this-week"
  | "afterschool"
  | "summer-camps"
  | "holiday-camps"
  | "places"
  | "classes";

export type RailSeeAllConfig = {
  title: string;
  countLabel: (count: number, dayLabel?: string) => string;
};

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

export const RAIL_SEE_ALL: Record<RailSeeAllVariant, RailSeeAllConfig> = {
  "this-week": {
    title: "See all this week",
    countLabel: (count, dayLabel) => {
      const noun = plural(count, "listing", "listings");
      return dayLabel
        ? `${count} ${noun} on ${dayLabel}`
        : `${count} ${noun} this week`;
    },
  },
  afterschool: {
    title: "See all afterschool",
    countLabel: (count) =>
      `${count} afterschool ${plural(count, "program", "programs")} on the UWS`,
  },
  "summer-camps": {
    title: "See all summer camps",
    countLabel: (count) =>
      `${count} summer ${plural(count, "camp", "camps")} on the UWS`,
  },
  "holiday-camps": {
    title: "See all break camps",
    countLabel: (count) =>
      `${count} break ${plural(count, "camp", "camps")} on the UWS`,
  },
  places: {
    title: "See all places",
    countLabel: (count) =>
      `${count} ${plural(count, "place", "places")} on the UWS`,
  },
  classes: {
    title: "See all classes",
    countLabel: (count) =>
      `${count} class ${plural(count, "studio", "studios")} on the UWS`,
  },
};

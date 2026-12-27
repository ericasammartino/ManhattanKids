import { STATIC_ASSET_SRC } from "@/lib/generated-static-assets";

export type HandDrawnIconName =
  | "arch"
  | "arrow-left"
  | "arrow-right"
  | "building"
  | "cake"
  | "calendar"
  | "cash"
  | "check"
  | "clipboard"
  | "clock"
  | "crown"
  | "external-link"
  | "flag"
  | "link"
  | "mail"
  | "person"
  | "phone"
  | "pin"
  | "question"
  | "search"
  | "share"
  | "smiley"
  | "speech-bubble"
  | "star"
  | "sun"
  | "ticket"
  | "wand";

export function venueTypeIconName(
  setting?: string | null,
  venueType?: string | null
): HandDrawnIconName {
  const s = (setting ?? "").trim().toLowerCase();
  if (s === "outdoor" || s === "outdoors") return "sun";
  if (s === "indoor" || s === "indoors") return "building";
  const v = (venueType ?? "").trim().toLowerCase();
  if (
    v.includes("park") ||
    v.includes("playground") ||
    v.includes("garden") ||
    v.includes("outdoor")
  ) {
    return "sun";
  }
  return "building";
}

export default function HandDrawnIcon({
  name,
  className = "h-4 w-4",
  alt = "",
  inverted = false,
}: {
  name: HandDrawnIconName;
  className?: string;
  alt?: string;
  inverted?: boolean;
}) {
  const publicPath = `/icons/ui/${name}.png`;
  const src = STATIC_ASSET_SRC[publicPath] ?? publicPath;

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === "" ? true : undefined}
      className={`shrink-0 object-contain ${inverted ? "brightness-0 invert" : ""} ${className}`}
      decoding="async"
    />
  );
}

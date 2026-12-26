import { STATIC_ASSET_SRC } from "@/lib/generated-static-assets";

export type HandDrawnIconName =
  | "arch"
  | "arrow-left"
  | "arrow-right"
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
  | "ticket"
  | "wand";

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

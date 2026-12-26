import { STATIC_ASSET_SRC } from "@/lib/generated-static-assets";

export type HandDrawnIconName =
  | "arch"
  | "arrow-right"
  | "cake"
  | "calendar"
  | "check"
  | "clipboard"
  | "crown"
  | "flag"
  | "link"
  | "mail"
  | "person"
  | "phone"
  | "pin"
  | "question"
  | "search"
  | "smiley"
  | "speech-bubble"
  | "star"
  | "ticket"
  | "wand";

export default function HandDrawnIcon({
  name,
  className = "h-4 w-4",
  alt = "",
}: {
  name: HandDrawnIconName;
  className?: string;
  alt?: string;
}) {
  const publicPath = `/icons/ui/${name}.png`;
  const src = STATIC_ASSET_SRC[publicPath] ?? publicPath;

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === "" ? true : undefined}
      className={`shrink-0 object-contain ${className}`}
      decoding="async"
    />
  );
}

import HandDrawnIcon from "@/components/HandDrawnIcon";

type Props = {
  mapSrc: string;
};

/** Static mobile hero map. Interactive map filtering is deferred. */
export default function MobileHeroMap({ mapSrc }: Props) {
  return (
    <div className="md:hidden">
      <div
        style={{ animationDelay: "80ms" }}
        className="animate-soft-pop sketch-card relative block h-[5.75rem] w-full overflow-hidden bg-[#F3ECE0]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mapSrc}
          alt="Watercolor map of the Upper West Side"
          className="absolute inset-0 h-full w-full object-cover object-[50%_46%]"
          decoding="async"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#292336]/22 via-transparent to-transparent"
          aria-hidden
        />
        <div className="relative z-[2] flex h-full items-end p-2.5">
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[#EAE1D4]/90 bg-[#FEFDFB]/95 px-2.5 py-1 text-[11.5px] font-bold text-[#292336] shadow-[0_2px_8px_rgba(41,35,54,0.1)] backdrop-blur-[2px]">
            <HandDrawnIcon name="pin" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Upper West Side · 59th–110th</span>
          </span>
        </div>
      </div>
    </div>
  );
}

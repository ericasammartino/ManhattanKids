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
      </div>
    </div>
  );
}

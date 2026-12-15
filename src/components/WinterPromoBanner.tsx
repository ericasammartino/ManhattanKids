import Link from "next/link";

/**
 * Seasonal CTA strip for holiday happenings + camps (mockup footer banner).
 * Uses a soft winter atmosphere so we don't ship a stock photo asset.
 */
export default function WinterPromoBanner() {
  return (
    <section
      className="mx-auto max-w-6xl px-5 md:px-6"
      aria-labelledby="winter-promo-heading"
    >
      <div className="relative overflow-hidden rounded-[1.75rem] border border-[#D6E3EF] bg-[linear-gradient(135deg,#E8F1F8_0%,#F4F7FB_45%,#EEF2F6_100%)] px-6 py-10 sm:px-10 sm:py-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 12% 18%, rgba(255,255,255,0.95) 0 2px, transparent 3px), radial-gradient(circle at 78% 30%, rgba(255,255,255,0.85) 0 1.5px, transparent 2.5px), radial-gradient(circle at 42% 72%, rgba(255,255,255,0.9) 0 2px, transparent 3px), radial-gradient(circle at 88% 78%, rgba(255,255,255,0.75) 0 1.5px, transparent 2.5px)",
            backgroundSize: "180px 140px",
          }}
          aria-hidden
        />
        <div className="relative max-w-xl">
          <h2
            id="winter-promo-heading"
            className="font-heading text-[1.85rem] font-extrabold tracking-tight text-[#1D2B4B] sm:text-[2.15rem]"
          >
            Winter on the Upper West Side
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#5A5466]">
            Holiday happenings and camps for school breaks — all nearby.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href="/activities?type=Event,Workshop,Performance&search=holiday&looking=activities"
              className="inline-flex items-center justify-center rounded-full bg-[#1D2B4B] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#273A63]"
            >
              Holiday Happenings
            </Link>
            <Link
              href="/activities?type=Holiday%20Camp&looking=activities"
              className="inline-flex items-center justify-center rounded-full bg-[#E67E22] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#D96F14]"
            >
              Holiday Camps
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

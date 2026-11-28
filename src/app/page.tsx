import Image from "next/image";
import { Suspense } from "react";
import { getAfterschoolPrograms } from "@/lib/data";
import { resolveActivityFilters } from "@/lib/activity-filters";
import HeroSearch from "@/components/HeroSearch";
import FilterProgramsPanel from "@/components/FilterProgramsPanel";
import ActivitiesClient from "./activities/ActivitiesClient";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const programs = getAfterschoolPrograms();
  const initialFilters = resolveActivityFilters(params, {
    defaultType: "Afterschool Program",
    defaultNeighborhood: "all",
  });

  return (
    <div>
      <section className="mx-auto max-w-6xl px-5 pb-8 pt-7 md:px-6 md:pb-12 md:pt-14">
        <div className="grid grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] items-center gap-x-4 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:grid-rows-[1fr_auto_auto_auto_1fr] md:gap-x-12 md:gap-y-0">
          <div className="animate-fade-up col-span-2 md:col-span-1 md:col-start-1 md:row-start-2">
            <p className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.14em] text-[#E67E22] md:mb-3 md:text-[13px]">
              Upper West Side
            </p>
            <h1 className="text-[clamp(2.05rem,9vw,2.45rem)] font-extrabold leading-[1.08] tracking-tight text-[#1D2B4B] md:max-w-[18ch] md:text-[3.1rem]">
              Find Their Next Favorite Afterschool Activity.
            </h1>
          </div>

          <p className="animate-fade-up col-start-1 row-start-2 mt-5 text-[15px] leading-[1.52] text-muted md:col-start-1 md:row-start-3 md:mt-4 md:max-w-lg md:text-base md:leading-relaxed">
            Discover afterschool classes and programs on the Upper West Side.
            From sports and STEM to art, music, and everything in between.
          </p>

          <div className="animate-fade-up col-span-2 row-start-3 mt-6 md:col-span-1 md:col-start-1 md:row-start-4 md:mt-7">
            <Suspense fallback={null}>
              <HeroSearch resultsPath="/" />
            </Suspense>
          </div>

          <div
            className="animate-soft-pop relative col-start-2 row-start-2 mt-5 aspect-square w-full max-w-[220px] justify-self-end overflow-hidden rounded-2xl shadow-[0_2px_12px_rgba(29,43,75,0.08)] md:col-start-2 md:row-start-1 md:row-span-5 md:mx-0 md:mt-0 md:aspect-[4/3] md:max-w-none md:justify-self-auto md:self-center md:shadow-none"
            style={{ animationDelay: "120ms" }}
          >
            <Image
              src="/uws-map.jpg"
              alt="Watercolor map of the Upper West Side"
              fill
              priority
              className="object-cover"
              sizes="(max-width: 767px) 46vw, 480px"
            />
          </div>
        </div>
      </section>

      <div className="hidden md:block md:pb-6">
        <Suspense fallback={null}>
          <FilterProgramsPanel resultsPath="/" />
        </Suspense>
      </div>

      <div id="programs" className="scroll-mt-20">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-8 text-muted">
              Loading afterschool programs…
            </div>
          }
        >
          <ActivitiesClient
            activities={programs}
            title="Afterschool Programs"
            defaultType="Afterschool Program"
            defaultNeighborhood="all"
            emptyLabel="programs on the Upper West Side"
            groupedCards
            initialFilters={initialFilters}
            showCategoryPills
          />
        </Suspense>
      </div>
    </div>
  );
}

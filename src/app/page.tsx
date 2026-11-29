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
      <section className="mx-auto max-w-6xl px-5 pb-5 pt-5 md:px-6 md:pb-10 md:pt-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:grid-rows-[1fr_auto_auto_auto_1fr] md:items-center md:gap-x-10 md:gap-y-0">
          <div className="animate-fade-up md:col-start-1 md:row-start-2">
            <p className="mb-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#E67E22] md:mb-2.5 md:text-[13px]">
              Upper West Side
            </p>
            <h1 className="text-[clamp(1.72rem,7.2vw,2.15rem)] font-extrabold leading-[1.1] tracking-tight text-[#1D2B4B] md:max-w-[20ch] md:text-[2.7rem] lg:text-[2.95rem]">
              Find afterschool classes on the Upper West Side.
            </h1>
          </div>

          <p className="animate-fade-up mt-3 text-[15px] leading-[1.5] text-muted md:col-start-1 md:row-start-3 md:mt-3.5 md:max-w-lg md:text-base md:leading-relaxed">
            Filter by age, day, and neighborhood to find programs that fit your
            family’s schedule.
          </p>

          <div className="animate-fade-up mt-4 md:col-start-1 md:row-start-4 md:mt-6">
            <Suspense fallback={null}>
              <HeroSearch resultsPath="/" />
            </Suspense>
          </div>

          <div
            className="animate-soft-pop relative hidden overflow-hidden rounded-2xl md:col-start-2 md:row-start-1 md:row-span-5 md:block md:aspect-[4/3] md:w-full md:max-w-[360px] md:justify-self-end md:self-center lg:max-w-[380px]"
            style={{ animationDelay: "120ms" }}
          >
            <Image
              src="/uws-map.jpg"
              alt="Watercolor map of the Upper West Side"
              fill
              priority
              className="object-cover"
              sizes="(min-width: 1024px) 380px, 360px"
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

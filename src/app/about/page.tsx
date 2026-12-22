import type { Metadata } from "next";
import Link from "next/link";
import { FEEDBACK_FORM_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "About | Little City Life",
  description:
    "Little City Life is made by an Upper West Side mom who wanted one place to find neighborhood activities by age, day, and time.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-12 pt-8 md:px-6 md:pt-12">
      <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#B86E08] sm:text-xs">
        About
      </p>
      <h1 className="mt-2 font-heading text-3xl font-extrabold leading-[1.1] tracking-tight text-[#1D2B4B] sm:text-4xl">
        Made by an Upper West Side mom
      </h1>
      <p className="mt-4 text-[17px] leading-relaxed text-[#292336]/80">
        Made by an Upper West Side mom who loves how much there is to do here,
        and was overwhelmed trying to keep track of it all.{" "}
        <a
          href="#my-story"
          className="font-semibold text-[#1D2B4B] underline decoration-[#F6B346] underline-offset-4 hover:text-[#B85B2D]"
        >
          Read my story
        </a>
      </p>

      <section id="my-story" className="mt-10 scroll-mt-24 space-y-4">
        <h2 className="font-heading text-2xl font-extrabold tracking-tight text-[#1D2B4B]">
          My story
        </h2>
        <div className="space-y-4 text-[16px] leading-relaxed text-[#292336]/80">
          <p>Hi, I&apos;m Erica, an Upper West Side mom.</p>
          <p>
            When my son was a baby, his nap times changed constantly. Every time
            they did, I had to figure out all over again which classes we could
            actually make. I also completely missed some of the free baby and
            newborn activities, simply because I didn&apos;t know about them.
          </p>
          <p>
            Now he&apos;s in elementary school, and the naps have been replaced
            by after-school programs and summer camps. There are more options
            than I can keep track of.
          </p>
          <p>
            We&apos;re lucky to live in a neighborhood with so much for kids to
            do. Finding it shouldn&apos;t be this hard.
          </p>
          <p>
            So I made Little City Life: one place to search Upper West Side
            activities by age, day, and time, whether you have a newborn and an
            hour between naps or a second grader who needs somewhere to be at
            3pm.
          </p>
          <p>
            I update the site regularly, so what you see here should match
            what&apos;s actually happening. Schedules can still change at the
            last minute, so check with the organizer before you head out.
          </p>
          <p>
            I&apos;m still building it, and I&apos;d love your help. If something
            is missing, wrong, or would make your life easier,{" "}
            <a
              href={FEEDBACK_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#1D2B4B] underline decoration-[#F6B346] underline-offset-4 hover:text-[#B85B2D]"
            >
              tell me
            </a>
            .
          </p>
          <p className="font-heading text-lg font-extrabold text-[#1D2B4B]">
            Erica
          </p>
        </div>
      </section>

      <p className="mt-10 text-sm text-[#5A5466]">
        <Link
          href="/"
          className="font-semibold text-[#1D2B4B] underline underline-offset-4 hover:text-[#B85B2D]"
        >
          Back to search
        </Link>
      </p>
    </div>
  );
}

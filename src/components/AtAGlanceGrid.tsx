import HandDrawnIcon, {
  type HandDrawnIconName,
} from "@/components/HandDrawnIcon";

export type AtAGlanceFact = {
  id: string;
  label: string;
  value: string;
  hint?: string | null;
  icon: HandDrawnIconName;
  wash: string;
};

function GlanceCard({ fact }: { fact: AtAGlanceFact }) {
  return (
    <div className="flex h-full items-center gap-3 rounded-2xl border border-[#EAE1D4]/70 bg-white px-3 py-3 sm:px-3.5">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: fact.wash }}
      >
        <HandDrawnIcon name={fact.icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#6B6578]">
          {fact.label}
        </div>
        <div className="text-[15px] font-bold leading-snug text-[#292336]">
          {fact.value}
        </div>
        {fact.hint ? (
          <div className="mt-0.5 text-[12px] leading-snug text-[#6B6578]">
            {fact.hint}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Mobile matches the At a glance mock: Ages and Cost side by side,
 * then each remaining fact full width. Desktop keeps a card row.
 */
export default function AtAGlanceGrid({ facts }: { facts: AtAGlanceFact[] }) {
  const pair = facts.slice(0, 2);
  const rest = facts.slice(2);

  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 md:hidden">
        {pair.map((fact) => (
          <div
            key={fact.id}
            className={pair.length === 1 ? "col-span-2" : undefined}
          >
            <GlanceCard fact={fact} />
          </div>
        ))}
        {rest.map((fact) => (
          <div key={fact.id} className="col-span-2">
            <GlanceCard fact={fact} />
          </div>
        ))}
      </div>
      <div className="hidden gap-3.5 md:grid md:grid-cols-2 lg:grid-cols-4">
        {facts.map((fact) => (
          <GlanceCard key={fact.id} fact={fact} />
        ))}
      </div>
    </>
  );
}

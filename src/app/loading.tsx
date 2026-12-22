export default function Loading() {
  return (
    <div
      className="mx-auto max-w-6xl px-5 py-10 md:px-6"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      <div className="h-3 w-28 animate-pulse rounded-full bg-[#E8E1D5]" />
      <div className="mt-4 h-10 w-2/3 max-w-md animate-pulse rounded-xl bg-[#EFE9DF]" />
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-40 animate-pulse rounded-2xl bg-[#F3EEE6]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#F3EEE6]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#F3EEE6]" />
      </div>
    </div>
  );
}

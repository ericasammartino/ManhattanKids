type Props = {
  category: string;
  className?: string;
};

/** Soft category drawing for activity headers when the listing has no photo. */
export default function ActivityCategoryArt({ category, className }: Props) {
  const key = category.toLowerCase();
  return (
    <svg
      viewBox="0 0 340 250"
      className={className}
      aria-hidden
      focusable="false"
    >
      {key.includes("museum") ? (
        <MuseumArt />
      ) : key.includes("performing") || key.includes("dance") ? (
        <DanceArt />
      ) : key.includes("art") ? (
        <ArtArt />
      ) : key.includes("sport") || key.includes("movement") ? (
        <SportArt />
      ) : key.includes("stem") || key.includes("science") ? (
        <StemArt />
      ) : key.includes("play") ? (
        <PlayArt />
      ) : (
        <DefaultArt />
      )}
    </svg>
  );
}

function MuseumArt() {
  return (
    <>
      <circle cx="286" cy="42" r="16" fill="#F6D56A" />
      <path
        d="M48 54l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z"
        fill="#fff"
      />
      <circle cx="128" cy="108" r="42" fill="#fff" />
      <circle
        cx="128"
        cy="108"
        r="30"
        fill="none"
        stroke="#1D2B4B"
        strokeWidth="8"
      />
      <path
        d="M150 130l36 38"
        stroke="#1D2B4B"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M214 168c0-26 20-46 46-46 8 18 4 40-10 52-12 10-28 10-36-6z"
        fill="#E7C3A1"
      />
      <path
        d="M226 150c8 6 18 6 28 0"
        fill="none"
        stroke="#8A5A32"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M232 138v22M248 136v24"
        stroke="#8A5A32"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="78" cy="176" r="16" fill="#F6D56A" />
      <circle cx="108" cy="186" r="10" fill="#fff" />
      <circle cx="292" cy="188" r="12" fill="#D9C7EF" />
    </>
  );
}

function DanceArt() {
  return (
    <>
      <circle cx="62" cy="48" r="14" fill="#F6D56A" />
      <circle cx="286" cy="58" r="8" fill="#fff" />
      <path
        d="M92 168c18-8 28-28 28-48 0-16 10-28 24-28 8 18 4 34-6 46"
        fill="none"
        stroke="#1D2B4B"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M168 92c22 8 34 28 30 50"
        fill="none"
        stroke="#1D2B4B"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <ellipse cx="118" cy="176" rx="28" ry="12" fill="#8A3A6A" />
      <ellipse cx="176" cy="168" rx="26" ry="11" fill="#8A3A6A" />
      <circle cx="104" cy="176" r="4" fill="#F6D56A" />
      <circle cx="164" cy="168" r="4" fill="#F6D56A" />
      <path
        d="M214 78c16 0 28 12 28 28v18h-56v-18c0-16 12-28 28-28z"
        fill="#F7B7CF"
      />
      <rect x="206" y="124" width="16" height="46" rx="6" fill="#1D2B4B" />
      <path
        d="M248 86v52"
        stroke="#1D2B4B"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="248" cy="78" r="8" fill="#F6D56A" />
    </>
  );
}

function ArtArt() {
  return (
    <>
      <circle cx="250" cy="58" r="18" fill="#F6D56A" />
      <ellipse cx="150" cy="168" rx="78" ry="22" fill="#F7C7A8" />
      <path
        d="M92 150c8-48 108-48 116 0"
        fill="#F4A7C3"
        stroke="#1D2B4B"
        strokeWidth="6"
      />
      <path
        d="M118 118c10-22 54-22 64 0"
        fill="none"
        stroke="#1D2B4B"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="86" cy="78" r="10" fill="#fff" />
      <circle cx="214" cy="92" r="7" fill="#fff" />
    </>
  );
}

function SportArt() {
  return (
    <>
      <circle cx="170" cy="124" r="62" fill="#fff" />
      <circle
        cx="170"
        cy="124"
        r="62"
        fill="none"
        stroke="#1D2B4B"
        strokeWidth="7"
      />
      <path
        d="M170 62v124M108 124h124M128 82c28 18 56 18 84 0M128 166c28-18 56-18 84 0"
        fill="none"
        stroke="#1D2B4B"
        strokeWidth="5"
      />
      <circle cx="72" cy="58" r="12" fill="#F6D56A" />
    </>
  );
}

function StemArt() {
  return (
    <>
      <rect x="118" y="58" width="104" height="132" rx="16" fill="#fff" />
      <rect
        x="118"
        y="58"
        width="104"
        height="132"
        rx="16"
        fill="none"
        stroke="#1D2B4B"
        strokeWidth="7"
      />
      <path
        d="M142 96h56M142 124h40M142 152h48"
        stroke="#6B4C8A"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="248" cy="72" r="14" fill="#F6D56A" />
      <circle cx="86" cy="168" r="16" fill="#D9C7EF" />
    </>
  );
}

function PlayArt() {
  return (
    <>
      <circle cx="118" cy="132" r="46" fill="#F6D56A" />
      <circle cx="214" cy="118" r="38" fill="#fff" />
      <circle cx="168" cy="176" r="28" fill="#B7D98A" />
      <circle cx="78" cy="64" r="12" fill="#fff" />
      <circle cx="262" cy="72" r="10" fill="#F6D56A" />
    </>
  );
}

function DefaultArt() {
  return (
    <>
      <circle cx="170" cy="118" r="54" fill="#fff" />
      <path
        d="M170 78l12 28 30 4-22 20 6 30-26-16-26 16 6-30-22-20 30-4z"
        fill="#F6D56A"
        stroke="#1D2B4B"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="78" cy="62" r="12" fill="#fff" />
      <circle cx="262" cy="176" r="14" fill="#D9C7EF" />
    </>
  );
}

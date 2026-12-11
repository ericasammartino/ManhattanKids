import { Star } from "lucide-react";

type Props = {
  value: number;
  size?: "xs" | "sm" | "md";
  className?: string;
};

const SIZE_CLASS = {
  xs: "h-3 w-3",
  sm: "h-3.5 w-3.5",
  md: "h-5 w-5",
} as const;

/** Display-only 1–5 star row (supports fractional fill via rounded value). */
export default function RatingStars({
  value,
  size = "sm",
  className = "",
}: Props) {
  const rounded = Math.max(0, Math.min(5, Math.round(value)));
  const iconClass = SIZE_CLASS[size];

  return (
    <div
      className={`inline-flex items-center gap-0.5 ${className}`.trim()}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= rounded;
        return (
          <Star
            key={star}
            className={`${iconClass} ${
              filled ? "fill-[#F6B346] text-[#F6B346]" : "text-[#E0D7C8]"
            }`}
            aria-hidden
          />
        );
      })}
    </div>
  );
}

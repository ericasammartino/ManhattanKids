import BackNavLink from "@/components/BackNavLink";
import HandDrawnIcon from "@/components/HandDrawnIcon";

type Props = {
  href?: string;
  className?: string;
};

/** Visible Back control that returns to the previous in-app page. */
export default function PageBackLink({
  href = "/",
  className = "",
}: Props) {
  return (
    <BackNavLink
      href={href}
      className={`inline-flex items-center gap-1.5 text-sm font-bold text-[#1D2B4B] transition-colors hover:text-[#B85B2D] ${className}`}
    >
      <HandDrawnIcon name="arrow-left" className="h-4 w-4 shrink-0" />
      Back
    </BackNavLink>
  );
}

export interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  theme?: "light" | "dark";
  badge?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    text: "text-[17px]",
    dot: "ml-1 size-1.5",
    badge: "ml-2 px-1.5 py-0.5 text-[9.5px]",
  },
  md: {
    text: "text-xl sm:text-2xl",
    dot: "ml-1 size-2",
    badge: "ml-2 px-2 py-0.5 text-[10px]",
  },
  lg: {
    text: "text-2xl sm:text-3xl",
    dot: "ml-1 size-2",
    badge: "ml-2 px-2 py-0.5 text-[10.5px]",
  },
} as const;

export default function BrandLogo({
  size = "md",
  theme = "light",
  badge,
  className = "",
}: BrandLogoProps) {
  const s = SIZE_MAP[size];
  const textColor = theme === "dark" ? "text-[#FAF8F5]" : "text-[#2B211A]";
  const dotColor = theme === "dark" ? "bg-[#C5A572]" : "bg-[#9A7B4F]";
  const badgeColor =
    theme === "dark"
      ? "border border-white/15 bg-white/10 text-[#E6C99B]"
      : "border border-[#E4DDD0] bg-[#EAE3D7] text-[#5C432C]";

  return (
    <span className={`inline-flex items-center ${className}`}>
      <span className={`font-display font-bold tracking-[-0.04em] ${s.text} ${textColor}`}>
        SUPERKOST
      </span>
      <span className={`rounded-full ${s.dot} ${dotColor}`} />
      {badge && (
        <span
          className={`rounded-md font-bold uppercase tracking-wider ${s.badge} ${badgeColor}`}
        >
          {badge}
        </span>
      )}
    </span>
  );
}

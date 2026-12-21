import Link from "next/link";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[0.7rem] bg-gradient-to-br from-indigo-500 via-primary to-violet-600 text-white shadow-[0_8px_20px_-8px_color-mix(in_oklch,var(--primary)_75%,transparent)] ring-1 ring-white/25",
        className,
      )}
    >
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgba(255,255,255,0.5),transparent_48%)]" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="relative size-[19px]"
      >
        <path
          d="M4 6.25c2.7-.7 5.4-.3 8 1.2 2.6-1.5 5.3-1.9 8-1.2v10.8c-2.7-.7-5.4-.3-8 1.2-2.6-1.5-5.3-1.9-8-1.2V6.25Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M12 7.45v10.8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.95)]" />
    </span>
  );
}

type BrandLogoProps = {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  onClick?: () => void;
};

export function BrandLogo({
  className,
  markClassName,
  wordmarkClassName,
  onClick,
}: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label="SHUNNO"
      onClick={onClick}
      className={cn(
        "group/brand flex shrink-0 items-center gap-2.5 rounded-xl font-sans outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <BrandMark
        className={cn(
          "transition-transform duration-300 ease-out group-hover/brand:-rotate-3 group-hover/brand:scale-[1.05]",
          markClassName,
        )}
      />
      <span
        className={cn(
          "text-[1.0625rem] leading-none font-semibold tracking-[0.16em] text-foreground",
          wordmarkClassName,
        )}
      >
        SHUNNO
      </span>
    </Link>
  );
}

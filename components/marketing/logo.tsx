import Link from "next/link";
import { cn } from "@/lib/cn";

/** Wordmark: "GAP" in the serif (PRD Q7 — placeholder until a logo is approved). */
export function Logo({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-baseline gap-1.5 rounded-sm", className)}>
      <span className={cn("font-serif text-2xl font-semibold tracking-tight", inverse ? "text-white" : "text-green")}>GAP</span>
      <span className={cn("text-[15px] font-medium tracking-[0.18em] uppercase", inverse ? "text-white/85" : "text-ink")}>
        {" "}
        Financial
      </span>
      <span className="sr-only"> home</span>
    </Link>
  );
}

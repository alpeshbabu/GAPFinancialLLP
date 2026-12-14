import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import logo from "@/public/images/gap-financial-logo.png";
import logoInverse from "@/public/images/gap-financial-logo-inverse.png";

/** GAP Financial tile logo. Use `inverse` on dark backgrounds (e.g. the footer). */
export function Logo({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex shrink-0 items-center rounded-sm", className)}>
      <Image
        src={inverse ? logoInverse : logo}
        alt="GAP Financial home"
        priority={!inverse}
        className="h-11 w-auto lg:h-12"
      />
    </Link>
  );
}

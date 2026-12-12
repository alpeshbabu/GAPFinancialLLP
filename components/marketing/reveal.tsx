"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Subtle fade/translate on scroll. Content is visible in the server HTML (no-JS, crawlers, LCP);
 * only elements that start below the fold are hidden after hydration, then revealed on intersect.
 * CSS disables the effect under prefers-reduced-motion.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"static" | "hidden" | "shown">("static");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState((s) => (s === "hidden" ? "shown" : s));
          if (entry.intersectionRatio > 0) io.disconnect();
        } else {
          setState((s) => (s === "static" ? "hidden" : s));
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={state === "static" ? className : `reveal ${className ?? ""}`} data-visible={state === "shown"}>
      {children}
    </div>
  );
}

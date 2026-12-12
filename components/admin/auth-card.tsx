import type { ReactNode } from "react";
import { Logo } from "@/components/marketing/logo";

export function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-sand px-4">
      <div className="w-full max-w-sm rounded-[16px] border border-line bg-white p-8">
        <Logo />
        <h1 className="mt-6 text-2xl">{title}</h1>
        {intro && <p className="mt-1 text-sm text-slate">{intro}</p>}
        {children}
      </div>
    </main>
  );
}

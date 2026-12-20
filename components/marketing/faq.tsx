"use client";
import { Accordion } from "radix-ui";
import { ChevronDown } from "lucide-react";

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <Accordion.Root type="multiple" className="divide-y divide-line rounded-[12px] border border-line bg-white">
      {items.map((f, i) => (
        <Accordion.Item key={f.q} value={`q${i}`}>
          <Accordion.Header asChild>
            <h3 className="font-display">
              <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[16px] font-medium text-ink hover:text-green">
                {f.q}
                <ChevronDown className="size-5 shrink-0 text-slate transition-transform group-data-[state=open]:rotate-180" aria-hidden />
              </Accordion.Trigger>
            </h3>
          </Accordion.Header>
          <Accordion.Content className="px-5 pb-5 text-[15px] leading-relaxed text-slate">{f.a}</Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

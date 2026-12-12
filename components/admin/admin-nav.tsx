"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, Clock, FileText, Inbox, LayoutDashboard, KeyRound, LogOut, MessagesSquare, Settings, Users, UserRoundCog } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

type Item = { href: string; label: string; Icon: typeof Inbox; badge?: number; exact?: boolean };

export function AdminNav({ newInquiries, owner }: { newInquiries: number; owner: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const groups: { label?: string; items: Item[] }[] = [
    {
      items: [
        { href: "/admin", label: "Overview", Icon: LayoutDashboard, exact: true },
        { href: "/admin/bookings", label: "Bookings", Icon: CalendarDays },
        { href: "/admin/clients", label: "Clients", Icon: Users },
        { href: "/admin/inquiries", label: "Inquiries", Icon: Inbox, badge: newInquiries },
        { href: "/admin/communications", label: "Communications", Icon: MessagesSquare },
      ],
    },
    {
      label: "Website",
      items: [
        { href: "/admin/insights", label: "Insights", Icon: FileText },
        { href: "/admin/availability", label: "Hours & holidays", Icon: Clock },
        ...(owner ? [{ href: "/admin/settings", label: "Site settings", Icon: Settings }] : []),
      ],
    },
    {
      label: owner ? "Firm" : "You",
      items: [...(owner ? [{ href: "/admin/team", label: "Team", Icon: UserRoundCog }] : []), { href: "/admin/account", label: "My account", Icon: KeyRound }],
    },
  ];
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-6">
      {groups.map((g, gi) => (
        <div key={gi} className="flex gap-1 lg:flex-col">
          {g.label && <p className="hidden px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-[0.14em] text-slate lg:block">{g.label}</p>}
          {g.items.map(({ href, label, Icon, badge, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 whitespace-nowrap rounded-lg px-3 text-[15px]",
                  active ? "bg-sand font-medium text-ink" : "text-slate hover:bg-sand hover:text-ink",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
                {badge ? (
                  <Badge tone="green" className="ml-auto" aria-label={`${badge} new`}>
                    {badge} New
                  </Badge>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
      <button
        type="button"
        onClick={async () => {
          await authClient.signOut();
          router.push("/admin/sign-in");
          router.refresh();
        }}
        className="flex min-h-11 items-center gap-3 whitespace-nowrap rounded-lg px-3 text-left text-[15px] text-slate hover:bg-sand hover:text-ink lg:mt-6"
      >
        <LogOut className="size-4" aria-hidden />
        Sign out
      </button>
    </nav>
  );
}

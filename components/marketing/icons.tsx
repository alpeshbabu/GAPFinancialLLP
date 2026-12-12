import { BarChart3, BookOpen, Building2, Factory, FileText, HardHat, HeartPulse, Home, HandHeart, ShoppingBag, TrendingUp, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";

const SERVICE_ICONS: Record<string, LucideIcon> = {
  "book-open": BookOpen,
  users: Users,
  "bar-chart": BarChart3,
  "trending-up": TrendingUp,
  "file-text": FileText,
  building: Building2,
};

const INDUSTRY_ICONS: Record<string, LucideIcon> = {
  manufacturing: Factory,
  construction: HardHat,
  "real-estate": Home,
  "retail-ecommerce": ShoppingBag,
  "healthcare-practices": HeartPulse,
  nonprofit: HandHeart,
  hospitality: UtensilsCrossed,
};

export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const Icon = SERVICE_ICONS[name] ?? FileText;
  return <Icon className={className} aria-hidden />;
}

export function IndustryIcon({ slug, className }: { slug: string; className?: string }) {
  const Icon = INDUSTRY_ICONS[slug] ?? Building2;
  return <Icon className={className} aria-hidden />;
}

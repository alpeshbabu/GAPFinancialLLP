import Body from "@/content/legal/privacy.mdx";
import { LegalPage, legalMetadata } from "@/components/marketing/legal-page";

export const metadata = legalMetadata("privacy");

export default function Page() {
  return <LegalPage slug="privacy" Body={Body} />;
}

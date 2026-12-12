import Body from "@/content/legal/disclaimer.mdx";
import { LegalPage, legalMetadata } from "@/components/marketing/legal-page";

export const metadata = legalMetadata("disclaimer");

export default function Page() {
  return <LegalPage slug="disclaimer" Body={Body} />;
}

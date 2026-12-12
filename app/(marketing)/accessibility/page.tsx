import Body from "@/content/legal/accessibility.mdx";
import { LegalPage, legalMetadata } from "@/components/marketing/legal-page";

export const metadata = legalMetadata("accessibility");

export default function Page() {
  return <LegalPage slug="accessibility" Body={Body} />;
}

import type { Route } from "./+types/terms";
import { LegalDocument } from "../components/legal/legal-document";
import { TERMS } from "../i18n/legal/terms";

export const meta: Route.MetaFunction = () => [{ title: "Terms of use | What's around me?" }];

export default function TermsPage() {
  return <LegalDocument text={TERMS} />;
}

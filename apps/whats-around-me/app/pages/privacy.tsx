import type { Route } from "./+types/privacy";
import { LegalDocument } from "../components/legal/legal-document";
import { PRIVACY } from "../i18n/legal/privacy";

export const meta: Route.MetaFunction = () => [{ title: "Privacy | What's around me?" }];

export default function PrivacyPage() {
  return <LegalDocument text={PRIVACY} />;
}

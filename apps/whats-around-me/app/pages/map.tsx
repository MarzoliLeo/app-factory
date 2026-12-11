import type { Route } from "./+types/map";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { useMessages } from "../hooks/use-messages";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService } from "../services/container";

/** For signed-in people only: the session is checked here, on the server, before anything is sent. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const user = await getCurrentUser(createAuthService(context.get(cloudflareContext).env, request), request);
  return { signedIn: user !== null };
}

// Phase 11: map of nearby events (MapLibre + OpenFreeMap).
export default function MapPage({ loaderData }: Route.ComponentProps) {
  const t = useMessages();
  if (!loaderData.signedIn) return <SignInRequired title={t.gate.mapTitle} body={t.gate.mapBody} />;
  return (
    <section className="grid gap-2">
      <h1 className="text-xl font-extrabold">{t.tabs.map}</h1>
      <p className="text-ink-muted">{t.comingSoon}</p>
    </section>
  );
}

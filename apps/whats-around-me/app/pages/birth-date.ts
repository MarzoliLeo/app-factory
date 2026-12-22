import { data } from "react-router";

import type { Route } from "./+types/birth-date";
import { cloudflareContext } from "../../server/cloudflare-context";
import { isBirthDate } from "../models/adults-only";
import { dayIn } from "../models/time-zone";
import { requireUserOrRefuse } from "../services/auth/current-user";
import { createAgeCheck, createAuthService } from "../services/container";
import { visitorTimeZone } from "../services/visitor-time-zone";

/** POST /birth-date: the date asked the first time someone opens an event for adults (components/events/age-gate). */
export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const birthDate = (await request.formData()).get("birthDate");
  if (!isBirthDate(birthDate, dayIn(new Date(), visitorTimeZone(cloudflare, request)))) return data({ invalid: true }, { status: 400 });
  await createAgeCheck(cloudflare.env).setBirthDate(user.id, birthDate);
  return { invalid: false };
}

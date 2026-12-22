import { Button, Modal } from "@heroui/react";
import { useFetcher, useLocation } from "react-router";

import { useMessages } from "../../../hooks/use-messages";
import type { AgeGate as Gate } from "../../../models/adults-only";
import type { EventListing } from "../../../models/event-listing";
import { TextField } from "../../forms/text-field";
import { ArrowLeftIcon } from "../../icons";
import { ButtonLink } from "../../ui/button-link";
import { DateSign } from "../event-card/date-sign";
import { VeiledPhoto } from "./veiled-photo";

type Props = { event: EventListing; gate: Gate; onClose: () => void };

/**
 * What opens in place of an event for adults when the visitor may not see it: why, and what they can do. The event's
 * details are not in the page (models/adults-only.ts): with the right age the search is asked again, and it opens.
 */
export function AgeGate({ event, gate, onClose }: Props) {
  const t = useMessages();
  return (
    <>
      <Button isIconOnly variant="ghost" onPress={onClose} aria-label={t.backToEvents} className="absolute top-[max(0.875rem,env(safe-area-inset-top))] left-3.5 z-10 size-11 min-w-11 bg-white/95 text-[#171412] hover:bg-white">
        <ArrowLeftIcon className="size-5" />
      </Button>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <VeiledPhoto event={event} className="h-[min(38dvh,21rem)] w-full" markClass="text-5xl" />
        <div className="relative -mt-7 grid gap-4 rounded-t-3xl bg-background px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex items-center gap-3.5">
            <DateSign day={event.ongoing ? event.lastDay : event.nextDay} until={event.ongoing} />
            <div className="grid min-w-0 gap-0.5">
              <span className="text-[0.9375rem] font-semibold text-accent-soft-foreground">{t.category[event.category]}</span>
              <Modal.Heading className="text-[1.4375rem] leading-tight font-extrabold tracking-tight text-balance">{t.adults.title}</Modal.Heading>
            </div>
          </div>
          <p>{t.adults.why[gate]}</p>
          {gate === "sign-in" && <SignInLinks />}
          {gate === "birth-date" && <BirthDateForm />}
        </div>
      </div>
    </>
  );
}

function SignInLinks() {
  const t = useMessages();
  const { pathname, search } = useLocation();
  return (
    <div className="grid gap-2">
      <ButtonLink to="/sign-up" fullWidth>
        {t.gate.signUpCta}
      </ButtonLink>
      <ButtonLink to={`/sign-in?redirectTo=${encodeURIComponent(pathname + search)}`} variant="secondary" fullWidth>
        {t.gate.signInCta}
      </ButtonLink>
    </div>
  );
}

function BirthDateForm() {
  const t = useMessages().adults;
  const fetcher = useFetcher<{ invalid: boolean }>();
  const invalid = fetcher.state === "idle" && fetcher.data?.invalid;
  return (
    <fetcher.Form method="post" action="/birth-date" noValidate className="grid gap-4">
      <TextField name="birthDate" type="date" label={t.birthDate} hint={t.birthDateHint} required autoComplete="bday" error={invalid ? t.birthDateInvalid : null} />
      <Button type="submit" size="lg" fullWidth isPending={fetcher.state !== "idle"}>
        {t.confirm}
      </Button>
    </fetcher.Form>
  );
}

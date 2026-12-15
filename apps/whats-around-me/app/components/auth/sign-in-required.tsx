import { Card } from "@heroui/react";
import { useLocation } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import { LockIcon } from "../icons";
import { centredPage } from "../ui/centred-page";
import { ButtonLink } from "../ui/button-link";

type Props = { title: string; body: string };

/**
 * Shown instead of a page that needs an account. The page's data is never sent: the server checks the session
 * in the loader, so this is only the explanation, not the protection.
 */
export function SignInRequired({ title, body }: Props) {
  const t = useMessages();
  const { pathname } = useLocation();
  const back = `redirectTo=${encodeURIComponent(pathname)}`;

  return (
    <div className={`grid ${centredPage}`}>
      <Card className="auth-card mx-auto w-full max-w-md items-center gap-5 bg-transparent px-2 py-10 text-center shadow-none md:max-w-2xl md:gap-8 md:py-4">
        <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground md:size-20">
          <LockIcon className="size-6 md:size-9" />
        </span>
        <Card.Header className="items-center gap-2 md:gap-4">
          <Card.Title className="text-xl font-extrabold tracking-tight text-balance md:text-4xl">{title}</Card.Title>
          <Card.Description className="max-w-sm md:max-w-xl md:text-xl md:leading-relaxed">{body}</Card.Description>
        </Card.Header>
        <div className="grid w-full max-w-xs gap-2 md:max-w-md md:gap-3 md:*:h-14 md:*:text-lg">
          <ButtonLink to="/sign-up" fullWidth>
            {t.gate.signUpCta}
          </ButtonLink>
          <ButtonLink to={`/sign-in?${back}`} variant="secondary" fullWidth>
            {t.gate.signInCta}
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}

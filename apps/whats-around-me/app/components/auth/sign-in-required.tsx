import { Link, useLocation } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import { LockIcon } from "../icons";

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
    <section className="auth-card grid justify-items-center gap-4 rounded-card border border-line-strong bg-surface px-5 py-8 text-center shadow-sm">
      <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent-ink">
        <LockIcon className="size-6" />
      </span>
      <h1 className="text-xl font-extrabold text-balance">{title}</h1>
      <p className="max-w-sm text-sm text-ink-muted">{body}</p>
      <div className="flex w-full max-w-xs flex-col gap-2">
        <Link to="/sign-up" className="rounded-control bg-accent py-2.5 text-sm font-bold text-on-accent">
          {t.gate.signUpCta}
        </Link>
        <Link to={`/sign-in?${back}`} className="rounded-control border border-line-strong py-2.5 text-sm font-bold">
          {t.gate.signInCta}
        </Link>
      </div>
    </section>
  );
}

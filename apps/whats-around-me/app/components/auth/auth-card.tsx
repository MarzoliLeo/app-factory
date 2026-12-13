import { Link } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import { BrandMark, CheckIcon } from "../icons";

type Mode = "sign-in" | "sign-up" | "recover" | "reset";

type Props = {
  mode: Mode;
  children: React.ReactNode;
};

/**
 * The frame shared by the account pages: a brown "tourist sign" header, then the form.
 * Sign-in and sign-up have the two tabs; sign-up also lists what an account gives, so the two pages feel different.
 * The forgotten-password pages ("recover": ask for the link, "reset": choose the new password) have a link back instead.
 */
export function AuthCard({ mode, children }: Props) {
  const t = useMessages();
  const signUp = mode === "sign-up";
  const headings: Record<Mode, [string, string]> = {
    "sign-in": [t.auth.signInHeading, t.auth.signInSubheading],
    "sign-up": [t.auth.signUpHeading, t.auth.signUpSubheading],
    recover: [t.auth.recoverHeading, t.auth.recoverSubheading],
    reset: [t.auth.resetHeading, t.auth.resetSubheading],
  };
  const [heading, subheading] = headings[mode];

  return (
    <section className="auth-card overflow-hidden rounded-card border border-line-strong bg-surface shadow-sm">
      <header className="relative grid gap-1 bg-sign px-5 pt-6 pb-5 text-on-sign">
        <BrandMark className="absolute top-5 right-5 size-9 opacity-90" />
        <h1 className="text-2xl font-extrabold">{heading}</h1>
        <p className="text-sm text-on-sign-muted">{subheading}</p>
        {signUp && (
          <ul className="mt-3 grid gap-1.5 text-sm">
            {t.auth.benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <CheckIcon className="mt-0.5 size-4 shrink-0" />
                {benefit}
              </li>
            ))}
          </ul>
        )}
      </header>

      {mode === "sign-in" || signUp ? (
        <nav aria-label={t.auth.account} className="grid grid-cols-2 border-b border-line text-sm font-bold">
          <Tab to="/sign-in" active={!signUp}>
            {t.auth.signIn}
          </Tab>
          <Tab to="/sign-up" active={signUp}>
            {t.auth.signUp}
          </Tab>
        </nav>
      ) : (
        <Link
          to="/sign-in"
          viewTransition
          className="border-b border-line px-5 py-3 text-sm font-bold text-accent-ink transition-colors hover:text-ink"
        >
          ← {t.auth.backToSignIn}
        </Link>
      )}

      <div className="grid gap-4 p-5">{children}</div>
    </section>
  );
}

function Tab({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      viewTransition
      aria-current={active ? "page" : undefined}
      className={`relative py-3 text-center transition-colors ${active ? "text-accent-ink" : "text-ink-muted hover:text-ink"}`}
    >
      {children}
      {active && <span className="auth-tab-indicator absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-accent" />}
    </Link>
  );
}

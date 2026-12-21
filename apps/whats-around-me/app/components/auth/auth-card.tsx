import { Card, Separator } from "@heroui/react";
import { Link } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import { ArrowLeftIcon, BrandMark, CheckIcon } from "../icons";
import { segmentedItem, segmentedTrack } from "../ui/segmented";

type Mode = "sign-in" | "sign-up" | "recover" | "reset" | "two-factor";

type Props = {
  mode: Mode;
  children: React.ReactNode;
};

/**
 * The frame shared by the account pages: the brand, a heading, then the form, in one HeroUI Card.
 * Sign-in and sign-up have a two-way switch on top (links, so each has its own address and works without JavaScript);
 * sign-up also lists what an account gives. The other pages (forgotten password, second step) have a link back to
 * sign-in instead.
 */
export function AuthCard({ mode, children }: Props) {
  const t = useMessages();
  const signUp = mode === "sign-up";
  const headings: Record<Mode, [string, string]> = {
    "sign-in": [t.auth.signInHeading, t.auth.signInSubheading],
    "sign-up": [t.auth.signUpHeading, t.auth.signUpSubheading],
    recover: [t.auth.recoverHeading, t.auth.recoverSubheading],
    reset: [t.auth.resetHeading, t.auth.resetSubheading],
    "two-factor": [t.auth.twoFactor.heading, t.auth.twoFactor.subheading],
  };
  const [heading, subheading] = headings[mode];

  return (
    <div className="auth-card mx-auto grid w-full max-w-md gap-4">
      {mode === "sign-in" || signUp ? (
        <nav aria-label={t.auth.account} className={`${segmentedTrack} text-sm font-semibold`}>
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
          className="flex items-center gap-1.5 justify-self-start text-sm font-semibold text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" />
          {t.auth.backToSignIn}
        </Link>
      )}

      <Card className="gap-5 bg-transparent px-0 py-2 shadow-none">
        <Card.Header className="gap-3">
          <BrandMark className="size-10" />
          <div className="grid gap-1">
            <Card.Title className="text-2xl font-extrabold tracking-tight">{heading}</Card.Title>
            <Card.Description>{subheading}</Card.Description>
          </div>
          {signUp && (
            <ul className="grid gap-2 pt-1 text-sm">
              {t.auth.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-accent" />
                  {benefit}
                </li>
              ))}
            </ul>
          )}
        </Card.Header>
        <Separator />
        <Card.Content className="grid gap-4">{children}</Card.Content>
      </Card>
    </div>
  );
}

/** One side of the sign-in / sign-up switch: the current page sits raised on a surface, like a segmented control. */
function Tab({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      viewTransition
      aria-current={active ? "page" : undefined}
      className={`py-2 ${segmentedItem(active)}`}
    >
      {children}
    </Link>
  );
}

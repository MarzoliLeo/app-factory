import { Link, type LinkProps } from "react-router";

import { goldButton } from "./gold";

/** The plans, for someone without an account: first the account, then straight to the plans. */
export const PRO_FROM_SIGN_UP = `/sign-up?redirectTo=${encodeURIComponent("/plans")}`;

/** The way to Pro, wherever the app offers it. */
export function GoldLink({ className = "", ...link }: LinkProps & { className?: string }) {
  return <Link {...link} className={`${goldButton} ${className}`} />;
}

import { Link } from "react-router";

import { useMessages, useSignedIn } from "../../hooks/use-messages";
import { UserIcon } from "../icons";

/** Top right: "Sign in" for visitors, the account icon for signed-in people. */
export function AccountLink() {
  const t = useMessages();
  const signedIn = useSignedIn();

  if (signedIn) {
    return (
      <Link to="/account" aria-label={t.auth.account} className="rounded-control p-1.5 text-accent-ink transition-colors hover:bg-accent-soft">
        <UserIcon className="size-5" />
      </Link>
    );
  }
  return (
    <Link to="/sign-in" className="rounded-control px-2 py-1 text-sm font-bold text-accent-ink transition-colors hover:bg-accent-soft">
      {t.auth.signIn}
    </Link>
  );
}

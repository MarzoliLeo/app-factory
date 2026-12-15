import { useMessages, useSignedIn } from "../../hooks/use-messages";
import { UserIcon } from "../icons";
import { ButtonLink } from "../ui/button-link";

/** Top right: "Sign in" for visitors, the account icon for signed-in people. */
export function AccountLink() {
  const t = useMessages();
  const signedIn = useSignedIn();

  if (signedIn) {
    return (
      <ButtonLink to="/account" aria-label={t.auth.account} variant="ghost" size="sm" isIconOnly>
        <UserIcon className="size-5" />
      </ButtonLink>
    );
  }
  return (
    <ButtonLink to="/sign-in" variant="ghost" size="sm">
      {t.auth.signIn}
    </ButtonLink>
  );
}

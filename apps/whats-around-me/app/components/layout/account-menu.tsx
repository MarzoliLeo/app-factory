import { useEffect, useState } from "react";
import { Button, Popover } from "@heroui/react";
import { useLocation } from "react-router";

import { useLocale, useMessages, useSignedIn } from "../../hooks/use-messages";
import { UserIcon } from "../icons";
import { ButtonLink } from "../ui/button-link";
import { LanguageSwitcher } from "./language-switcher";

/** Top right: one button that opens the account (or sign in / sign up) and the language. */
export function AccountMenu() {
  const t = useMessages();
  const locale = useLocale();
  const signedIn = useSignedIn();
  const { key } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  // Following one of its links, or changing language, closes it.
  useEffect(() => setIsOpen(false), [key, locale]);

  return (
    <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button isIconOnly variant="ghost" aria-label={t.accountMenu} className="size-11 min-w-11 bg-default">
        <UserIcon className="size-5" />
      </Button>
      <Popover.Content placement="bottom end" className="w-64">
        <Popover.Dialog aria-label={t.accountMenu} className="grid gap-2 p-3">
          {signedIn ? (
            <ButtonLink to="/account" variant="secondary" fullWidth>
              {t.auth.account}
            </ButtonLink>
          ) : (
            <>
              <ButtonLink to="/sign-in" fullWidth>
                {t.auth.signIn}
              </ButtonLink>
              <ButtonLink to="/sign-up" variant="secondary" fullWidth>
                {t.auth.signUp}
              </ButtonLink>
            </>
          )}
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-separator pt-3 pl-1 text-sm font-semibold">
            {t.languageLabel}
            <LanguageSwitcher />
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

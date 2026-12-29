import { useEffect, useState } from "react";
import { Button, Popover } from "@heroui/react";
import { useLocation } from "react-router";

import { useLocale, useMessages, useSignedIn } from "../../hooks/use-messages";
import { useIsReviewer } from "../../hooks/use-report-engagement";
import { UserIcon } from "../icons";
import { ButtonLink } from "../ui/button-link";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeButton } from "./theme-button";

/** Top right: one button that opens the account and the person's events (or sign in / sign up), the language and the light or dark look. */
export function AccountMenu() {
  const t = useMessages();
  const locale = useLocale();
  const signedIn = useSignedIn();
  const reviewer = useIsReviewer();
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
            <>
              <ButtonLink to="/account" variant="secondary" fullWidth>
                {t.auth.account}
              </ButtonLink>
              <ButtonLink to="/plans" variant="secondary" fullWidth>
                {t.plans.account.compare}
              </ButtonLink>
              {reviewer && (
                <>
                  <ButtonLink to="/review" variant="secondary" fullWidth>
                    {t.reviewEvents}
                  </ButtonLink>
                  <ButtonLink to="/admin/sources" variant="secondary" fullWidth>
                    {t.sourceMonitor}
                  </ButtonLink>
                </>
              )}
            </>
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
          <div className="mt-1 flex items-center gap-3 border-t border-separator pt-3 text-sm font-semibold">
            <ThemeButton />
            <span className="ml-auto">{t.languageLabel}</span>
            <LanguageSwitcher />
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

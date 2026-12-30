import { Button, Separator } from "@heroui/react";
import { Form } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SocialProvider } from "../../services/auth/social-providers";
import { GoogleLogo, MicrosoftLogo } from "../icons";

const PROVIDERS: Record<SocialProvider, { label: string; Logo: typeof GoogleLogo }> = {
  google: { label: "Google", Logo: GoogleLogo },
  microsoft: { label: "Microsoft", Logo: MicrosoftLogo },
};

type Props = {
  providers: SocialProvider[];
  /** Where the visitor was going, if anywhere. */
  redirectTo: string | null;
};

/** "Continue with Google / Microsoft", then the divider before the email form. Nothing shows if none is set up. */
export function SocialButtons({ providers, redirectTo }: Props) {
  const t = useMessages();
  if (providers.length === 0) return null;

  return (
    <>
      <Form method="post" className="grid gap-2">
        <input type="hidden" name="intent" value="social" />
        {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
        {providers.map((provider) => {
          const { label, Logo } = PROVIDERS[provider];
          return (
            <Button key={provider} type="submit" name="provider" value={provider} variant="outline" size="lg" fullWidth>
              <Logo />
              {t.auth.continueWith(label)}
            </Button>
          );
        })}
      </Form>
      <div className="flex items-center gap-3 text-xs text-muted">
        <Separator className="flex-1" />
        {t.auth.orWithEmail}
        <Separator className="flex-1" />
      </div>
    </>
  );
}

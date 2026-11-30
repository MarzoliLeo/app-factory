import { Form } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SocialProvider } from "../../services/auth/social-providers";
import { GoogleLogo, MicrosoftLogo } from "../icons";

const PROVIDERS: Record<SocialProvider, { label: string; Logo: typeof GoogleLogo }> = {
  google: { label: "Google", Logo: GoogleLogo },
  microsoft: { label: "Microsoft", Logo: MicrosoftLogo },
};

/** "Continue with Google / Microsoft", then the divider before the email form. Nothing shows if none is set up. */
export function SocialButtons({ providers }: { providers: SocialProvider[] }) {
  const t = useMessages();
  if (providers.length === 0) return null;

  return (
    <>
      <Form method="post" className="grid gap-2">
        <input type="hidden" name="intent" value="social" />
        {providers.map((provider) => {
          const { label, Logo } = PROVIDERS[provider];
          return (
            <button
              key={provider}
              type="submit"
              name="provider"
              value={provider}
              className="flex items-center justify-center gap-3 rounded-control border border-line-strong bg-surface py-3 text-sm font-bold transition-colors hover:bg-background active:scale-[0.99]"
            >
              <Logo />
              {t.auth.continueWith(label)}
            </button>
          );
        })}
      </Form>
      <div className="flex items-center gap-3 text-xs font-semibold tracking-wider text-ink-muted uppercase">
        <span className="h-px flex-1 bg-line" />
        {t.auth.orWithEmail}
        <span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}

import { useState } from "react";

import { useMessages } from "../../hooks/use-messages";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "../../services/auth/credentials";
import { EyeIcon, EyeOffIcon, LockIcon } from "../icons";

type Props = {
  autoComplete: "new-password" | "current-password";
  hint?: string;
};

/** Password input with a show/hide toggle, so people can check what they typed on a phone. */
export function PasswordField({ autoComplete, hint }: Props) {
  const t = useMessages();
  const [visible, setVisible] = useState(false);

  return (
    <div className="grid gap-1.5">
      <label htmlFor="password" className="text-sm font-bold">
        {t.auth.password}
      </label>
      <div className="flex items-center gap-2 rounded-control border border-line-strong bg-background pl-3 transition-colors focus-within:border-accent focus-within:bg-surface">
        <LockIcon className="size-[1.1em] text-ink-muted" />
        <input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          required
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete={autoComplete}
          aria-describedby={hint ? "password-hint" : undefined}
          className="min-w-0 flex-1 bg-transparent py-3 text-base focus-visible:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          aria-pressed={visible}
          className="px-3 py-3 text-ink-muted transition-colors hover:text-ink"
        >
          {visible ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
        </button>
      </div>
      {hint && (
        <p id="password-hint" className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

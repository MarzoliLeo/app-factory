import { useState } from "react";
import { Button, Description, InputGroup, Label, TextField } from "@heroui/react";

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
    <TextField
      name="password"
      type={visible ? "text" : "password"}
      isRequired
      minLength={PASSWORD_MIN_LENGTH}
      maxLength={PASSWORD_MAX_LENGTH}
      autoComplete={autoComplete}
      validationBehavior="aria"
      fullWidth
    >
      <Label>{t.auth.password}</Label>
      <InputGroup fullWidth>
        <InputGroup.Prefix className="text-muted">
          <LockIcon className="size-4" />
        </InputGroup.Prefix>
        <InputGroup.Input />
        <InputGroup.Suffix className="pr-1">
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={() => setVisible((v) => !v)}
            aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
            aria-pressed={visible}
          >
            {visible ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </Button>
        </InputGroup.Suffix>
      </InputGroup>
      {hint && <Description>{hint}</Description>}
    </TextField>
  );
}

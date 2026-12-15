import { Description, InputGroup, Label, TextField as HeroTextField } from "@heroui/react";

type Props = {
  name: string;
  label: string;
  type?: "text" | "email";
  hint?: string;
  /** Small icon inside the field, on the left. */
  icon?: React.ReactNode;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string;
};

/**
 * A labelled input (HeroUI TextField). Forms are checked on the server and use noValidate, so the field only marks
 * itself as required for screen readers ("aria" validation) and never blocks the submit with a browser bubble.
 */
export function TextField({ name, label, type = "text", hint, icon, required = false, autoComplete, defaultValue }: Props) {
  return (
    <HeroTextField
      name={name}
      type={type}
      isRequired={required}
      autoComplete={autoComplete}
      defaultValue={defaultValue}
      validationBehavior="aria"
      fullWidth
    >
      <Label>{label}</Label>
      <InputGroup fullWidth>
        {icon && <InputGroup.Prefix className="text-muted">{icon}</InputGroup.Prefix>}
        <InputGroup.Input />
      </InputGroup>
      {hint && <Description>{hint}</Description>}
    </HeroTextField>
  );
}

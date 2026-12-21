import { Description, FieldError, Label, TextArea, TextField as HeroTextField } from "@heroui/react";

type Props = {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  defaultValue?: string;
  maxLength?: number;
  rows?: number;
  error?: string | null;
};

/** A labelled text of several lines; it works like TextField. */
export function TextAreaField({ name, label, hint, required = false, defaultValue, maxLength, rows = 5, error }: Props) {
  return (
    <HeroTextField name={name} isRequired={required} defaultValue={defaultValue} maxLength={maxLength} isInvalid={Boolean(error)} validationBehavior="aria" fullWidth>
      <Label>{label}</Label>
      <TextArea rows={rows} fullWidth />
      {hint && !error && <Description>{hint}</Description>}
      {error && <FieldError>{error}</FieldError>}
    </HeroTextField>
  );
}

import { Description, FieldError, InputGroup, Label, TextField as HeroTextField } from "@heroui/react";

type Props = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "url" | "date" | "time";
  hint?: string;
  /** Small icon inside the field, on the left. */
  icon?: React.ReactNode;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string;
  /** Set together with onChange when the page follows what is typed. */
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  /** Earliest day, for dates. */
  min?: string;
  /** What is wrong, shown under the field. */
  error?: string | null;
  /** After the text, inside the field, e.g. a button. */
  suffix?: React.ReactNode;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  /** A list that opens from the field, joined to its lower edge, and what tells screen readers about it. */
  list?: { open: boolean; panel: React.ReactNode; input: React.AriaAttributes & { role: "combobox" } };
  /** Which keyboard phones show, e.g. "numeric" for codes. */
  inputMode?: "numeric" | "text";
};

/**
 * A labelled input (HeroUI TextField). Forms are checked on the server and use noValidate, so the field only marks
 * itself as required for screen readers ("aria" validation) and never blocks the submit with a browser bubble.
 */
export function TextField({ name, label, type = "text", hint, icon, required = false, error, suffix, placeholder, min, onKeyDown, onBlur, onFocus, list, inputMode, ...field }: Props) {
  return (
    <HeroTextField
      name={name}
      type={type}
      isRequired={required}
      isInvalid={Boolean(error)}
      {...field}
      validationBehavior="aria"
      fullWidth
    >
      <Label>{label}</Label>
      <div className="relative">
        <InputGroup fullWidth className={list?.open ? "rounded-b-none" : undefined}>
          {icon && <InputGroup.Prefix className="text-muted">{icon}</InputGroup.Prefix>}
          <InputGroup.Input placeholder={placeholder} min={min} onKeyDown={onKeyDown} onBlur={onBlur} onFocus={onFocus} inputMode={inputMode} {...list?.input} className={type === "date" || type === "time" ? "min-w-0 appearance-none" : undefined} />
          {suffix && <InputGroup.Suffix className="pr-1">{suffix}</InputGroup.Suffix>}
        </InputGroup>
        {list?.open && list.panel}
      </div>
      {hint && !error && <Description>{hint}</Description>}
      {error && <FieldError>{error}</FieldError>}
    </HeroTextField>
  );
}

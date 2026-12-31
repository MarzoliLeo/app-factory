import { Checkbox } from "@heroui/react";

type Props = {
  name: string;
  children: React.ReactNode;
  /** A second line, smaller. */
  hint?: string;
  defaultSelected?: boolean;
  onChange?: (selected: boolean) => void;
  isDisabled?: boolean;
  error?: string | null;
};

/** One box to tick, with its text beside it: sends "on" when ticked, nothing otherwise. */
export function CheckField({ name, children, hint, defaultSelected, onChange, isDisabled, error }: Props) {
  return (
    <div data-invalid={error ? true : undefined} className="grid gap-1">
      <Checkbox name={name} value="on" defaultSelected={defaultSelected} onChange={onChange} isDisabled={isDisabled} isInvalid={Boolean(error)}>
        <Checkbox.Content className="items-start">
          <Checkbox.Control className="mt-0.5 border border-border-strong">
            <Checkbox.Indicator />
          </Checkbox.Control>
          <span className="grid gap-0.5 text-sm leading-snug">
            {children}
            {hint && <span className="text-balance text-muted">{hint}</span>}
          </span>
        </Checkbox.Content>
      </Checkbox>
      {error && <p className="ps-7 text-xs text-danger">{error}</p>}
    </div>
  );
}

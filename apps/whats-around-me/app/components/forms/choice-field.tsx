import { useId } from "react";

type Props<T extends string> = {
  name: string;
  label: string;
  /** Marks it with the asterisk of the other fields. */
  required?: boolean;
  options: { value: T; label: string }[];
  defaultValue?: T;
  onChange?: (value: T) => void;
  error?: string | null;
};

/** One choice among a few, as pills (the look of ChoiceChip). Real radio buttons: they are sent with the form and the arrow keys move between them. */
export function ChoiceField<T extends string>({ name, label, required = false, options, defaultValue, onChange, error }: Props<T>) {
  const errorId = useId();
  return (
    <fieldset className="grid gap-2" data-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
      <legend className="mb-2 text-sm font-medium">
        {label}
        {required && (
          <span aria-hidden="true" className="ms-0.5 text-danger">
            *
          </span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
              onChange={() => onChange?.(option.value)}
              className="peer sr-only"
            />
            <span className="flex h-10 items-center rounded-full bg-default px-3.5 text-[0.9375rem] font-semibold transition-colors peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
              {option.label}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

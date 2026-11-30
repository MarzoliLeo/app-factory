type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  /** Small icon inside the field, on the left. */
  icon?: React.ReactNode;
};

/** A labelled input in the Segnaletica style. The border turns brown on focus instead of a blue ring. */
export function TextField({ id, label, hint, icon, ...input }: Props) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div className="flex items-center gap-2 rounded-control border border-line-strong bg-background px-3 transition-colors focus-within:border-accent focus-within:bg-surface">
        {icon && <span className="text-ink-muted">{icon}</span>}
        <input
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="min-w-0 flex-1 bg-transparent py-3 text-base focus-visible:outline-none"
          {...input}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A message about the whole form (wrong password, too many attempts…), announced to screen readers. */
export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="animate-fade-in rounded-control bg-warning-soft px-3 py-2 text-sm text-warning-ink">
      {children}
    </p>
  );
}

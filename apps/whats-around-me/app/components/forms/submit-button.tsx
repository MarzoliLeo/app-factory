import { useNavigation } from "react-router";

/** Main form button; disabled and dimmed while the form is being sent, so it cannot be submitted twice. */
export function SubmitButton({ children }: { children: React.ReactNode }) {
  const sending = useNavigation().state === "submitting";
  return (
    <button
      type="submit"
      disabled={sending}
      className="rounded-control bg-accent py-3 text-base font-bold text-on-accent transition-[opacity,transform] active:scale-[0.99] disabled:opacity-60"
    >
      {children}
    </button>
  );
}

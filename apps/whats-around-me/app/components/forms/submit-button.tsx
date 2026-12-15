import { Button, Spinner } from "@heroui/react";
import { useNavigation } from "react-router";

/** Main form button; shows a spinner and ignores taps while the form is being sent, so it cannot be submitted twice. */
export function SubmitButton({ children }: { children: React.ReactNode }) {
  const sending = useNavigation().state === "submitting";
  return (
    <Button type="submit" size="lg" fullWidth isPending={sending}>
      {sending && <Spinner color="current" size="sm" />}
      {children}
    </Button>
  );
}

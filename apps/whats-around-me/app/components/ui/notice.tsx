import { Alert } from "@heroui/react";

type Props = {
  /** "warning" for something that went wrong (wrong password, location denied); "info" for good news and hints. */
  tone?: "info" | "warning";
  /** "alert" interrupts screen readers (errors); "status" is read when they are free (confirmations). */
  role?: "alert" | "status";
  children: React.ReactNode;
};

/** A short message in a HeroUI Alert: the one look for every warning and notice in the app. */
export function Notice({ tone = "info", role, children }: Props) {
  return (
    <Alert status={tone === "warning" ? "warning" : "accent"} role={role} className="animate-fade-in">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>{children}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}

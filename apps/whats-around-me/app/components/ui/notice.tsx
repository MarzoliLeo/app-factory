import { useRef } from "react";
import { Alert, CloseButton } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";

type Props = {
  /** "warning" for something that went wrong (wrong password, location denied); "info" for good news and hints. */
  tone?: "info" | "warning";
  /** "alert" interrupts screen readers (errors); "status" is read when they are free (confirmations). */
  role?: "alert" | "status";
  /** With it, the notice has a button to close it, and fades out before this is called. */
  onClose?: () => void;
  children: React.ReactNode;
};

/** A short message in a HeroUI Alert: the one look for every warning and notice in the app. */
export function Notice({ tone = "info", role, onClose, children }: Props) {
  const t = useMessages();
  const box = useRef<HTMLDivElement>(null);

  async function close() {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) await box.current?.animate({ opacity: 0, transform: "translateY(-6px)" }, { duration: 180, easing: "ease-out", fill: "forwards" }).finished;
    onClose?.();
  }

  return (
    <Alert ref={box} status={tone === "warning" ? "warning" : "accent"} role={role} className={`animate-fade-in ${onClose ? "items-center" : ""}`}>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>{children}</Alert.Description>
      </Alert.Content>
      {onClose && <CloseButton aria-label={t.close} onPress={close} className="size-9 shrink-0" />}
    </Alert>
  );
}

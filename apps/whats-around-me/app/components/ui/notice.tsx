import { useRef } from "react";
import { Alert, CloseButton } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { AlertIcon, CheckIcon, InfoIcon } from "../icons";

type Props = {
  /** "done" for good news; "info" for something to know before going on; "warning" for something that went wrong (wrong password, location denied); "gold" for Pro. */
  tone?: "done" | "info" | "warning" | "gold";
  /** The news in a few words, when there is more to say under it. */
  title?: string;
  /** "alert" interrupts screen readers (errors); "status" is read when they are free (confirmations). */
  role?: "alert" | "status";
  /** With it, the notice has a button to close it, and fades out before this is called. */
  onClose?: () => void;
  children: React.ReactNode;
};

const LOOKS = {
  done: { box: "border border-accent/25 bg-accent-soft text-foreground", mark: "bg-accent text-accent-foreground", icon: <CheckIcon className="size-5" /> },
  info: { box: "border border-accent/25 bg-accent-soft text-foreground", mark: "border-2 border-accent text-accent-soft-foreground", icon: <InfoIcon className="size-5" /> },
  warning: { box: "border border-warning-soft-foreground/25 bg-warning-soft text-warning-soft-foreground", mark: "bg-warning-soft-foreground text-warning-soft", icon: <AlertIcon className="size-5" /> },
  gold: { box: "gold-frame gold-surface", mark: "", icon: <span aria-hidden="true" className="gold-star gold-star-twinkle size-8" /> },
};

/** The app speaking to the person, in a HeroUI Alert: the one look for every warning and notice, with its mark level with the words. */
export function Notice({ tone = "done", title, role, onClose, children }: Props) {
  const t = useMessages();
  const look = LOOKS[tone];
  const box = useRef<HTMLDivElement>(null);

  async function close() {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) await box.current?.animate({ opacity: 0, transform: "translateY(-6px)" }, { duration: 180, easing: "ease-out", fill: "forwards" }).finished;
    onClose?.();
  }

  return (
    <Alert ref={box} role={role} className={`notice items-center gap-3.5 rounded-card px-4 py-3.5 shadow-none ${look.box}`}>
      <Alert.Indicator className={`notice-mark size-9 shrink-0 rounded-full p-0 text-inherit ${look.mark}`}>{look.icon}</Alert.Indicator>
      <Alert.Content className="h-auto min-w-0 gap-0.5">
        {title && <Alert.Title className="text-lg leading-snug font-extrabold text-inherit">{title}</Alert.Title>}
        <Alert.Description className={`text-[0.9375rem] leading-snug text-balance text-inherit ${title ? "" : "font-semibold"}`}>{children}</Alert.Description>
      </Alert.Content>
      {onClose && <CloseButton aria-label={t.close} onPress={close} className="size-9 shrink-0" />}
    </Alert>
  );
}

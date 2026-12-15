import { useState } from "react";
import { Button } from "@heroui/react";

import { useMessages } from "../../../hooks/use-messages";
import type { EventListing } from "../../../models/event-listing";
import { CheckIcon, ShareIcon } from "../../icons";

type Props = {
  event: Pick<EventListing, "title" | "source">;
  className: string;
};

/**
 * Shares the event's page at the source (it opens for everyone, with or without an account here): the phone's own
 * share panel, or, where there is none, the link copied to the clipboard.
 */
export function ShareButton({ event, className }: Props) {
  const t = useMessages();
  const [copied, setCopied] = useState(false);

  async function share() {
    const { url } = event.source;
    if (navigator.share) {
      await navigator.share({ title: event.title, url }).catch(ignoreCancelled);
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <Button isIconOnly variant="ghost" onPress={share} aria-label={copied ? t.linkCopied : t.share} className={className}>
      {copied ? <CheckIcon className="animate-fade-in size-5" /> : <ShareIcon className="size-5" />}
    </Button>
  );
}

/** Closing the share panel without choosing is not an error. */
function ignoreCancelled(error: unknown) {
  if (!(error instanceof DOMException && error.name === "AbortError")) throw error;
}

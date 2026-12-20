import { useState } from "react";
import { Button } from "@heroui/react";

import { useMessages } from "../../../hooks/use-messages";
import type { EventListing } from "../../../models/event-listing";
import { CheckIcon, ShareIcon } from "../../icons";
import { sharedEventUrl } from "../../../models/event-address";

type Props = {
  event: Pick<EventListing, "id" | "title">;
  className: string;
};

/**
 * Shares the event on this website, not the source's page: whoever opens the link lands here, on the same search, with
 * the event open (also without an account). The phone's own share panel, or, where there is none, the link copied.
 */
export function ShareButton({ event, className }: Props) {
  const t = useMessages();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = sharedEventUrl(window.location, event.id);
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

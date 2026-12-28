import { useMessages } from "../../../hooks/use-messages";
import { CameraIcon } from "../../icons";

/** "Foto: Kunst(Zeug)Haus": the author, as the source writes it. */
export function PhotoCredit({ credit }: { credit: string }) {
  const t = useMessages();
  return (
    <p className="flex items-center gap-2.5 text-sm text-muted">
      <CameraIcon className="size-5 shrink-0 text-accent-soft-foreground" />
      <span className="min-w-0 break-words">{t.photoBy(credit)}</span>
    </p>
  );
}

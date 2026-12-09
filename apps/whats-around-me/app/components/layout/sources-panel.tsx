import { useRef } from "react";

import { useMessages } from "../../hooks/use-messages";
import { DATA_SOURCES } from "../../models/data-source";
import { ExternalIcon, InfoIcon } from "../icons";

/** A discreet "Sources" button that opens a sheet from the bottom with every source and its licence. */
export function SourcesPanel() {
  const t = useMessages();
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex items-center gap-1 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        <InfoIcon className="size-3.5" />
        {t.sourcesButton}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="sources-title"
        // A click on the dimmed backdrop lands on the <dialog> itself: close it.
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
        className="sources-sheet m-0 mx-auto mt-auto w-full max-w-xl rounded-t-card bg-surface p-0 text-ink"
      >
        <div className="grid gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between gap-4">
            <h2 id="sources-title" className="text-lg font-extrabold">
              {t.sourcesTitle}
            </h2>
            <button type="button" onClick={() => dialog.current?.close()} className="text-sm font-bold text-accent-ink">
              {t.close}
            </button>
          </div>
          <ul className="grid gap-3">
            {DATA_SOURCES.map((source) => (
              <li key={source.id} className="grid gap-0.5 border-t border-line pt-3">
                <span className="text-[0.68rem] font-bold tracking-wider text-accent-ink uppercase">
                  {t.sourceUsedFor[source.usedFor]}
                </span>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 font-semibold underline underline-offset-4"
                >
                  {source.name}
                  <ExternalIcon className="size-3.5" />
                </a>
                <span className="text-xs text-ink-muted">{t.sourceLicence(source.licence)}</span>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}

import { Button, Sheet } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { DATA_SOURCES, type DataSource } from "../../models/data-source";
import { ExternalIcon, InfoIcon } from "../icons";

/** Sources with the same name have the same licence (Eventfrog has one for Ticino and one for the rest): one line. */
function creditsFor(use: DataSource["usedFor"]): DataSource[] {
  return [...new Map(DATA_SOURCES.filter(({ usedFor }) => usedFor === use).map((source) => [source.name, source])).values()];
}

/**
 * A discreet "Sources" button that opens a sheet from the bottom with every source and its licence, and who pays for the featured events: a short window whose list scrolls,
 * however many the sources become. */
export function SourcesPanel() {
  const t = useMessages();

  return (
    <Sheet>
      <Sheet.Trigger>
        <Button variant="ghost" size="sm" className="text-muted">
          <InfoIcon className="size-3.5" />
          {t.sourcesButton}
        </Button>
      </Sheet.Trigger>
      <Sheet.Backdrop>
        <Sheet.Content className="mx-auto w-full max-w-xl">
          <Sheet.Dialog className="max-h-[min(60dvh,30rem)]">
            <Sheet.Handle />
            <Sheet.CloseTrigger aria-label={t.close} />
            <Sheet.Header>
              <Sheet.Heading>{t.sourcesTitle}</Sheet.Heading>
            </Sheet.Header>
            <Sheet.Body className="pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <p className="flex items-center gap-2 pb-4 text-sm">
                <span aria-hidden="true" className="gold-star size-4.5 shrink-0" />
                {t.plans.featured.paid}
              </p>
              {(["events", "places"] as const).map((use) => (
                <section key={use} className="grid pb-4">
                  <h3 className="text-sm font-semibold text-muted">{t.sourceUsedFor[use]}</h3>
                  <ul className="grid divide-y divide-separator">
                    {creditsFor(use).map((source) => (
                      <li key={source.id} className="grid gap-0.5 py-2.5">
                        <a href={source.url} target="_blank" rel="noopener noreferrer" className="link flex items-center gap-1.5 justify-self-start font-semibold">
                          {source.name}
                          <ExternalIcon className="size-3.5 shrink-0" />
                        </a>
                        <span className="text-xs text-muted">{t.sourceLicence(source.licence)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </Sheet.Body>
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  );
}

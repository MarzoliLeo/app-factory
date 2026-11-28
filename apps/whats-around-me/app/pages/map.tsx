import { useMessages } from "../hooks/use-messages";

// Phase 6: map of nearby events (MapLibre + OpenFreeMap).
export default function MapPage() {
  const t = useMessages();
  return (
    <section className="grid gap-2">
      <h1 className="text-xl font-extrabold">{t.tabs.map}</h1>
      <p className="text-ink-muted">{t.comingSoon}</p>
    </section>
  );
}

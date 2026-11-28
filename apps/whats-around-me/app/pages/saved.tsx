import { useMessages } from "../hooks/use-messages";

// Phases 5 and 7: account, saved events and calendar view.
export default function SavedPage() {
  const t = useMessages();
  return (
    <section className="grid gap-2">
      <h1 className="text-xl font-extrabold">{t.tabs.saved}</h1>
      <p className="text-ink-muted">{t.comingSoon}</p>
    </section>
  );
}

import type { Stars } from "../../models/event-review";
import { Sparks } from "../ui/sparks";

/** The happier the choice, the more of them; none for a disappointment. */
const HOW_MANY: Partial<Record<Stars, number>> = { 4: 9, 5: 16 };
const COLOURS = ["var(--gold)", "var(--gold-light)", "var(--gold-edge)"];

/** Golden sparks out of a star just chosen. */
export function StarSparks({ stars }: { stars: Stars }) {
  return <Sparks count={HOW_MANY[stars] ?? 0} colours={COLOURS} reach={46} size={14} />;
}

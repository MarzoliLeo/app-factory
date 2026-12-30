import { useSearchGuide } from "../../hooks/use-search-guide";
import { GUIDE_STEPS } from "../../models/search-guide";
import { TypedText } from "../ui/typed-text";

/** What to do, under the empty search bar. Typed the first time (models/search-guide.ts). */
export function SearchHint({ text }: { text: string }) {
  const { typing } = useSearchGuide();
  if (!typing) return <p className="animate-fade-in text-center text-muted md:text-lg">{text}</p>;
  return (
    <p className="text-center text-muted md:text-lg">
      <span className="sr-only">{text}</span>
      <TypedText text={text} {...GUIDE_STEPS.hint} />
    </p>
  );
}

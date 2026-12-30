import { Button, Modal } from "@heroui/react";
import { useNavigate, useRevalidator } from "react-router";

import { useKept } from "../../hooks/use-kept";
import { useMessages } from "../../hooks/use-messages";
import type { SearchAnswer } from "../../services/search/search-answer";
import { searchUrl } from "../search/search-url";
import { ButtonLink } from "../ui/button-link";
import { Countdown } from "./countdown";
import { GoldLink, PRO_FROM_SIGN_UP } from "./gold-link";

type NoPlaces = Extract<SearchAnswer, { status: "no-places-left" }>;
type Found = Extract<SearchAnswer, { status: "found" }>;

type Props = {
  /** The search that stopped; null closes the window. */
  answer: NoPlaces | null;
  /** The last search with results, still on the page under the window. */
  behind: Found | null;
  /** Where the search goes back to. */
  page: "/" | "/map";
};

/**
 * The plan's places are used up: a window over the last search says when the next one opens and how to have more.
 * However it is closed, the visitor is back at that search. When the time is over, the new search starts by itself.
 */
export function NoPlacesLeft({ answer, behind, page }: Props) {
  const t = useMessages();
  const text = t.plans.noPlaces;
  const navigate = useNavigate();
  const { revalidate } = useRevalidator();
  const shown = useKept(answer);
  if (!shown) return null;
  const back = searchToGoBackTo(shown, behind, page);

  return (
    <Modal.Backdrop isOpen={answer !== null} onOpenChange={(open) => !open && navigate(back.to, { replace: true })}>
      <Modal.Container placement="center" className="p-4">
        <Modal.Dialog className="grid w-full max-w-sm gap-5 rounded-card p-5 text-center">
          <Modal.CloseTrigger aria-label={t.close} />
          <Modal.Heading className="px-8 pt-1 text-xl leading-tight font-extrabold tracking-tight text-balance">{text.title}</Modal.Heading>
          {/* A new answer starts a new count. */}
          <Countdown key={shown.secondsLeft} seconds={shown.secondsLeft} onEnd={() => void revalidate()} />
          <div className="grid gap-3 border-t border-separator pt-5">
            <p className="text-balance">{shown.plan === "anonymous" ? text.withAccount : text.withPro}</p>
            {shown.plan === "anonymous" ? (
              <>
                <ButtonLink to="/sign-up" size="lg" fullWidth>
                  {text.signUp}
                </ButtonLink>
                <GoldLink to={PRO_FROM_SIGN_UP}>{t.plans.goPro}</GoldLink>
              </>
            ) : (
              <GoldLink to="/plans">{text.goPro}</GoldLink>
            )}
            <Button slot="close" variant="ghost" fullWidth>
              {text.backTo(back.name)}
            </Button>
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** The search under the window, with its dates and filters, if its place is still open; otherwise the last place searched. */
function searchToGoBackTo({ places }: NoPlaces, behind: Found | null, page: Props["page"]): { name: string; to: string } {
  const name = behind?.location.name.split(",")[0];
  if (behind && name && places.some((place) => place.name === name)) {
    const place = behind.query ? { text: behind.query } : { latitude: behind.location.latitude, longitude: behind.location.longitude };
    return { name, to: searchUrl({ place, range: behind.chosenRange, filter: behind.filter }, page) };
  }
  const last = places[places.length - 1];
  return { name: last.name, to: searchUrl({ place: last, range: null, filter: [] }, page) };
}

import { Form, useNavigate, useNavigation } from "react-router";

import { useDeviceLocation } from "../hooks/use-device-location";
import { useMessages } from "../hooks/use-messages";
import { CrosshairIcon, SearchIcon } from "./icons";

type Props = { defaultValue?: string };

/**
 * The "where are you?" bar: type a place, or use the device position.
 * Both paths navigate with a view transition, which animates the bar from the centre of the page to the top.
 */
export function LocationSearch({ defaultValue }: Props) {
  const t = useMessages();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const { state, requestLocation } = useDeviceLocation((latitude, longitude) =>
    navigate(`/?lat=${latitude.toFixed(5)}&lon=${longitude.toFixed(5)}`, { viewTransition: true }),
  );
  const busy = state === "locating" || navigation.state === "loading";

  return (
    <div className="location-search grid grid-cols-[minmax(0,1fr)] gap-2">
      <Form
        method="get"
        role="search"
        viewTransition
        className="flex items-center gap-2 rounded-control border border-line-strong bg-surface px-3 py-2 shadow-sm transition-colors focus-within:border-accent"
      >
        <label htmlFor="place" className="sr-only">
          {t.searchLabel}
        </label>
        <SearchIcon className="size-5 shrink-0 text-ink-muted" />
        {/* key: when the place changes (e.g. after "Location"), the field is recreated with the new text. */}
        <input
          key={defaultValue}
          id="place"
          name="q"
          type="search"
          size={1}
          defaultValue={defaultValue}
          placeholder={t.searchLabel}
          autoComplete="address-level2"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-1 text-base font-semibold placeholder:font-normal placeholder:text-ink-muted focus-visible:outline-none"
        />
        <button
          type="button"
          onClick={requestLocation}
          disabled={busy}
          className="flex shrink-0 items-center gap-1.5 rounded-control bg-accent-soft px-2.5 py-1.5 text-sm font-bold text-accent-ink transition-opacity disabled:opacity-60"
        >
          <CrosshairIcon className={`size-4 ${state === "locating" ? "animate-spin" : ""}`} />
          {state === "locating" ? t.locating : t.useMyLocation}
        </button>
      </Form>
      {state === "denied" && (
        <p role="alert" className="animate-fade-in rounded-control bg-warning-soft px-3 py-2 text-sm text-warning-ink">
          {t.locationDenied}
        </p>
      )}
    </div>
  );
}

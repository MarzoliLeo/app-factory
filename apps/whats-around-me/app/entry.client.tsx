import { startTransition, StrictMode, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

import { EarlyTyping } from "./services/early-typing";

// Where the browser starts: React takes over the page the server has drawn ("hydration").
// Same as React Router's own default, plus EarlyTyping.

const earlyTyping = new EarlyTyping();
earlyTyping.watch();

function Browser() {
  useEffect(() => {
    // After the fields' own effects, which set their first text.
    const timer = setTimeout(() => earlyTyping.restore());
    return () => clearTimeout(timer);
  }, []);
  return <HydratedRouter />;
}

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <Browser />
    </StrictMode>,
  );
});

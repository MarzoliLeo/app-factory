import { Button } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { chooseTheme, useTheme } from "../../hooks/use-theme";
import { MoonIcon, SunIcon } from "../icons";

/** One icon that switches between the light and the dark look: it shows the one you would get. Same grey box as EN | IT beside it. */
export function ThemeButton() {
  const t = useMessages();
  const dark = useTheme() === "dark";
  const Icon = dark ? SunIcon : MoonIcon;

  return (
    <Button
      isIconOnly
      variant="ghost"
      onPress={() => chooseTheme(dark ? "light" : "dark")}
      aria-label={dark ? t.lightTheme : t.darkTheme}
      className="size-10 min-w-10 rounded-field bg-default"
    >
      <span key={dark ? "sun" : "moon"} className="theme-icon grid size-full place-items-center">
        <Icon className="m-0 size-4.5" />
      </span>
    </Button>
  );
}

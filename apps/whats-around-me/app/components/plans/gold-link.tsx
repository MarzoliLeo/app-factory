import { Link, type LinkProps } from "react-router";

import { goldButton } from "./gold";

/** The way to Pro, wherever the app offers it. */
export function GoldLink({ className = "", ...link }: LinkProps & { className?: string }) {
  return <Link {...link} className={`${goldButton} ${className}`} />;
}

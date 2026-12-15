import { buttonVariants, type ButtonVariants } from "@heroui/react";
import { Link, type LinkProps } from "react-router";

type Props = LinkProps & Pick<ButtonVariants, "variant" | "size" | "fullWidth" | "isIconOnly">;

/**
 * A link that looks like a HeroUI Button: for actions that go to another page (Sign in, Back to events…).
 * It stays a real <a> handled by React Router, so it works before the JavaScript loads and keeps view transitions.
 */
export function ButtonLink({ variant = "primary", size, fullWidth, isIconOnly, className, ...link }: Props) {
  return <Link className={buttonVariants({ variant, size, fullWidth, isIconOnly, className: className as string })} {...link} />;
}

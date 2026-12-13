import { MailIcon } from "../icons";

type Props = {
  title: string;
  body: string;
  children?: React.ReactNode;
};

/** "We sent you an email": shown after sign-up and after asking for a new-password link. */
export function CheckEmailPanel({ title, body, children }: Props) {
  return (
    <section className="auth-card grid justify-items-center gap-3 rounded-card border border-line-strong bg-surface p-8 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent-ink">
        <MailIcon className="size-7" />
      </span>
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="text-ink-muted">{body}</p>
      {children}
    </section>
  );
}

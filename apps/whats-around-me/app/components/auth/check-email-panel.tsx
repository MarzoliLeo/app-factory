import { Card } from "@heroui/react";

import { MailIcon } from "../icons";

type Props = {
  title: string;
  body: string;
  children?: React.ReactNode;
};

/** "We sent you an email": shown after sign-up and after asking for a new-password link. */
export function CheckEmailPanel({ title, body, children }: Props) {
  return (
    <Card className="auth-card mx-auto w-full max-w-md items-center gap-4 bg-transparent px-2 py-10 text-center shadow-none">
      <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground">
        <MailIcon className="size-7" />
      </span>
      <Card.Header className="items-center gap-2">
        <Card.Title className="text-2xl font-extrabold tracking-tight">{title}</Card.Title>
        <Card.Description className="text-balance">{body}</Card.Description>
      </Card.Header>
      {children}
    </Card>
  );
}

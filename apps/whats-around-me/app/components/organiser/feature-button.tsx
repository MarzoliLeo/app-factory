import { AlertDialog, Button } from "@heroui/react";
import { Form, Link } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { Plan } from "../../models/plan";
import { goldSmallButton } from "../plans/gold";

type Props = { id: string; title: string; plan: Plan; left: number };

/** Puts an event on top of the searches, or books its place there while it is in review. Asks first: it is one of the month's, and does not come back. */
export function FeatureButton({ id, title, plan, left }: Props) {
  const t = useMessages();
  const text = t.plans.featured;
  if (plan === "free") {
    return (
      <Link to="/plans" className={goldSmallButton}>
        <Star />
        {text.withPro}
      </Link>
    );
  }
  return (
    <AlertDialog>
      <Button className={goldSmallButton}>
        <Star />
        {text.action}
      </Button>
      <AlertDialog.Backdrop isDismissable>
        <AlertDialog.Container size="sm">
          <AlertDialog.Dialog>
            <AlertDialog.Header>
              <AlertDialog.Heading>{text.confirmTitle(title)}</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>{left > 0 ? text.confirmBody(left) : plan === "trial" ? text.noneLeftTrial : text.noneLeft}</AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="secondary">
                {t.organiser.cancel}
              </Button>
              {left > 0 && (
                <Form method="post" action="/my-events">
                  <input type="hidden" name="intent" value="feature" />
                  <input type="hidden" name="id" value={id} />
                  <Button type="submit">{text.action}</Button>
                </Form>
              )}
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

function Star() {
  return <span aria-hidden="true" className="gold-star size-4" />;
}

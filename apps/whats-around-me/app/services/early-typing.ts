type TextBox = HTMLInputElement | HTMLTextAreaElement;

/** The fields a person types in: not hidden ones, checkboxes or switches. */
const TEXT_BOXES = "input:not([type=hidden], [type=checkbox], [type=radio], [type=file]), textarea";

/**
 * Keeps what people type while the page is still loading. The server sends the page already drawn, so on a slow
 * connection its fields can be used before React is there; React then starts with empty fields and wipes the text.
 * watch() notes the text just before React starts, restore() puts it back as if it had been typed right then,
 * so the components know about it too. Nothing is stored or sent: the notes live in memory until restore().
 */
export class EarlyTyping {
  private readonly typed = new Map<TextBox, string>();

  watch(): void {
    for (const box of document.querySelectorAll<TextBox>(TEXT_BOXES)) {
      if (box.value !== box.defaultValue) this.typed.set(box, box.value);
    }
    // React takes a moment to start: people may go on typing meanwhile.
    document.addEventListener("input", this.note, true);
    // A form sent in that moment would leave with the fields React has just emptied.
    document.addEventListener("submit", this.putBack, true);
  }

  restore(): void {
    document.removeEventListener("input", this.note, true);
    document.removeEventListener("submit", this.putBack, true);
    this.putBack();
    this.typed.clear();
  }

  private readonly putBack = (): void => {
    for (const [box, text] of this.typed) {
      if (box.isConnected && box.value !== text) typeInto(box, text);
    }
  };

  private readonly note = ({ target }: globalThis.Event): void => {
    if (target instanceof Element && target.matches(TEXT_BOXES)) this.typed.set(target as TextBox, (target as TextBox).value);
  };
}

/** React overrides `value` on each field to follow it: the browser's own setter plus an event is what typing looks like. */
function typeInto(box: TextBox, text: string): void {
  const prototype = box instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(box, text);
  box.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

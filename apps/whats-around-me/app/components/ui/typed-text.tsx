import type { CSSProperties } from "react";

type Props = {
  text: string;
  /** Seconds from the opening of the page. */
  start: number;
  lasts: number;
  className?: string;
};

/**
 * A text that appears as if someone were typing it. Only CSS (.typed-letter in styles/animations.css), so it starts with
 * the first HTML and keeps its place on the page. For the eyes only: who uses it gives screen readers the whole text.
 */
export function TypedText({ text, start, lasts, className }: Props) {
  const letters = [...text];
  const pace = { "--typed-start": `${start}s`, "--typed-step": `${lasts / letters.length}s` } as CSSProperties;
  return (
    <span aria-hidden="true" className={className} style={pace}>
      {letters.map((letter, index) => (
        <span key={index} className="typed-letter" style={{ "--index": index } as CSSProperties}>
          {letter}
        </span>
      ))}
    </span>
  );
}

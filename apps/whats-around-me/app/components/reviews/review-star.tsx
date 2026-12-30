/** A star that shines: gold with a light on one side, or only its outline. Its size and place come from the outside. */
export function ReviewStar({ lit, className = "size-4" }: { lit: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`review-star ${className}`} data-lit={lit}>
      <path className="review-star-shape" d="M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5-5.8-3.2-5.8 3.2 1.3-6.5L2.6 9.4l6.6-.8z" />
      <path className="review-star-light" d="M12 5.2l1.9 4.2" />
    </svg>
  );
}

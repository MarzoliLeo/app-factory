/** Small turning ring shown while something is loading. */
export function Spinner({ className = "size-5" }: { className?: string }) {
  return <span aria-hidden="true" className={`${className} animate-spin rounded-full border-2 border-current border-r-transparent`} />;
}

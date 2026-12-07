/** The Glance wordmark, set in a pixel typeface. */
export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`font-pixel font-medium leading-none tracking-[.01em] ${className}`}>glance</span>
}

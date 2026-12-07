export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size * 30 / 26} viewBox="0 0 26 30" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="1" width="20" height="28" rx="4" />
      <circle cx="13" cy="15" r="5" />
      <circle cx="13" cy="15" r="1.8" fill="currentColor" />
    </svg>
  )
}

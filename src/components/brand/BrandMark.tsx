/** Default square dimension in pixels for the brand mark SVG. */
const DEFAULT_BRAND_MARK_SIZE_PX = 24

/**
 * Props for the BrandMark component.
 */
interface BrandMarkProps {
  size?: number
  className?: string
}

/**
 * Renders the flat geometric foosball scoring rod mark representing Baby-Ménil.
 *
 * @param {BrandMarkProps} props - Optional size and CSS class overrides.
 * @returns {JSX.Element} The rendered SVG brand mark.
 */
export function BrandMark({
  size = DEFAULT_BRAND_MARK_SIZE_PX,
  className,
}: BrandMarkProps): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="6"
        fill="#1c1a18"
        stroke="#efe9de"
        strokeOpacity="0.14"
        strokeWidth="1.2"
      />
      <line
        x1="4.5"
        y1="12"
        x2="19.5"
        y2="12"
        stroke="#8a847a"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="7.5" cy="12" r="2.1" fill="#4cc38a" />
      <circle cx="12" cy="12" r="2.1" fill="#efe9de" />
      <circle cx="16.5" cy="12" r="2.1" fill="#e05a4f" />
    </svg>
  )
}

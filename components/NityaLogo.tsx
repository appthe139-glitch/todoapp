export function NityaLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 192 192"
      fill="none"
      aria-label="Nitya Logo"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id="nityaLogoGrad"
          x1="0"
          y1="0"
          x2="192"
          y2="192"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="55%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <rect width="192" height="192" rx="46" fill="url(#nityaLogoGrad)" />
      <circle
        cx="96"
        cy="96"
        r="58"
        stroke="#FFFBEB"
        strokeOpacity="0.28"
        strokeWidth="4"
      />
      <path
        d="M62 128V70C62 66.5 66.5 65 68.8 67.8L123.2 124.2C125.5 127 130 125.5 130 122V64"
        stroke="#FFFBEB"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="130" cy="46" r="8" fill="#FEF3C7" />
    </svg>
  );
}

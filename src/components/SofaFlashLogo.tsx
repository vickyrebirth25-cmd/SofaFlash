interface SofaFlashLogoProps {
  size?: number;
  className?: string;
}

export function SofaFlashLogo({ size = 28, className = '' }: SofaFlashLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Stadium-cut rounded crest */}
      <rect x="2" y="2" width="32" height="32" rx="9" fill="#059669" />
      {/* Subtle pitch center-ring arc */}
      <circle
        cx="18"
        cy="18"
        r="11.5"
        stroke="#34D399"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      {/* Speed flash accent streak */}
      <path
        d="M22.8 6.5L13.5 18.2H18.4L15.6 29.5L26.2 16.4H20.8L22.8 6.5Z"
        fill="#A7F3D0"
        fillOpacity="0.45"
        transform="translate(1.8 0.6)"
      />
      {/* Sharp primary lightning flash bolt */}
      <path
        d="M21.2 6.2L10.8 19.2H17.4L14.8 29.8L25.4 16.6H19L21.2 6.2Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

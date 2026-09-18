import { useId } from "react";

function Logo({ size = 36 }) {
  const gradId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <defs>
        <linearGradient id={gradId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#0d5f58" />
        </linearGradient>
      </defs>
      <path d="M20 2L36 8v11c0 10-7 17.5-16 19C11 36.5 4 29 4 19V8z" fill={`url(#${gradId})`} />
      <path d="M13 20l5 5 9-11" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default Logo;
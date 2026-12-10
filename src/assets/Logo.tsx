import React from 'react';

interface BrandMarkProps {
  className?: string;
  size?: number;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = '', size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="10" fill="#14532D" />
    <path
      d="M11 22.5C11 16.701 15.701 12 21.5 12H25V15.5C25 21.299 20.299 26 14.5 26H11V22.5Z"
      fill="#DCE8D8"
    />
    <path
      d="M14 23C16.5 19.5 19.5 17 23.5 15.5"
      stroke="#14532D"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="24" cy="12" r="3" fill="#10B981" />
  </svg>
);

import React from 'react';

interface GoldIconProps {
  size?: number;
  className?: string;
}

export const GoldIcon: React.FC<GoldIconProps> = ({ size = 18, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gold-coin-grad" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="gold-inner-grad" x1="6" y1="6" x2="18" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.2" fill="url(#gold-coin-grad)" stroke="#FEF9C3" strokeWidth="1" />
      <circle cx="12" cy="12" r="7.5" fill="url(#gold-inner-grad)" stroke="#92400E" strokeWidth="0.8" />
      <path
        d="M12 7.2L13.3 10.1L16.4 10.5L14.1 12.6L14.7 15.7L12 14.2L9.3 15.7L9.9 12.6L7.6 10.5L10.7 10.1L12 7.2Z"
        fill="#FEF9C3"
      />
    </svg>
  );
};

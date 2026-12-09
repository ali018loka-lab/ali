import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'lg' }) => {
  const dim = size === 'lg' ? 68 : 34;
  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="mbGoldGrad" x1="12" y1="8" x2="68" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="48%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9A7214" />
        </linearGradient>
        <linearGradient id="mbCrimsonGrad" x1="20" y1="16" x2="60" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF233C" />
          <stop offset="100%" stopColor="#8A0B24" />
        </linearGradient>
      </defs>
      {/* Outer Shield */}
      <path
        d="M40 5L70 15V39C70 57.5 57.2 70.6 40 76C22.8 70.6 10 57.5 10 39V15L40 5Z"
        fill="#11141D"
        stroke="url(#mbGoldGrad)"
        strokeWidth="2.5"
      />
      {/* Inner Crown Crest */}
      <path
        d="M40 12L63 19.8V38.5C63 53.3 52.9 63.8 40 68.5C27.1 63.8 17 53.3 17 38.5V19.8L40 12Z"
        fill="url(#mbCrimsonGrad)"
        fillOpacity="0.22"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />
      {/* Diagonal Battle Slash */}
      <path d="M24 54L56 22" stroke="url(#mbGoldGrad)" strokeWidth="2.4" strokeLinecap="round" />
      {/* Crown */}
      <path
        d="M27 33L32 23L40 29L48 23L53 33H27Z"
        fill="url(#mbGoldGrad)"
      />
      {/* Tactical Diamond */}
      <path
        d="M40 39L49 48L40 57L31 48L40 39Z"
        fill="#11141D"
        stroke="url(#mbGoldGrad)"
        strokeWidth="2"
      />
      <circle cx="40" cy="48" r="2.6" fill="#EF233C" />
    </svg>
  );
};

interface ClubCrestProps {
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  size?: number;
}

export const ClubCrest: React.FC<ClubCrestProps> = ({
  shortName,
  primaryColor,
  secondaryColor,
  size = 44,
}) => {
  const abbr = (shortName || 'FC').slice(0, 3).toUpperCase();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M24 4L42 10.5V24C42 35.1 34.4 42.6 24 45.5C13.6 42.6 6 35.1 6 24V10.5L24 4Z"
        fill={primaryColor}
        stroke="#D4AF37"
        strokeWidth="1.6"
      />
      <path
        d="M24 4L42 10.5V24C42 35.1 34.4 42.6 24 45.5V4Z"
        fill={secondaryColor}
        fillOpacity="0.28"
      />
      <path
        d="M24 7.5L38.5 12.7V23.8C38.5 32.8 32.3 39 24 41.6C15.7 39 9.5 32.8 9.5 23.8V12.7L24 7.5Z"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="0.9"
      />
      <rect x="10" y="18.5" width="28" height="12" rx="2" fill="rgba(9,10,15,0.78)" />
      <text
        x="24"
        y="27"
        textAnchor="middle"
        fill="#F4F1EA"
        fontSize="8.8"
        fontWeight="700"
        fontFamily="Chakra Petch, sans-serif"
        letterSpacing="0.8"
      >
        {abbr}
      </text>
    </svg>
  );
};

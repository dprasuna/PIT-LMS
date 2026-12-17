import React from 'react';

interface BrandMarkProps {
  inverted?: boolean;
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ inverted = false, compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        className="w-8 h-8 shrink-0"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill={inverted ? '#FFFFFF' : '#0B1F3A'} />
        <rect x="13" y="14" width="8" height="36" rx="2" fill={inverted ? '#0B1F3A' : '#FFFFFF'} />
        <path
          d="M25 14H38C45.732 14 52 20.268 52 28C52 35.732 45.732 42 38 42H25V34H37.5C41.09 34 44 31.09 44 27.5C44 23.91 41.09 21 37.5 21H25V14Z"
          fill={inverted ? '#0B1F3A' : '#FFFFFF'}
        />
        <rect x="25" y="45" width="18" height="5" rx="2" fill="#38BDF8" />
      </svg>
      <span
        className={`font-display font-bold tracking-tight whitespace-nowrap shrink-0 ${
          compact ? 'text-base' : 'text-lg'
        } ${inverted ? 'text-white' : 'text-[#0B1F3A]'}`}
      >
        {compact ? 'PIT LMS' : 'Panda Institute of Technology'}
      </span>
    </div>
  );
};

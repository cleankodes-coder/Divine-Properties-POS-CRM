import React from 'react';
import { useCRM } from '../../context/CRMContext';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({ compact = false, size = 'md', className = '' }: BrandLogoProps) {
  const { db } = useCRM();
  const customLogo = db.settings.customLogoDataUrl;

  const sizeClasses =
    size === 'sm'
      ? 'h-9 px-2 py-1.5 rounded-xl'
      : size === 'lg'
      ? 'h-24 px-6 py-4 rounded-2xl'
      : 'h-14 px-3.5 py-2 rounded-[14px]';

  if (customLogo) {
    return (
      <div
        className={`bg-white border border-[#E8E4DA] shadow-sm flex items-center justify-center shrink-0 overflow-hidden ${sizeClasses} ${className}`}
      >
        <img
          src={customLogo}
          alt="Divine Properties Logo"
          className="h-full w-auto max-w-full object-contain"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div
      className={`bg-white border border-[#E8E4DA] shadow-sm flex items-center justify-center shrink-0 ${sizeClasses} ${className}`}
    >
      {compact ? (
        <svg viewBox="0 0 64 64" className="h-full w-auto" aria-label="Divine Properties Emblem">
          <path
            d="M8 26 L32 8 L56 26"
            fill="none"
            stroke="#CAA733"
            strokeWidth="3.2"
            strokeLinecap="square"
          />
          <path d="M16 24 V52 H30 V24" fill="none" stroke="#111111" strokeWidth="2.6" />
          <path d="M22 24 V52" stroke="#CAA733" strokeWidth="2" />
          <path d="M26 24 V52" stroke="#CAA733" strokeWidth="2" />
          <path d="M34 26 H46 C51 26 51 39 46 39 H34 V52" fill="none" stroke="#111111" strokeWidth="2.8" />
          <rect x="10" y="54" width="44" height="5" fill="#CAA733" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 240 82"
          className="h-full w-auto object-contain"
          aria-label="Divine Properties Official Mark"
        >
          {/* Geometric Gold House Roof */}
          <path
            d="M58 29 L120 6 L182 29"
            fill="none"
            stroke="#CAA733"
            strokeWidth="3.2"
            strokeLinecap="square"
          />
          <path
            d="M72 29 L120 12 L168 29"
            fill="none"
            stroke="#A88624"
            strokeWidth="1.4"
          />
          {/* Classical Pillar & Interlocking DP Monogram */}
          <g transform="translate(86, 22)">
            {/* Classical Fluted Pillar */}
            <rect x="0" y="4" width="16" height="2.5" fill="#CAA733" />
            <rect x="2" y="7" width="2.5" height="20" fill="#111111" />
            <rect x="6.7" y="7" width="2.5" height="20" fill="#CAA733" />
            <rect x="11.5" y="7" width="2.5" height="20" fill="#111111" />
            <rect x="0" y="27.5" width="16" height="2.5" fill="#CAA733" />
            {/* Interlocking Architectural D & P */}
            <path
              d="M23 5 H34 C41 5 41 29 34 29 H23 Z"
              fill="none"
              stroke="#111111"
              strokeWidth="3"
            />
            <path
              d="M44 29 V5 H56 C62 5 62 18 56 18 H44"
              fill="none"
              stroke="#CAA733"
              strokeWidth="3"
            />
          </g>
          {/* Gold Strip with Black Wordmark */}
          <rect x="14" y="56" width="212" height="20" rx="2" fill="#CAA733" />
          <text
            x="120"
            y="70"
            textAnchor="middle"
            fill="#111111"
            fontFamily="Manrope, sans-serif"
            fontWeight="800"
            fontSize="12.5"
            letterSpacing="3.4"
          >
            DIVINE PROPERTIES
          </text>
        </svg>
      )}
    </div>
  );
}

import React from 'react';

interface ClinicEmblemProps {
  className?: string;
}

/**
 * Refined vector recreation of the maroon scalloped crest with 3 converging
 * acupuncture needles from dr. Putri Ade Meuratana, Sp.Ak's physical booklet.
 */
export const ClinicEmblem: React.FC<ClinicEmblemProps> = ({
  className = 'w-9 h-9',
}) => {
  return (
    <svg
      viewBox="0 0 88 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Scalloped heritage crest */}
      <path
        d="M44 5C51 5 55 11 63 11C71 11 77 16 77 24C77 31 82 35 82 41C82 48 76 53 69 54C61 55 54 65 44 65C34 65 27 55 19 54C12 53 6 48 6 41C6 35 11 31 11 24C11 16 17 11 25 11C33 11 37 5 44 5Z"
        fill="#881B23"
      />
      <path
        d="M44 9C50 9 54 14.5 61.5 14.5C68 14.5 73 18.5 73 25C73 30.8 77.5 34.5 77.5 40.5C77.5 46.2 72.5 50 66.5 51C59.5 52 53 61 44 61C35 61 28.5 52 21.5 51C15.5 50 10.5 46.2 10.5 40.5C10.5 34.5 15 30.8 15 25C15 18.5 20 14.5 26.5 14.5C34 14.5 38 9 44 9Z"
        stroke="#FFFFFF"
        strokeWidth="1.8"
      />
      {/* Three silver acupuncture needles converging upward */}
      <line
        x1="44"
        y1="17"
        x2="44"
        y2="52"
        stroke="#F8FAFC"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line
        x1="44"
        y1="17"
        x2="28"
        y2="49"
        stroke="#F8FAFC"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <line
        x1="44"
        y1="17"
        x2="60"
        y2="49"
        stroke="#F8FAFC"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Subtle needle handles */}
      <line
        x1="44"
        y1="39"
        x2="44"
        y2="52"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line
        x1="33"
        y1="39"
        x2="28"
        y2="49"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="55"
        y1="39"
        x2="60"
        y2="49"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

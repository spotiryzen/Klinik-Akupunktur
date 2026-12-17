import React, { useState } from 'react';
import { WHO_ACUPUNCTURE_POINTS } from '../data/seedData';
import { AcupuncturePoint } from '../types/clinic';

interface AcupunctureDiagramProps {
  selectedPoints: string[];
  onTogglePoint: (code: string) => void;
  readOnly?: boolean;
}

export const AcupunctureDiagram: React.FC<AcupunctureDiagramProps> = ({
  selectedPoints,
  onTogglePoint,
  readOnly = false,
}) => {
  const [view, setView] = useState<'anterior' | 'posterior'>('anterior');
  const [hovered, setHovered] = useState<AcupuncturePoint | null>(null);

  const visiblePoints = WHO_ACUPUNCTURE_POINTS.filter((p) => p.view === view);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-zinc-900">
            Peta Titik Akupunktur (Standar WHO)
          </h4>
          <p className="text-xs text-zinc-500">
            {readOnly
              ? 'Titik terapi yang dicatat pada sesi ini'
              : 'Klik titik anatomi untuk memasukkan kode titik ke kolom Tata laksana'}
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setView('anterior')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'anterior'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Anterior
          </button>
          <button
            type="button"
            onClick={() => setView('posterior')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              view === 'posterior'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Posterior
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[210px_1fr] gap-5 items-start">
        <div className="relative bg-[#FAF9F7] border border-zinc-200 rounded-lg p-3 flex flex-col items-center">
          <svg
            viewBox="0 0 220 420"
            className="w-full max-w-[190px] h-auto select-none"
            role="img"
            aria-label={`Diagram anatomi akupunktur tampak ${view}`}
          >
            <line
              x1="110"
              y1="14"
              x2="110"
              y2="406"
              stroke="#E4E4E7"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <g
              fill="#FFFFFF"
              stroke="#A1A1AA"
              strokeWidth="1.4"
              strokeLinejoin="round"
            >
              <ellipse cx="110" cy="42" rx="20" ry="25" />
              <path d="M101 66 L101 79 L119 79 L119 66" />
              <path d="M101 79 C84 81 69 89 64 103 L54 156 L36 218 C34 225 43 229 47 221 L65 168 L74 128 L79 182 L75 224 C75 236 81 245 84 256 L87 320 L84 388 L76 402 C76 407 95 407 98 400 L103 330 L108 255 L112 255 L117 330 L122 400 C125 407 144 407 144 402 L136 388 L133 320 L136 256 C139 245 145 236 145 224 L141 182 L146 128 L155 168 L173 221 C177 229 186 225 184 218 L166 156 L156 103 C151 89 136 81 119 79 Z" />
            </g>

            {view === 'anterior' ? (
              <g stroke="#D4D4D8" strokeWidth="1" fill="none">
                <path d="M90 118 Q110 126 130 118" />
                <circle cx="110" cy="186" r="2.2" fill="#D4D4D8" />
                <path d="M87 308 Q95 314 102 308" />
                <path d="M118 308 Q125 314 133 308" />
              </g>
            ) : (
              <g stroke="#D4D4D8" strokeWidth="1" fill="none">
                <line x1="110" y1="78" x2="110" y2="232" strokeDasharray="2 4" />
                <path d="M85 108 L95 140 L79 134 Z" />
                <path d="M135 108 L125 140 L141 134 Z" />
                <line x1="87" y1="300" x2="103" y2="300" />
                <line x1="117" y1="300" x2="133" y2="300" />
              </g>
            )}

            {visiblePoints.map((pt) => {
              const isSelected = selectedPoints.includes(pt.code);
              const isHovered = hovered?.code === pt.code;
              return (
                <g
                  key={pt.code}
                  className={readOnly ? 'cursor-default' : 'cursor-pointer'}
                  onClick={() => !readOnly && onTogglePoint(pt.code)}
                  onMouseEnter={() => setHovered(pt)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected || isHovered ? 9 : 7}
                    fill={isSelected ? 'rgba(136, 27, 35, 0.16)' : 'transparent'}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 4.8 : 3.8}
                    fill={isSelected ? '#881B23' : isHovered ? '#A6232D' : '#FFFFFF'}
                    stroke={isSelected ? '#881B23' : '#52525B'}
                    strokeWidth={isSelected ? '2' : '1.4'}
                  />
                  <text
                    x={pt.x + (pt.x > 110 ? 8 : -8)}
                    y={pt.y + 3}
                    textAnchor={pt.x > 110 ? 'start' : 'end'}
                    fontSize="8.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={isSelected ? '600' : '500'}
                    fill={isSelected ? '#881B23' : '#52525B'}
                  >
                    {pt.code}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="mt-2 text-[11px] text-zinc-500 text-center">
            {hovered ? (
              <span>
                <strong className="font-mono text-zinc-900">{hovered.code}</strong>{' '}
                {hovered.name} · {hovered.indication}
              </span>
            ) : (
              <span>Arahkan kursor pada titik untuk melihat indikasi</span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 min-w-0">
          <div className="text-xs font-medium text-zinc-700">
            Titik Meridian ({view === 'anterior' ? 'Anterior' : 'Posterior'})
          </div>
          <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-lg bg-white max-h-[320px] overflow-y-auto">
            {visiblePoints.map((pt) => {
              const isSelected = selectedPoints.includes(pt.code);
              return (
                <button
                  key={pt.code}
                  type="button"
                  disabled={readOnly}
                  onClick={() => !readOnly && onTogglePoint(pt.code)}
                  className={`w-full text-left px-3 py-2 flex items-start justify-between gap-3 transition-colors ${
                    isSelected ? 'bg-[#FDF2F3]' : 'hover:bg-zinc-50'
                  } ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-mono font-semibold ${
                          isSelected ? 'text-[#881B23]' : 'text-zinc-900'
                        }`}
                      >
                        {pt.code}
                      </span>
                      <span className="text-zinc-700 font-medium truncate">
                        {pt.name}
                      </span>
                      <span className="text-zinc-400">·</span>
                      <span className="text-zinc-500 truncate">
                        {pt.meridian}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                      {pt.indication}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      isSelected ? 'text-[#881B23]' : 'text-zinc-400'
                    }`}
                  >
                    {isSelected ? 'Dipilih' : readOnly ? '' : 'Pilih'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

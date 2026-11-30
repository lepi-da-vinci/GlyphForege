import React from 'react';

export const GothicLogo: React.FC = () => {
  return (
    <div className="flex flex-col items-center pt-3 pb-2 px-4 select-none">
      <svg
        viewBox="0 0 280 78"
        className="w-[240px] h-auto drop-shadow-[0_1px_0_rgba(255,250,245,0.85)]"
        aria-label="GlyphForge"
      >
        {/* Top ornamental filigree arc */}
        <path
          d="M52 14 C88 4, 120 4, 140 12 C160 4, 192 4, 228 14"
          fill="none"
          stroke="#8C3B3B"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M140 3 L143.5 10.5 L151 14 L143.5 17.5 L140 25 L136.5 17.5 L129 14 L136.5 10.5 Z"
          fill="#8C3B3B"
        />

        {/* Stylized Retro-Gothic Wordmark */}
        <text
          x="140"
          y="50"
          textAnchor="middle"
          fontFamily="'Cinzel', Georgia, serif"
          fontWeight="800"
          fontSize="31"
          letterSpacing="2.5"
          fill="#8C3B3B"
        >
          GLYPHFORGE
        </text>

        {/* Subtle dark ink shadow accent under strokes */}
        <text
          x="140"
          y="50"
          textAnchor="middle"
          fontFamily="'Cinzel', Georgia, serif"
          fontWeight="800"
          fontSize="31"
          letterSpacing="2.5"
          fill="none"
          stroke="#5E2424"
          strokeWidth="0.4"
        >
          GLYPHFORGE
        </text>

        {/* Ornamental gothic sword/flourish underline */}
        <path
          d="M28 62 L116 62 L124 58 L140 65 L156 58 L164 62 L252 62"
          fill="none"
          stroke="#8C3B3B"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon points="24,62 32,59 32,65" fill="#8C3B3B" />
        <polygon points="256,62 248,59 248,65" fill="#8C3B3B" />
        <text
          x="140"
          y="74"
          textAnchor="middle"
          fontFamily="'JetBrains Mono', monospace"
          fontSize="7.5"
          letterSpacing="3.4"
          fill="#6E5A53"
        >
          ASCII &amp; BITMAP STUDIO
        </text>
      </svg>
    </div>
  );
};

interface SectionHeadingProps {
  title: string;
  rightSlot?: React.ReactNode;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({ title, rightSlot }) => {
  return (
    <div className="flex items-center justify-between pt-3.5 pb-2 border-t border-[#D5C7BC]">
      <div className="flex items-center gap-1.5">
        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#8C3B3B] shrink-0" aria-hidden="true">
          <path
            d="M8 0.5 L9.8 6.2 L15.5 8 L9.8 9.8 L8 15.5 L6.2 9.8 L0.5 8 L6.2 6.2 Z"
            fill="currentColor"
          />
        </svg>
        <h2 className="font-gothic text-[12.5px] font-bold tracking-[0.08em] uppercase text-[#231919]">
          {title}
        </h2>
      </div>
      {rightSlot}
    </div>
  );
};

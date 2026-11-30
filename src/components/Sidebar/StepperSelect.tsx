import React from 'react';
import { ChevronLeft, ChevronRight, Dices } from 'lucide-react';

interface StepperSelectProps {
  label?: string;
  value: string;
  options: string[];
  onChange: (nextValue: string) => void;
  onRandomize?: () => void;
  randomizeTitle?: string;
  colorPreview?: string[];
  variant?: 'crimson' | 'dark';
}

export const StepperSelect: React.FC<StepperSelectProps> = ({
  label,
  value,
  options,
  onChange,
  onRandomize,
  randomizeTitle = 'Randomize',
  colorPreview,
  variant = 'crimson',
}) => {
  const currentIndex = Math.max(0, options.indexOf(value));

  const step = (delta: number) => {
    if (options.length <= 1) return;
    const nextIdx = (currentIndex + delta + options.length) % options.length;
    onChange(options[nextIdx]);
  };

  const bgClass =
    variant === 'dark'
      ? 'bg-[#231919] hover:bg-[#322424]'
      : 'bg-[#8C3B3B] hover:bg-[#9B4242]';

  return (
    <div className="space-y-1">
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-[0.03em] text-[#6E5A53]">
            {label}
          </span>
          {options.length > 1 && (
            <span className="font-mono text-[10px] text-[#8E7A71]">
              {currentIndex + 1}/{options.length}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-1.5">
        {/* Chamfered Ribbon Stepper */}
        <div
          className={`clip-ribbon flex-1 h-[29px] ${bgClass} text-[#FAF5F0] flex items-center justify-between px-2 transition-colors`}
        >
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={options.length <= 1}
            className="p-0.5 text-[#FAF5F0]/80 hover:text-white disabled:opacity-35 transition-colors"
            title="Previous"
            aria-label={`Previous ${label ?? 'option'}`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center justify-center gap-2 min-w-0 px-1 flex-1">
            {colorPreview && colorPreview.length > 0 && (
              <div className="flex items-center h-3 w-12 shrink-0 overflow-hidden border border-[#FAF5F0]/40 bg-[#0A0A0A]">
                {colorPreview.slice(0, 6).map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="h-full flex-1"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            )}
            <span className="text-[11.5px] font-semibold tracking-wide truncate text-center">
              {value}
            </span>
          </div>

          <button
            type="button"
            onClick={() => step(1)}
            disabled={options.length <= 1}
            className="p-0.5 text-[#FAF5F0]/80 hover:text-white disabled:opacity-35 transition-colors"
            title="Next"
            aria-label={`Next ${label ?? 'option'}`}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hexagonal Randomize Button */}
        {onRandomize && (
          <button
            type="button"
            onClick={onRandomize}
            title={randomizeTitle}
            aria-label={randomizeTitle}
            className="clip-hex w-[32px] h-[29px] shrink-0 bg-[#8C3B3B] hover:bg-[#A64646] active:bg-[#732E2E] text-[#FAF5F0] flex items-center justify-center transition-colors"
          >
            <Dices className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

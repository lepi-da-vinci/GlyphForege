import React from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

interface RetroSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  showRatio?: boolean;
  showSigned?: boolean;
  showSteppers?: boolean;
  suffix?: string;
  extraAction?: React.ReactNode;
  onChange: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onReset?: () => void;
}

export const RetroSlider: React.FC<RetroSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  showRatio = false,
  showSigned = false,
  showSteppers = false,
  suffix = '',
  extraAction,
  onChange,
  onDragStart,
  onDragEnd,
  onReset,
}) => {
  const range = Math.max(1, max - min);
  const percent = ((value - min) / range) * 100;
  const isModified = value !== defaultValue;

  const formattedValue = showRatio
    ? `${value}/${max}`
    : showSigned && value > 0
      ? `+${value}${suffix}`
      : `${value}${suffix}`;

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      onDragStart?.();
      onChange(defaultValue);
      onDragEnd?.();
    }
  };

  const stepValue = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) return;
    onDragStart?.();
    onChange(next);
    onDragEnd?.();
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onDoubleClick={handleReset}
          title="Double-click to reset to default"
          className="text-[11px] font-semibold tracking-[0.02em] text-[#6E5A53] hover:text-[#231919] transition-colors text-left"
        >
          {label}
        </button>

        <div className="flex items-center gap-1.5">
          {extraAction}
          {isModified && (
            <button
              type="button"
              onClick={handleReset}
              title={`Reset ${label} to ${defaultValue}`}
              className="text-[#8C3B3B] hover:text-[#A64646] p-0.5 transition-colors"
              aria-label={`Reset ${label}`}
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
          <span className="font-mono text-[10.5px] font-semibold text-[#231919] min-w-[34px] text-right">
            {formattedValue}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {showSteppers && (
          <button
            type="button"
            onClick={() => stepValue(-step)}
            disabled={value <= min}
            className="w-5 h-5 flex items-center justify-center bg-[#E3D7CC] hover:bg-[#8C3B3B] hover:text-[#FAF5F0] text-[#231919] disabled:opacity-35 border border-[#D5C7BC] transition-colors"
            aria-label={`Decrease ${label}`}
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
        )}

        <div
          className="relative flex-1 h-5 flex items-center"
          onDoubleClick={handleReset}
        >
          {/* Recessed Track */}
          <div className="absolute inset-x-0 h-[4px] bg-[#D5C7BC] pointer-events-none overflow-hidden">
            {min < 0 && max > 0 ? (
              /* Center-zero fill for bipolar sliders (-100..+100) */
              <div
                className="absolute top-0 bottom-0 bg-[#8C3B3B]"
                style={{
                  left: `${Math.min(50, percent)}%`,
                  width: `${Math.abs(percent - 50)}%`,
                }}
              />
            ) : (
              <div
                className="h-full bg-[#8C3B3B]"
                style={{ width: `${percent}%` }}
              />
            )}
          </div>

          {/* Center tick mark for bipolar sliders */}
          {min < 0 && max > 0 && (
            <div className="absolute left-1/2 -translate-x-1/2 w-[1px] h-2.5 bg-[#9E8A7E] pointer-events-none" />
          )}

          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onPointerDown={onDragStart}
            onPointerUp={onDragEnd}
            onBlur={onDragEnd}
            onChange={(e) => onChange(Number(e.target.value))}
            className="retro-range relative z-10 w-full h-5 m-0"
            aria-label={label}
          />
        </div>

        {showSteppers && (
          <button
            type="button"
            onClick={() => stepValue(step)}
            disabled={value >= max}
            className="w-5 h-5 flex items-center justify-center bg-[#E3D7CC] hover:bg-[#8C3B3B] hover:text-[#FAF5F0] text-[#231919] disabled:opacity-35 border border-[#D5C7BC] transition-colors"
            aria-label={`Increase ${label}`}
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';

interface StudioSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  suffix?: string;
  showSigned?: boolean;
  decimals?: number;
  extraAction?: React.ReactNode;
  onChange: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export const StudioSlider: React.FC<StudioSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  suffix = '',
  showSigned = false,
  decimals = 0,
  extraAction,
  onChange,
  onDragStart,
  onDragEnd,
}) => {
  const range = Math.max(0.0001, max - min);
  const percent = Math.min(100, Math.max(0, ((value - min) / range) * 100));
  const isModified = Math.abs(value - defaultValue) > step * 0.01;
  const formattedNum = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  const display = `${showSigned && value > 0 ? '+' : ''}${formattedNum}${suffix}`;

  const reset = () => {
    onDragStart?.();
    onChange(defaultValue);
    onDragEnd?.();
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onDoubleClick={reset}
          title="Double-click to reset"
          className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors text-left truncate"
        >
          {label}
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {extraAction}
          {isModified && (
            <button
              type="button"
              onClick={reset}
              title={`Reset to ${defaultValue}`}
              className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors p-0.5"
              aria-label={`Reset ${label}`}
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
          <span className="font-mono text-[10.5px] font-semibold text-[var(--text-primary)] min-w-[36px] text-right">
            {display}
          </span>
        </div>
      </div>

      <div className="relative h-4 flex items-center" onDoubleClick={reset}>
        <div className="absolute inset-x-0 h-[4px] bg-[var(--bg-recessed)] border border-[var(--border-subtle)] overflow-hidden pointer-events-none rounded-[2px]">
          {min < 0 && max > 0 ? (
            <div
              className="absolute top-0 bottom-0 bg-[var(--accent)]"
              style={{
                left: `${Math.min(50, percent)}%`,
                width: `${Math.abs(percent - 50)}%`,
              }}
            />
          ) : (
            <div
              className="h-full bg-[var(--accent)]"
              style={{ width: `${percent}%` }}
            />
          )}
        </div>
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
          className="studio-range relative z-10 w-full h-4 m-0"
          aria-label={label}
        />
      </div>
    </div>
  );
};

interface StudioToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const StudioToggle: React.FC<StudioToggleProps> = ({
  label,
  checked,
  onChange,
}) => (
  <label className="flex items-center justify-between py-0.5 cursor-pointer group">
    <span className="text-[11px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
      {label}
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-8 h-[18px] p-0.5 rounded-[var(--radius-ui)] border transition-colors flex items-center ${
        checked
          ? 'bg-[var(--accent)] border-[var(--accent)] justify-end'
          : 'bg-[var(--bg-recessed)] border-[var(--border-subtle)] justify-start'
      }`}
    >
      <span
        className={`w-3 h-3 rounded-[2px] transition-colors ${
          checked ? 'bg-[var(--text-on-accent)]' : 'bg-[var(--text-muted)]'
        }`}
      />
    </button>
  </label>
);

interface CollapsibleSectionProps {
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  badge,
  defaultOpen = true,
  rightSlot,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-b border-[var(--border-subtle)]">
      <div className="flex items-center justify-between px-3 py-2 bg-[var(--bg-panel)]">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1.5 text-left flex-1 min-w-0 group"
        >
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] shrink-0" />
          )}
          <span className="font-theme-display text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-primary)] truncate">
            {title}
          </span>
          {badge && (
            <span className="font-mono text-[9.5px] px-1.5 py-0.2 bg-[var(--accent-soft)] text-[var(--accent)] rounded-[var(--radius-ui)]">
              {badge}
            </span>
          )}
        </button>
        {rightSlot && <div className="shrink-0 ml-2">{rightSlot}</div>}
      </div>
      {open && <div className="px-3 pb-3 pt-1 space-y-2.5">{children}</div>}
    </section>
  );
};

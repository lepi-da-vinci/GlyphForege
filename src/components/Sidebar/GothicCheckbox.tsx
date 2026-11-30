import React from 'react';

interface GothicCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const GothicCheckbox: React.FC<GothicCheckboxProps> = ({
  label,
  checked,
  onChange,
}) => {
  return (
    <label className="flex items-center justify-between py-0.5 cursor-pointer group">
      <span className="text-[11.5px] font-semibold text-[#6E5A53] group-hover:text-[#231919] transition-colors">
        {label}
      </span>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-[18px] h-[18px] flex items-center justify-center border transition-colors ${
          checked
            ? 'bg-[#F7F1EB] border-[#8C3B3B]'
            : 'bg-[#F7F1EB] border-[#C5B4A7] group-hover:border-[#8C3B3B]'
        }`}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="w-3 h-3 text-[#8C3B3B]" aria-hidden="true">
            <path
              d="M2 2 L10 10 M10 2 L2 10"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="square"
            />
          </svg>
        )}
      </button>
    </label>
  );
};

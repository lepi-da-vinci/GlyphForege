import React from 'react';
import { Play } from 'lucide-react';
import { EFFECT_LIST } from '../../engine/effects';
import { EffectType } from '../../types/studio';
import { CollapsibleSection } from '../ui/StudioControls';

interface EffectsListProps {
  activeEffect: EffectType;
  onSelectEffect: (type: EffectType) => void;
}

export const EffectsList: React.FC<EffectsListProps> = ({
  activeEffect,
  onSelectEffect,
}) => {
  return (
    <CollapsibleSection title="Effects" badge={`${EFFECT_LIST.length}`} defaultOpen>
      <div className="grid grid-cols-2 gap-1">
        {EFFECT_LIST.map((fx) => {
          const active = fx.id === activeEffect;
          const anim =
            fx.id === 'matrix-rain' || fx.id === 'vhs' || fx.id === 'glitch-slice';
          return (
            <button
              key={fx.id}
              type="button"
              onClick={() => onSelectEffect(fx.id)}
              className={`px-2 py-1.5 rounded-[var(--radius-ui)] border text-left text-[10.5px] font-medium flex items-center justify-between gap-1 transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)] font-semibold'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span className="truncate">{fx.name}</span>
              {anim && (
                <Play
                  className={`w-2.5 h-2.5 shrink-0 ${
                    active ? 'text-[var(--text-on-accent)]' : 'text-[var(--accent)]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </CollapsibleSection>
  );
};

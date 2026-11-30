import { ThemeId } from '../types/studio';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  swatches: [string, string, string];
}

export const STUDIO_THEMES: ThemeDefinition[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Pro',
    tagline: 'Minimalist Pitch-Black Studio',
    swatches: ['#09090B', '#18181B', '#FAFAFA'],
  },
  {
    id: 'gothic',
    name: 'Retro Gothic',
    tagline: 'Cream Parchment & Deep Crimson',
    swatches: ['#EFE6DD', '#8C3B3B', '#231919'],
  },
  {
    id: 'terminal',
    name: 'Phosphor CRT',
    tagline: 'Matrix Green Terminal',
    swatches: ['#040A05', '#0A160C', '#00FF66'],
  },
  {
    id: 'cyber-amber',
    name: 'Cyber Amber',
    tagline: 'Midnight Slate & Amber Glow',
    swatches: ['#0B0D14', '#141824', '#FF8A00'],
  },
  {
    id: 'daylight',
    name: 'Studio Daylight',
    tagline: 'Architectural Light & Indigo',
    swatches: ['#F4F4F6', '#FFFFFF', '#4F46E5'],
  },
];

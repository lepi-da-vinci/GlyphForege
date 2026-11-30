import { CharSetPresetId } from '../types/studio';

export interface CharSetOption {
  id: CharSetPresetId;
  label: string;
  chars: string;
}

export const CHAR_SET_OPTIONS: CharSetOption[] = [
  { id: 'STANDARD', label: 'STANDARD', chars: ' .:-=+*#%@' },
  {
    id: 'DETAILED',
    label: 'DETAILED',
    chars: ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',
  },
  { id: 'BLOCKS', label: 'BLOCKS', chars: ' ░▒▓█' },
  { id: 'BINARY', label: 'BINARY', chars: ' 01' },
  { id: 'MINIMAL', label: 'MINIMAL', chars: ' .oO@' },
  {
    id: 'ALPHABETIC',
    label: 'ALPHABETIC',
    chars: ' abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  },
  { id: 'NUMERIC', label: 'NUMERIC', chars: ' 0123456789' },
  { id: 'MATH', label: 'MATH', chars: ' +-=*/<>^~%#∑∏∫∞' },
  { id: 'SYMBOLS', label: 'SYMBOLS', chars: ' .,:;!¡?¿*#&$@§¶' },
  { id: 'CUSTOM', label: 'CUSTOM', chars: ' .:-=+*#%@' },
];

export function resolveCharSetString(
  id: CharSetPresetId,
  customChars: string
): string {
  if (id === 'CUSTOM') {
    return customChars.length > 0 ? customChars : ' .:-=+*#%@';
  }
  return CHAR_SET_OPTIONS.find((c) => c.id === id)?.chars ?? ' .:-=+*#%@';
}

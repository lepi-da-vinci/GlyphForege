import { useCallback, useRef, useState } from 'react';
import {
  buildConfigFromPreset,
  CHARACTER_SETS,
  COLOR_PALETTES,
  createPaletteItems,
  DEFAULT_FILTERS,
  getInitialStudioConfig,
  STUDIO_PRESETS,
} from '../constants/presets';
import {
  AsciiSettings,
  CharacterCategoryId,
  ColorSettings,
  FilterConfig,
  PaletteCategoryId,
  PaletteColorItem,
  PresetCategoryId,
  StudioConfig,
} from '../types/studio';

const MAX_HISTORY = 50;

function cloneConfig(cfg: StudioConfig): StudioConfig {
  return {
    presetCategory: cfg.presetCategory,
    presetName: cfg.presetName,
    ascii: { ...cfg.ascii },
    color: {
      ...cfg.color,
      colors: cfg.color.colors.map((c) => ({ ...c })),
    },
    filters: { ...cfg.filters },
  };
}

function randomHex(): string {
  const r = Math.floor(25 + Math.random() * 225);
  const g = Math.floor(25 + Math.random() * 225);
  const b = Math.floor(25 + Math.random() * 225);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
}

export function useStudioStore() {
  const [config, setConfig] = useState<StudioConfig>(() => getInitialStudioConfig());
  const [past, setPast] = useState<StudioConfig[]>([]);
  const [future, setFuture] = useState<StudioConfig[]>([]);

  // Transaction snapshot stored before a continuous slider drag begins
  const dragOriginRef = useRef<StudioConfig | null>(null);
  const latestConfigRef = useRef<StudioConfig>(config);
  latestConfigRef.current = config;

  const commitChange = useCallback((updater: (prev: StudioConfig) => StudioConfig) => {
    setConfig((prev) => {
      const next = updater(prev);
      setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), cloneConfig(prev)]);
      setFuture([]);
      return next;
    });
  }, []);

  /**
   * Live update during slider drag (60 FPS, does NOT flood undo history).
   */
  const beginTransaction = useCallback(() => {
    if (!dragOriginRef.current) {
      dragOriginRef.current = cloneConfig(latestConfigRef.current);
    }
  }, []);

  const endTransaction = useCallback(() => {
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    if (!origin) return;
    if (JSON.stringify(origin) !== JSON.stringify(latestConfigRef.current)) {
      setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), origin]);
      setFuture([]);
    }
  }, []);

  const updateLive = useCallback((updater: (prev: StudioConfig) => StudioConfig) => {
    setConfig(updater);
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [cloneConfig(latestConfigRef.current), ...f.slice(0, MAX_HISTORY - 1)]);
      setConfig(cloneConfig(previous));
      return prevPast.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), cloneConfig(latestConfigRef.current)]);
      setConfig(cloneConfig(next));
      return prevFuture.slice(1);
    });
  }, []);

  const resetAll = useCallback(() => {
    commitChange(() => getInitialStudioConfig());
  }, [commitChange]);

  // --- Preset Controls ---
  const setPresetCategory = useCallback(
    (category: PresetCategoryId) => {
      const matching = STUDIO_PRESETS.filter((p) => p.category === category);
      if (matching.length === 0) return;
      commitChange((prev) =>
        buildConfigFromPreset(matching[0], true, prev.ascii.injectCharacters)
      );
    },
    [commitChange]
  );

  const setPresetByName = useCallback(
    (name: string) => {
      const found = STUDIO_PRESETS.find((p) => p.name === name);
      if (!found) return;
      commitChange((prev) =>
        buildConfigFromPreset(found, true, prev.ascii.injectCharacters)
      );
    },
    [commitChange]
  );

  const randomizePreset = useCallback(() => {
    commitChange((prev) => {
      const candidates = STUDIO_PRESETS.filter((p) => p.name !== prev.presetName);
      const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? STUDIO_PRESETS[0];
      return buildConfigFromPreset(pick, true, prev.ascii.injectCharacters);
    });
  }, [commitChange]);

  // --- ASCII Controls ---
  const patchAscii = useCallback(
    (patch: Partial<AsciiSettings>, transactional = false) => {
      const fn = (prev: StudioConfig): StudioConfig => ({
        ...prev,
        ascii: { ...prev.ascii, ...patch },
      });
      if (transactional) {
        updateLive(fn);
      } else {
        commitChange(fn);
      }
    },
    [commitChange, updateLive]
  );

  const setCharacterCategory = useCallback(
    (category: CharacterCategoryId) => {
      const sets = CHARACTER_SETS.filter((s) => s.category === category);
      const first = sets[0];
      if (!first) return;
      commitChange((prev) => ({
        ...prev,
        ascii: {
          ...prev.ascii,
          characterCategory: category,
          characterSetName: first.name,
          characterSet: first.chars,
        },
      }));
    },
    [commitChange]
  );

  const setCharacterSetByName = useCallback(
    (name: string) => {
      const found = CHARACTER_SETS.find((s) => s.name === name);
      if (!found) return;
      commitChange((prev) => ({
        ...prev,
        ascii: {
          ...prev.ascii,
          characterCategory: found.category,
          characterSetName: found.name,
          characterSet: found.chars,
        },
      }));
    },
    [commitChange]
  );

  const randomizeCharacterSet = useCallback(() => {
    commitChange((prev) => {
      const others = CHARACTER_SETS.filter((s) => s.name !== prev.ascii.characterSetName);
      const pick = others[Math.floor(Math.random() * others.length)] ?? CHARACTER_SETS[0];
      return {
        ...prev,
        ascii: {
          ...prev.ascii,
          characterCategory: pick.category,
          characterSetName: pick.name,
          characterSet: pick.chars,
        },
      };
    });
  }, [commitChange]);

  // --- Color & Palette Controls ---
  const patchColor = useCallback(
    (patch: Partial<ColorSettings>, transactional = false) => {
      const fn = (prev: StudioConfig): StudioConfig => ({
        ...prev,
        color: { ...prev.color, ...patch },
      });
      if (transactional) {
        updateLive(fn);
      } else {
        commitChange(fn);
      }
    },
    [commitChange, updateLive]
  );

  const applyPaletteColorsRespectingLocks = (
    prevColors: PaletteColorItem[],
    nextHexes: string[]
  ): PaletteColorItem[] => {
    const fresh = createPaletteItems(nextHexes);
    return fresh.map((item, idx) => {
      const existing = prevColors[idx];
      if (existing && existing.locked) {
        return { ...existing };
      }
      return item;
    });
  };

  const setPaletteCategory = useCallback(
    (category: PaletteCategoryId) => {
      const matching = COLOR_PALETTES.filter((p) => p.category === category);
      const first = matching[0];
      if (!first) return;
      commitChange((prev) => {
        const nextColors = applyPaletteColorsRespectingLocks(prev.color.colors, first.colors);
        return {
          ...prev,
          color: {
            ...prev.color,
            paletteCategory: first.category,
            paletteName: first.name,
            colors: nextColors,
            colorDepth: Math.min(nextColors.length, Math.max(1, prev.color.colorDepth)),
          },
        };
      });
    },
    [commitChange]
  );

  const setPaletteByName = useCallback(
    (name: string) => {
      const found = COLOR_PALETTES.find((p) => p.name === name);
      if (!found) return;
      commitChange((prev) => {
        const nextColors = applyPaletteColorsRespectingLocks(prev.color.colors, found.colors);
        return {
          ...prev,
          color: {
            ...prev.color,
            paletteCategory: found.category,
            paletteName: found.name,
            colors: nextColors,
            colorDepth: Math.min(nextColors.length, Math.max(1, prev.color.colorDepth)),
          },
        };
      });
    },
    [commitChange]
  );

  const randomizePalette = useCallback(() => {
    commitChange((prev) => {
      const hasLocked = prev.color.colors.some((c) => c.locked);
      if (hasLocked) {
        // Randomize only unlocked color slots while preserving locked swatches
        const nextColors = prev.color.colors.map((c) =>
          c.locked ? c : { ...c, hex: randomHex() }
        );
        return {
          ...prev,
          color: {
            ...prev.color,
            paletteName: 'Custom Mix',
            colors: nextColors,
          },
        };
      }
      const others = COLOR_PALETTES.filter((p) => p.name !== prev.color.paletteName);
      const pick = others[Math.floor(Math.random() * others.length)] ?? COLOR_PALETTES[0];
      const nextColors = createPaletteItems(pick.colors);
      return {
        ...prev,
        color: {
          ...prev.color,
          paletteCategory: pick.category,
          paletteName: pick.name,
          colors: nextColors,
          colorDepth: nextColors.length,
        },
      };
    });
  }, [commitChange]);

  const updatePaletteColor = useCallback(
    (id: string, hex: string, transactional = false) => {
      const fn = (prev: StudioConfig): StudioConfig => ({
        ...prev,
        color: {
          ...prev.color,
          colors: prev.color.colors.map((c) => (c.id === id ? { ...c, hex: hex.toUpperCase() } : c)),
        },
      });
      if (transactional) {
        updateLive(fn);
      } else {
        commitChange(fn);
      }
    },
    [commitChange, updateLive]
  );

  const togglePaletteLock = useCallback(
    (id: string) => {
      commitChange((prev) => ({
        ...prev,
        color: {
          ...prev.color,
          colors: prev.color.colors.map((c) =>
            c.id === id ? { ...c, locked: !c.locked } : c
          ),
        },
      }));
    },
    [commitChange]
  );

  const removePaletteColor = useCallback(
    (id: string) => {
      commitChange((prev) => {
        if (prev.color.colors.length <= 1) return prev;
        const nextColors = prev.color.colors.filter((c) => c.id !== id);
        return {
          ...prev,
          color: {
            ...prev.color,
            colors: nextColors,
            colorDepth: Math.min(prev.color.colorDepth, nextColors.length),
          },
        };
      });
    },
    [commitChange]
  );

  const addPaletteColor = useCallback(() => {
    commitChange((prev) => {
      if (prev.color.colors.length >= 16) return prev;
      const newItem = createPaletteItems([randomHex()])[0];
      const nextColors = [...prev.color.colors, newItem];
      return {
        ...prev,
        color: {
          ...prev.color,
          colors: nextColors,
          colorDepth: nextColors.length,
        },
      };
    });
  }, [commitChange]);

  const importPaletteColors = useCallback(
    (hexes: string[], name?: string) => {
      commitChange((prev) => {
        const nextColors = createPaletteItems(hexes);
        return {
          ...prev,
          color: {
            ...prev.color,
            paletteName: name || 'Imported Palette',
            colors: nextColors,
            colorDepth: nextColors.length,
          },
        };
      });
    },
    [commitChange]
  );

  // --- Filter Controls ---
  const patchFilters = useCallback(
    (patch: Partial<FilterConfig>, transactional = false) => {
      const fn = (prev: StudioConfig): StudioConfig => ({
        ...prev,
        filters: { ...prev.filters, ...patch },
      });
      if (transactional) {
        updateLive(fn);
      } else {
        commitChange(fn);
      }
    },
    [commitChange, updateLive]
  );

  const resetAllFilters = useCallback(() => {
    commitChange((prev) => ({
      ...prev,
      filters: { ...DEFAULT_FILTERS, noiseSeed: prev.filters.noiseSeed },
    }));
  }, [commitChange]);

  return {
    config,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    resetAll,
    beginTransaction,
    endTransaction,
    setPresetCategory,
    setPresetByName,
    randomizePreset,
    patchAscii,
    setCharacterCategory,
    setCharacterSetByName,
    randomizeCharacterSet,
    patchColor,
    setPaletteCategory,
    setPaletteByName,
    randomizePalette,
    updatePaletteColor,
    togglePaletteLock,
    removePaletteColor,
    addPaletteColor,
    importPaletteColors,
    patchFilters,
    resetAllFilters,
  };
}

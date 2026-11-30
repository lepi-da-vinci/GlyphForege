import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildDocumentFromPreset,
  COLOR_PALETTES,
  createEffectLayer,
  createPaletteItems,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_LAYER_TRANSFORM,
  DEFAULT_POST_PROCESS,
  getDefaultEffectSettings,
  getInitialStudioDocument,
  STUDIO_PRESETS,
} from '../constants/presets';
import { createSampleAsset, createThumbnailDataUrl } from '../engine/sampleGenerator';
import {
  AdjustmentConfig,
  BlendMode,
  CanvasConfig,
  ColorConfig,
  EffectLayer,
  EffectType,
  LayerTransform,
  PaletteCategoryId,
  PostProcessConfig,
  ProjectImageAsset,
  ProjectTab,
  SampleArtId,
  SavedCustomPreset,
  SerializedGlyphForgeProject,
  StudioDocument,
  StudioPresetDefinition,
} from '../types/studio';

const MAX_HISTORY = 50;
const CUSTOM_PRESETS_KEY = 'glyphforge:custom-presets:v2';

let projectSeq = 1;
let assetSeq = 1;

function cloneDoc(doc: StudioDocument): StudioDocument {
  return JSON.parse(JSON.stringify(doc)) as StudioDocument;
}

function randomHex(): string {
  const r = Math.floor(25 + Math.random() * 225);
  const g = Math.floor(25 + Math.random() * 225);
  const b = Math.floor(25 + Math.random() * 225);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`.toUpperCase();
}

function loadCustomPresets(): SavedCustomPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function decodeDataUrlToAsset(
  dataUrl: string,
  fileName: string,
  explicitId?: string
): Promise<ProjectImageAsset> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      resolve({
        id: explicitId ?? `asset-${assetSeq++}-${Date.now().toString(36)}`,
        kind: 'file',
        name: fileName,
        width,
        height,
        dataUrl,
        thumbnailUrl: createThumbnailDataUrl(img, 96),
        image: img,
      });
    };
    img.onerror = () => reject(new Error(`Failed to decode image: ${fileName}`));
    img.src = dataUrl;
  });
}

function createInitialProjectTab(
  initialAsset?: ProjectImageAsset,
  title?: string,
  document?: StudioDocument
): ProjectTab {
  const asset = initialAsset ?? createSampleAsset('crowned-skull', `sample-skull-${assetSeq++}`);
  const cleanTitle =
    title ?? asset.name.replace(/\.(sample|png|jpe?g|webp|gif|bmp)$/i, '');
  return {
    id: `proj-${projectSeq++}-${Date.now().toString(36)}`,
    title: cleanTitle || `Project ${projectSeq}`,
    primaryAssetId: asset.id,
    assets: [asset],
    document: document ? cloneDoc(document) : getInitialStudioDocument(),
    past: [],
    future: [],
    viewport: { zoom: 0.65, panX: 0, panY: 0, hasFitted: false },
  };
}

export function useStudioStore() {
  const [projects, setProjects] = useState<ProjectTab[]>(() => [
    createInitialProjectTab(),
  ]);
  const [activeProjectId, setActiveProjectId] = useState<string>(
    () => projects[0]?.id ?? ''
  );
  const [customPresets, setCustomPresets] = useState<SavedCustomPreset[]>(() =>
    loadCustomPresets()
  );

  // Sync activeProjectId fallback cleanly
  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const doc = activeProject.document;
  const activeLayer: EffectLayer =
    doc.layers.find((l) => l.id === doc.activeLayerId) ?? doc.layers[0];
  const primaryAsset: ProjectImageAsset =
    activeProject.assets.find((a) => a.id === activeProject.primaryAssetId) ??
    activeProject.assets[0];

  const dragOriginRef = useRef<{ projectId: string; doc: StudioDocument } | null>(null);
  const latestProjectRef = useRef<ProjectTab>(activeProject);
  latestProjectRef.current = activeProject;

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(customPresets));
    } catch {
      // ignore storage quota errors
    }
  }, [customPresets]);

  // --- Core Project Mutation Helpers ---
  const updateActiveProject = useCallback(
    (updater: (proj: ProjectTab) => ProjectTab) => {
      const targetId = latestProjectRef.current.id;
      setProjects((prev) => prev.map((p) => (p.id === targetId ? updater(p) : p)));
    },
    []
  );

  const commitDocChange = useCallback(
    (updater: (prev: StudioDocument) => StudioDocument) => {
      updateActiveProject((proj) => {
        const nextDoc = updater(proj.document);
        return {
          ...proj,
          document: nextDoc,
          past: [...proj.past.slice(-(MAX_HISTORY - 1)), cloneDoc(proj.document)],
          future: [],
        };
      });
    },
    [updateActiveProject]
  );

  const updateDocLive = useCallback(
    (updater: (prev: StudioDocument) => StudioDocument) => {
      updateActiveProject((proj) => ({
        ...proj,
        document: updater(proj.document),
      }));
    },
    [updateActiveProject]
  );

  const applyDocMutation = useCallback(
    (updater: (prev: StudioDocument) => StudioDocument, transactional = false) => {
      if (transactional) {
        updateDocLive(updater);
      } else {
        commitDocChange(updater);
      }
    },
    [commitDocChange, updateDocLive]
  );

  const beginTransaction = useCallback(() => {
    if (!dragOriginRef.current) {
      dragOriginRef.current = {
        projectId: latestProjectRef.current.id,
        doc: cloneDoc(latestProjectRef.current.document),
      };
    }
  }, []);

  const endTransaction = useCallback(() => {
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    if (!origin) return;
    if (
      origin.projectId === latestProjectRef.current.id &&
      JSON.stringify(origin.doc) !== JSON.stringify(latestProjectRef.current.document)
    ) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === origin.projectId
            ? {
                ...p,
                past: [...p.past.slice(-(MAX_HISTORY - 1)), origin.doc],
                future: [],
              }
            : p
        )
      );
    }
  }, []);

  const undo = useCallback(() => {
    updateActiveProject((proj) => {
      if (proj.past.length === 0) return proj;
      const previous = proj.past[proj.past.length - 1];
      return {
        ...proj,
        document: cloneDoc(previous),
        past: proj.past.slice(0, -1),
        future: [cloneDoc(proj.document), ...proj.future.slice(0, MAX_HISTORY - 1)],
      };
    });
  }, [updateActiveProject]);

  const redo = useCallback(() => {
    updateActiveProject((proj) => {
      if (proj.future.length === 0) return proj;
      const next = proj.future[0];
      return {
        ...proj,
        document: cloneDoc(next),
        past: [...proj.past.slice(-(MAX_HISTORY - 1)), cloneDoc(proj.document)],
        future: proj.future.slice(1),
      };
    });
  }, [updateActiveProject]);

  // --- Multi-Tab Project Management (Photoshop-style Document Tabs) ---
  const selectProject = useCallback((id: string) => {
    dragOriginRef.current = null;
    setActiveProjectId(id);
  }, []);

  const createNewProject = useCallback(
    (initialAsset?: ProjectImageAsset, title?: string, document?: StudioDocument) => {
      const nextTab = createInitialProjectTab(initialAsset, title, document);
      setProjects((prev) => [...prev, nextTab]);
      setActiveProjectId(nextTab.id);
      return nextTab;
    },
    []
  );

  const duplicateProject = useCallback((id: string) => {
    setProjects((prev) => {
      const src = prev.find((p) => p.id === id);
      if (!src) return prev;
      const copy: ProjectTab = {
        ...src,
        id: `proj-${projectSeq++}-${Date.now().toString(36)}`,
        title: `${src.title} Copy`,
        assets: [...src.assets],
        document: cloneDoc(src.document),
        past: [],
        future: [],
        viewport: { ...src.viewport },
      };
      setActiveProjectId(copy.id);
      return [...prev, copy];
    });
  }, []);

  const closeProject = useCallback((id: string) => {
    setProjects((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((p) => p.id === id);
      if (idx === -1) return prev;
      const next = prev.filter((p) => p.id !== id);
      if (latestProjectRef.current.id === id) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0];
        setActiveProjectId(fallback.id);
      }
      return next;
    });
  }, []);

  const renameProject = useCallback((id: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, title: clean } : p)));
  }, []);

  const updateActiveViewport = useCallback(
    (zoom: number, panX: number, panY: number, hasFitted = true) => {
      updateActiveProject((proj) => ({
        ...proj,
        viewport: { zoom, panX, panY, hasFitted },
      }));
    },
    [updateActiveProject]
  );

  // --- Multi-Image Project Media Bin Management ---
  const addAssetsToActiveProject = useCallback(
    (newAssets: ProjectImageAsset[], mode: 'bin' | 'layer' | 'base' = 'layer') => {
      if (newAssets.length === 0) return;
      updateActiveProject((proj) => {
        const nextAssets = [...proj.assets, ...newAssets];

        if (mode === 'bin') {
          return { ...proj, assets: nextAssets };
        }

        if (mode === 'base') {
          const primary = newAssets[0];
          return {
            ...proj,
            primaryAssetId: primary.id,
            assets: nextAssets,
            viewport: { ...proj.viewport, hasFitted: false },
          };
        }

        // mode === 'layer': keep existing canvas intact AND add each new image as a blended Photoshop layer!
        const createdLayers = newAssets.map((asset) =>
          createEffectLayer('ascii', {
            name: asset.name.replace(/\.(png|jpe?g|webp|gif|bmp|sample)$/i, ''),
            sourceAssetId: asset.id,
            blendMode: 'screen',
            opacity: 0.9,
            transform: { ...DEFAULT_LAYER_TRANSFORM, scale: 85 },
          })
        );
        const nextDoc: StudioDocument = {
          ...proj.document,
          layers: [...proj.document.layers, ...createdLayers],
          activeLayerId: createdLayers[createdLayers.length - 1].id,
        };
        return {
          ...proj,
          assets: nextAssets,
          document: nextDoc,
          past: [...proj.past.slice(-(MAX_HISTORY - 1)), cloneDoc(proj.document)],
          future: [],
        };
      });
    },
    [updateActiveProject]
  );

  const addSampleToActiveProject = useCallback(
    (sampleId: SampleArtId, mode: 'base' | 'layer' = 'base') => {
      const existing = latestProjectRef.current.assets.find(
        (a) => a.kind === 'sample' && a.sampleId === sampleId
      );
      if (existing) {
        if (mode === 'base') {
          updateActiveProject((proj) => ({
            ...proj,
            primaryAssetId: existing.id,
            viewport: { ...proj.viewport, hasFitted: false },
          }));
        } else {
          commitDocChange((prev) => {
            const newLayer = createEffectLayer('ascii', {
              name: existing.name.replace('.sample', ''),
              sourceAssetId: existing.id,
              blendMode: 'screen',
              opacity: 0.85,
              transform: { ...DEFAULT_LAYER_TRANSFORM, scale: 85 },
            });
            return {
              ...prev,
              layers: [...prev.layers, newLayer],
              activeLayerId: newLayer.id,
            };
          });
        }
        return;
      }

      const fresh = createSampleAsset(sampleId, `sample-${sampleId}-${assetSeq++}`);
      addAssetsToActiveProject([fresh], mode);
    },
    [addAssetsToActiveProject, commitDocChange, updateActiveProject]
  );

  const setPrimaryAsset = useCallback(
    (assetId: string) => {
      updateActiveProject((proj) => {
        if (!proj.assets.some((a) => a.id === assetId)) return proj;
        return {
          ...proj,
          primaryAssetId: assetId,
          viewport: { ...proj.viewport, hasFitted: false },
        };
      });
    },
    [updateActiveProject]
  );

  const addAssetAsLayer = useCallback(
    (assetId: string) => {
      const asset = latestProjectRef.current.assets.find((a) => a.id === assetId);
      if (!asset) return;
      commitDocChange((prev) => {
        const layer = createEffectLayer('ascii', {
          name: asset.name.replace(/\.(png|jpe?g|webp|gif|bmp|sample)$/i, ''),
          sourceAssetId: asset.id,
          blendMode: 'screen',
          opacity: 0.9,
          transform: { ...DEFAULT_LAYER_TRANSFORM, scale: 85 },
        });
        return {
          ...prev,
          layers: [...prev.layers, layer],
          activeLayerId: layer.id,
        };
      });
    },
    [commitDocChange]
  );

  const removeAssetFromProject = useCallback(
    (assetId: string) => {
      updateActiveProject((proj) => {
        if (proj.assets.length <= 1) return proj;
        const remaining = proj.assets.filter((a) => a.id !== assetId);
        const nextPrimary =
          proj.primaryAssetId === assetId ? remaining[0].id : proj.primaryAssetId;
        const nextDoc: StudioDocument = {
          ...proj.document,
          layers: proj.document.layers.map((l) =>
            l.sourceAssetId === assetId ? { ...l, sourceAssetId: undefined } : l
          ),
        };
        return {
          ...proj,
          primaryAssetId: nextPrimary,
          assets: remaining,
          document: nextDoc,
        };
      });
    },
    [updateActiveProject]
  );

  // --- Save & Open Full .gforge Project Files ---
  const serializeActiveProject = useCallback((): string => {
    const proj = latestProjectRef.current;
    const payload: SerializedGlyphForgeProject = {
      format: 'glyphforge-project',
      version: 2,
      title: proj.title,
      primaryAssetId: proj.primaryAssetId,
      assets: proj.assets.map((a) => ({
        id: a.id,
        kind: a.kind,
        sampleId: a.sampleId,
        name: a.name,
        width: a.width,
        height: a.height,
        dataUrl: a.dataUrl,
      })),
      document: cloneDoc(proj.document),
    };
    return JSON.stringify(payload, null, 2);
  }, []);

  const loadSerializedProject = useCallback(async (rawJson: string): Promise<string> => {
    const parsed = JSON.parse(rawJson) as Partial<SerializedGlyphForgeProject>;
    if (
      parsed.format !== 'glyphforge-project' ||
      !Array.isArray(parsed.assets) ||
      !parsed.document
    ) {
      throw new Error('Invalid .gforge project file.');
    }

    const hydratedAssets: ProjectImageAsset[] = [];
    for (const a of parsed.assets) {
      if (a.kind === 'sample' && a.sampleId) {
        hydratedAssets.push(createSampleAsset(a.sampleId, a.id));
      } else if (a.dataUrl) {
        hydratedAssets.push(await decodeDataUrlToAsset(a.dataUrl, a.name, a.id));
      }
    }

    if (hydratedAssets.length === 0) {
      hydratedAssets.push(createSampleAsset('crowned-skull'));
    }

    const normalizedDoc: StudioDocument = {
      ...parsed.document,
      layers: parsed.document.layers.map((l) => ({
        ...l,
        transform: { ...DEFAULT_LAYER_TRANSFORM, ...(l.transform ?? {}) },
      })),
    };

    const newTab: ProjectTab = {
      id: `proj-${projectSeq++}-${Date.now().toString(36)}`,
      title: parsed.title || 'Loaded Project',
      primaryAssetId: hydratedAssets.some((a) => a.id === parsed.primaryAssetId)
        ? (parsed.primaryAssetId as string)
        : hydratedAssets[0].id,
      assets: hydratedAssets,
      document: normalizedDoc,
      past: [],
      future: [],
      viewport: { zoom: 0.65, panX: 0, panY: 0, hasFitted: false },
    };

    setProjects((prev) => [...prev, newTab]);
    setActiveProjectId(newTab.id);
    return newTab.title;
  }, []);

  // --- Layer Stack Operations ---
  const updateActiveLayer = useCallback(
    (updater: (layer: EffectLayer) => EffectLayer, transactional = false) => {
      applyDocMutation(
        (prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === prev.activeLayerId ? updater(l) : l
          ),
        }),
        transactional
      );
    },
    [applyDocMutation]
  );

  const updateLayerById = useCallback(
    (id: string, updater: (layer: EffectLayer) => EffectLayer, transactional = false) => {
      applyDocMutation(
        (prev) => ({
          ...prev,
          layers: prev.layers.map((l) => (l.id === id ? updater(l) : l)),
        }),
        transactional
      );
    },
    [applyDocMutation]
  );

  const selectLayer = useCallback(
    (id: string) => {
      updateDocLive((prev) => ({ ...prev, activeLayerId: id }));
    },
    [updateDocLive]
  );

  const addLayer = useCallback(
    (effectType: EffectType = 'ascii', blendMode: BlendMode = 'screen') => {
      commitDocChange((prev) => {
        const nextLayer = createEffectLayer(effectType, {
          blendMode: prev.layers.length === 0 ? 'source-over' : blendMode,
          opacity: prev.layers.length === 0 ? 1 : 0.85,
        });
        return {
          ...prev,
          layers: [...prev.layers, nextLayer],
          activeLayerId: nextLayer.id,
        };
      });
    },
    [commitDocChange]
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      commitDocChange((prev) => {
        const idx = prev.layers.findIndex((l) => l.id === id);
        if (idx === -1) return prev;
        const src = prev.layers[idx];
        const copy = createEffectLayer(src.effectType, {
          name: `${src.name} Copy`,
          visible: src.visible,
          opacity: src.opacity,
          blendMode: src.blendMode,
          sourceAssetId: src.sourceAssetId,
          transform: { ...src.transform },
          effectSettings: JSON.parse(JSON.stringify(src.effectSettings)),
          adjustments: { ...src.adjustments },
          colorConfig: {
            ...src.colorConfig,
            colors: src.colorConfig.colors.map((c) => ({ ...c })),
          },
        });
        const nextLayers = [...prev.layers];
        nextLayers.splice(idx + 1, 0, copy);
        return { ...prev, layers: nextLayers, activeLayerId: copy.id };
      });
    },
    [commitDocChange]
  );

  const deleteLayer = useCallback(
    (id: string) => {
      commitDocChange((prev) => {
        if (prev.layers.length <= 1) return prev;
        const nextLayers = prev.layers.filter((l) => l.id !== id);
        const nextActive =
          prev.activeLayerId === id
            ? nextLayers[nextLayers.length - 1].id
            : prev.activeLayerId;
        return { ...prev, layers: nextLayers, activeLayerId: nextActive };
      });
    },
    [commitDocChange]
  );

  const moveLayer = useCallback(
    (id: string, delta: -1 | 1) => {
      commitDocChange((prev) => {
        const idx = prev.layers.findIndex((l) => l.id === id);
        const target = idx + delta;
        if (idx === -1 || target < 0 || target >= prev.layers.length) return prev;
        const nextLayers = [...prev.layers];
        const [moved] = nextLayers.splice(idx, 1);
        nextLayers.splice(target, 0, moved);
        return { ...prev, layers: nextLayers };
      });
    },
    [commitDocChange]
  );

  const toggleLayerVisibility = useCallback(
    (id: string) => {
      updateLayerById(id, (l) => ({ ...l, visible: !l.visible }));
    },
    [updateLayerById]
  );

  const setLayerOpacity = useCallback(
    (id: string, opacity: number, transactional = true) => {
      updateLayerById(id, (l) => ({ ...l, opacity }), transactional);
    },
    [updateLayerById]
  );

  const setLayerBlendMode = useCallback(
    (id: string, blendMode: BlendMode) => {
      updateLayerById(id, (l) => ({ ...l, blendMode }));
    },
    [updateLayerById]
  );

  const setLayerSourceAsset = useCallback(
    (id: string, assetId?: string) => {
      updateLayerById(id, (l) => ({ ...l, sourceAssetId: assetId }));
    },
    [updateLayerById]
  );

  const patchActiveLayerTransform = useCallback(
    (patch: Partial<LayerTransform>, transactional = false) => {
      updateActiveLayer(
        (l) => ({ ...l, transform: { ...l.transform, ...patch } }),
        transactional
      );
    },
    [updateActiveLayer]
  );

  const resetActiveLayerTransform = useCallback(() => {
    updateActiveLayer((l) => ({ ...l, transform: { ...DEFAULT_LAYER_TRANSFORM } }));
  }, [updateActiveLayer]);

  const setActiveEffectType = useCallback(
    (effectType: EffectType) => {
      updateActiveLayer((l) => {
        if (l.effectType === effectType) return l;
        return {
          ...l,
          effectType,
          effectSettings: { ...getDefaultEffectSettings(effectType) },
        };
      });
    },
    [updateActiveLayer]
  );

  const patchActiveEffectSettings = useCallback(
    (patch: Record<string, unknown>, transactional = false) => {
      updateActiveLayer(
        (l) => ({ ...l, effectSettings: { ...l.effectSettings, ...patch } }),
        transactional
      );
    },
    [updateActiveLayer]
  );

  const patchActiveAdjustments = useCallback(
    (patch: Partial<AdjustmentConfig>, transactional = false) => {
      updateActiveLayer(
        (l) => ({ ...l, adjustments: { ...l.adjustments, ...patch } }),
        transactional
      );
    },
    [updateActiveLayer]
  );

  const resetActiveAdjustments = useCallback(() => {
    updateActiveLayer((l) => ({
      ...l,
      adjustments: { ...DEFAULT_ADJUSTMENTS, noiseSeed: l.adjustments.noiseSeed },
    }));
  }, [updateActiveLayer]);

  const patchActiveColor = useCallback(
    (patch: Partial<ColorConfig>, transactional = false) => {
      updateActiveLayer(
        (l) => ({ ...l, colorConfig: { ...l.colorConfig, ...patch } }),
        transactional
      );
    },
    [updateActiveLayer]
  );

  const setPaletteCategory = useCallback(
    (category: PaletteCategoryId) => {
      const first = COLOR_PALETTES.find((p) => p.category === category);
      if (!first) return;
      updateActiveLayer((l) => {
        const fresh = createPaletteItems(first.colors);
        const merged = fresh.map((item, idx) =>
          l.colorConfig.colors[idx]?.locked ? { ...l.colorConfig.colors[idx] } : item
        );
        return {
          ...l,
          colorConfig: {
            ...l.colorConfig,
            paletteCategory: first.category,
            paletteName: first.name,
            colors: merged,
            colorDepth: Math.min(merged.length, Math.max(1, l.colorConfig.colorDepth)),
          },
        };
      });
    },
    [updateActiveLayer]
  );

  const setPaletteByName = useCallback(
    (name: string) => {
      const found = COLOR_PALETTES.find((p) => p.name === name);
      if (!found) return;
      updateActiveLayer((l) => {
        const fresh = createPaletteItems(found.colors);
        const merged = fresh.map((item, idx) =>
          l.colorConfig.colors[idx]?.locked ? { ...l.colorConfig.colors[idx] } : item
        );
        return {
          ...l,
          colorConfig: {
            ...l.colorConfig,
            paletteCategory: found.category,
            paletteName: found.name,
            colors: merged,
            colorDepth: Math.min(merged.length, Math.max(1, l.colorConfig.colorDepth)),
          },
        };
      });
    },
    [updateActiveLayer]
  );

  const randomizePalette = useCallback(() => {
    updateActiveLayer((l) => {
      const hasLocked = l.colorConfig.colors.some((c) => c.locked);
      if (hasLocked) {
        return {
          ...l,
          colorConfig: {
            ...l.colorConfig,
            paletteName: 'Custom Mix',
            colors: l.colorConfig.colors.map((c) =>
              c.locked ? c : { ...c, hex: randomHex() }
            ),
          },
        };
      }
      const others = COLOR_PALETTES.filter((p) => p.name !== l.colorConfig.paletteName);
      const pick = others[Math.floor(Math.random() * others.length)] ?? COLOR_PALETTES[0];
      const next = createPaletteItems(pick.colors);
      return {
        ...l,
        colorConfig: {
          ...l.colorConfig,
          paletteCategory: pick.category,
          paletteName: pick.name,
          colors: next,
          colorDepth: next.length,
        },
      };
    });
  }, [updateActiveLayer]);

  const updatePaletteColor = useCallback(
    (id: string, hex: string, transactional = false) => {
      updateActiveLayer(
        (l) => ({
          ...l,
          colorConfig: {
            ...l.colorConfig,
            colors: l.colorConfig.colors.map((c) =>
              c.id === id ? { ...c, hex: hex.toUpperCase() } : c
            ),
          },
        }),
        transactional
      );
    },
    [updateActiveLayer]
  );

  const togglePaletteLock = useCallback(
    (id: string) => {
      updateActiveLayer((l) => ({
        ...l,
        colorConfig: {
          ...l.colorConfig,
          colors: l.colorConfig.colors.map((c) =>
            c.id === id ? { ...c, locked: !c.locked } : c
          ),
        },
      }));
    },
    [updateActiveLayer]
  );

  const removePaletteColor = useCallback(
    (id: string) => {
      updateActiveLayer((l) => {
        if (l.colorConfig.colors.length <= 1) return l;
        const next = l.colorConfig.colors.filter((c) => c.id !== id);
        return {
          ...l,
          colorConfig: {
            ...l.colorConfig,
            colors: next,
            colorDepth: Math.min(l.colorConfig.colorDepth, next.length),
          },
        };
      });
    },
    [updateActiveLayer]
  );

  const addPaletteColor = useCallback(() => {
    updateActiveLayer((l) => {
      if (l.colorConfig.colors.length >= 16) return l;
      const next = [...l.colorConfig.colors, createPaletteItems([randomHex()])[0]];
      return {
        ...l,
        colorConfig: { ...l.colorConfig, colors: next, colorDepth: next.length },
      };
    });
  }, [updateActiveLayer]);

  const importPaletteColors = useCallback(
    (hexes: string[], name?: string) => {
      updateActiveLayer((l) => {
        const next = createPaletteItems(hexes);
        return {
          ...l,
          colorConfig: {
            ...l.colorConfig,
            mode: 'palette',
            paletteName: name || 'Imported Palette',
            colors: next,
            colorDepth: next.length,
          },
        };
      });
    },
    [updateActiveLayer]
  );

  // --- Global Canvas, PostFX & Presets ---
  const patchCanvas = useCallback(
    (patch: Partial<CanvasConfig>, transactional = false) => {
      applyDocMutation(
        (prev) => ({ ...prev, canvas: { ...prev.canvas, ...patch } }),
        transactional
      );
    },
    [applyDocMutation]
  );

  const patchPostProcess = useCallback(
    (patch: Partial<PostProcessConfig>, transactional = false) => {
      applyDocMutation(
        (prev) => ({ ...prev, postProcess: { ...prev.postProcess, ...patch } }),
        transactional
      );
    },
    [applyDocMutation]
  );

  const resetPostProcess = useCallback(() => {
    commitDocChange((prev) => ({ ...prev, postProcess: { ...DEFAULT_POST_PROCESS } }));
  }, [commitDocChange]);

  const applyPreset = useCallback(
    (preset: StudioPresetDefinition) => {
      commitDocChange(() => buildDocumentFromPreset(preset));
    },
    [commitDocChange]
  );

  const applyViralBlendPreset = useCallback(() => {
    const viral =
      STUDIO_PRESETS.find((p) => p.id === 'viral-ascii-block-blend') ?? STUDIO_PRESETS[0];
    commitDocChange(() => buildDocumentFromPreset(viral));
  }, [commitDocChange]);

  const resetAll = useCallback(() => {
    commitDocChange(() => getInitialStudioDocument());
  }, [commitDocChange]);

  const saveCustomPreset = useCallback((name: string) => {
    const trimmed = name.trim() || `Custom ${new Date().toLocaleTimeString()}`;
    const entry: SavedCustomPreset = {
      id: `user-${Date.now().toString(36)}`,
      name: trimmed,
      createdAt: new Date().toISOString(),
      document: cloneDoc({
        ...latestProjectRef.current.document,
        activePresetName: trimmed,
      }),
    };
    setCustomPresets((prev) => [entry, ...prev.slice(0, 24)]);
    return entry;
  }, []);

  const deleteCustomPreset = useCallback((id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const loadCustomPreset = useCallback(
    (preset: SavedCustomPreset) => {
      commitDocChange(() => cloneDoc(preset.document));
    },
    [commitDocChange]
  );

  const importPresetDocumentJson = useCallback(
    (rawJson: string): string => {
      const parsed = JSON.parse(rawJson) as Partial<StudioDocument>;
      if (!Array.isArray(parsed.layers) || parsed.layers.length === 0) {
        throw new Error('Invalid GlyphForge preset JSON: missing layers array.');
      }
      const nextDoc: StudioDocument = {
        activePresetName: parsed.activePresetName || 'Imported Preset',
        layers: parsed.layers.map((l) => ({
          ...l,
          transform: { ...DEFAULT_LAYER_TRANSFORM, ...(l.transform ?? {}) },
        })),
        activeLayerId: parsed.activeLayerId || parsed.layers[0].id,
        canvas: { ...latestProjectRef.current.document.canvas, ...(parsed.canvas ?? {}) },
        postProcess: { ...DEFAULT_POST_PROCESS, ...(parsed.postProcess ?? {}) },
      };
      commitDocChange(() => nextDoc);
      return nextDoc.activePresetName;
    },
    [commitDocChange]
  );

  return {
    projects,
    activeProject,
    primaryAsset,
    doc,
    activeLayer,
    canUndo: activeProject.past.length > 0,
    canRedo: activeProject.future.length > 0,
    customPresets,
    undo,
    redo,
    resetAll,
    beginTransaction,
    endTransaction,
    // Project Tabs
    selectProject,
    createNewProject,
    duplicateProject,
    closeProject,
    renameProject,
    updateActiveViewport,
    // Project Multi-Image Media Bin
    addAssetsToActiveProject,
    addSampleToActiveProject,
    setPrimaryAsset,
    addAssetAsLayer,
    removeAssetFromProject,
    serializeActiveProject,
    loadSerializedProject,
    // Layers
    selectLayer,
    addLayer,
    duplicateLayer,
    deleteLayer,
    moveLayer,
    toggleLayerVisibility,
    setLayerOpacity,
    setLayerBlendMode,
    setLayerSourceAsset,
    patchActiveLayerTransform,
    resetActiveLayerTransform,
    // Active Layer Effect / Adjustments / Color
    setActiveEffectType,
    patchActiveEffectSettings,
    patchActiveAdjustments,
    resetActiveAdjustments,
    patchActiveColor,
    setPaletteCategory,
    setPaletteByName,
    randomizePalette,
    updatePaletteColor,
    togglePaletteLock,
    removePaletteColor,
    addPaletteColor,
    importPaletteColors,
    // Global Canvas & PostFX & Presets
    patchCanvas,
    patchPostProcess,
    resetPostProcess,
    applyPreset,
    applyViralBlendPreset,
    saveCustomPreset,
    deleteCustomPreset,
    loadCustomPreset,
    importPresetDocumentJson,
  };
}

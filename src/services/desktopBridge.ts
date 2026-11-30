import {
  GlyphForgeDesktopAPI,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from '../types/studio';

function getElectronApi(): GlyphForgeDesktopAPI | undefined {
  return typeof window !== 'undefined' ? window.glyphForgeAPI : undefined;
}

export function isElectronEnv(): boolean {
  return Boolean(getElectronApi()?.isElectron);
}

export async function minimizeWindow(): Promise<void> {
  await getElectronApi()?.window.minimize();
}

export async function toggleMaximizeWindow(): Promise<boolean> {
  const api = getElectronApi();
  if (!api) return false;
  return api.window.toggleMaximize();
}

export async function closeWindow(): Promise<void> {
  await getElectronApi()?.window.close();
}

export async function isWindowMaximized(): Promise<boolean> {
  const api = getElectronApi();
  if (!api) return false;
  return api.window.isMaximized();
}

export function subscribeWindowMaximized(cb: (isMax: boolean) => void): () => void {
  const api = getElectronApi();
  if (!api) return () => {};
  return api.window.onMaximizedChanged(cb);
}

function triggerWebDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function openImageDialog(multiple = false): Promise<{
  canceled: boolean;
  fileName?: string;
  dataUrl?: string;
  files?: Array<{ fileName: string; dataUrl: string }>;
}> {
  const api = getElectronApi();
  if (api) {
    return api.dialog.openImage({ multiple });
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = multiple;
    input.accept = '.png,.jpg,.jpeg,.webp,.gif,.bmp,image/*';
    input.onchange = async () => {
      const fileList = Array.from(input.files ?? []);
      if (fileList.length === 0) {
        resolve({ canceled: true, files: [] });
        return;
      }
      const files = await Promise.all(
        fileList.map(
          (file) =>
            new Promise<{ fileName: string; dataUrl: string }>((res) => {
              const reader = new FileReader();
              reader.onload = () =>
                res({ fileName: file.name, dataUrl: String(reader.result || '') });
              reader.onerror = () => res({ fileName: file.name, dataUrl: '' });
              reader.readAsDataURL(file);
            })
        )
      );
      const valid = files.filter((f) => f.dataUrl);
      if (valid.length === 0) {
        resolve({ canceled: true, files: [] });
        return;
      }
      resolve({
        canceled: false,
        fileName: valid[0].fileName,
        dataUrl: valid[0].dataUrl,
        files: valid,
      });
    };
    input.click();
  });
}

export async function savePngFile(
  defaultName: string,
  dataUrl: string
): Promise<{ canceled: boolean; filePath?: string }> {
  const api = getElectronApi();
  if (api) {
    return api.dialog.savePng({ defaultName, dataUrl });
  }
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  triggerWebDownload(blob, defaultName);
  return { canceled: false, filePath: defaultName };
}

export async function saveBinaryFile(
  defaultName: string,
  base64Data: string,
  extension: string,
  filterName: string,
  mimeType: string
): Promise<{ canceled: boolean; filePath?: string }> {
  const api = getElectronApi();
  if (api) {
    return api.dialog.saveBinary({ defaultName, base64Data, extension, filterName });
  }
  const stripped = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const binStr = atob(stripped);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  triggerWebDownload(new Blob([bytes], { type: mimeType }), defaultName);
  return { canceled: false, filePath: defaultName };
}

export async function saveTextFile(
  defaultName: string,
  content: string,
  extension: string,
  filterName: string
): Promise<{ canceled: boolean; filePath?: string }> {
  const api = getElectronApi();
  if (api) {
    return api.dialog.saveText({ defaultName, content, extension, filterName });
  }
  const mime =
    extension === 'svg'
      ? 'image/svg+xml;charset=utf-8'
      : extension === 'json'
        ? 'application/json;charset=utf-8'
        : 'text/plain;charset=utf-8';
  triggerWebDownload(new Blob([content], { type: mime }), defaultName);
  return { canceled: false, filePath: defaultName };
}

export async function loadJsonFile(kind: 'json' | 'project' = 'json'): Promise<{
  canceled: boolean;
  fileName?: string;
  content?: string;
}> {
  const api = getElectronApi();
  if (api) {
    return api.dialog.loadJson({ kind });
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = kind === 'project' ? '.gforge,.json,application/json' : '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve({ canceled: true });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          canceled: false,
          fileName: file.name,
          content: String(reader.result || ''),
        });
      };
      reader.onerror = () => resolve({ canceled: true });
      reader.readAsText(file, 'utf-8');
    };
    input.click();
  });
}

export async function copyPngToClipboard(dataUrl: string): Promise<boolean> {
  const api = getElectronApi();
  if (api) {
    const res = await api.clipboard.copyPng(dataUrl);
    return res.ok;
  }

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    if (navigator.clipboard && 'ClipboardItem' in window) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  const api = getElectronApi();
  if (api) {
    const res = await api.clipboard.copyText(text);
    return res.ok;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function getAppVersion(): Promise<string> {
  const api = getElectronApi();
  if (api?.updater) {
    return api.updater.getVersion();
  }
  return '2.0.0';
}

export async function checkForAppUpdates(): Promise<UpdateCheckResult> {
  const api = getElectronApi();
  if (api?.updater) {
    return api.updater.check();
  }
  return {
    status: 'up-to-date',
    currentVersion: '2.0.0',
    latestVersion: '2.0.0',
    releaseUrl: 'https://github.com/lepi-da-vinci/GlyphForege/releases',
  };
}

export async function downloadAndInstallUpdate(
  installerUrl: string,
  installerName: string
): Promise<{ ok: boolean; error?: string }> {
  const api = getElectronApi();
  if (api?.updater) {
    return api.updater.downloadAndInstall({ installerUrl, installerName });
  }
  window.open(installerUrl, '_blank', 'noopener,noreferrer');
  return { ok: true };
}

export async function openReleasePage(url?: string): Promise<void> {
  const api = getElectronApi();
  if (api?.updater) {
    await api.updater.openReleasePage(url);
    return;
  }
  window.open(
    url || 'https://github.com/lepi-da-vinci/GlyphForege/releases',
    '_blank',
    'noopener,noreferrer'
  );
}

export function subscribeUpdateProgress(
  cb: (progress: UpdateDownloadProgress) => void
): () => void {
  const api = getElectronApi();
  if (!api?.updater) return () => {};
  return api.updater.onProgress(cb);
}

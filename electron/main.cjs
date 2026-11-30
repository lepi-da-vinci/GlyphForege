const { app, BrowserWindow, ipcMain, dialog, clipboard, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const https = require('https');
const { spawn } = require('child_process');

const GITHUB_OWNER = 'lepi-da-vinci';
const GITHUB_REPO = 'GlyphForege';
const RELEASES_LATEST_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const ALLOWED_DOWNLOAD_HOSTS = new Set([
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

function parseSemver(v) {
  const clean = String(v || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0];
  const parts = clean.split('.').map((n) => parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function isNewerVersion(remoteVer, localVer) {
  const r = parseSemver(remoteVer);
  const l = parseSemver(localVer);
  for (let i = 0; i < 3; i++) {
    if (r[i] > l[i]) return true;
    if (r[i] < l[i]) return false;
  }
  return false;
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': `GlyphForge/${app.getVersion()}`,
          Accept: 'application/vnd.github+json',
        },
        timeout: 12000,
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          fetchJson(res.headers.location).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`GitHub API HTTP ${res.statusCode}`));
          return;
        }
        let body = '';
        res.setEncoding('utf-8');
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Update check timed out.'));
    });
    req.on('error', reject);
  });
}

function downloadFileWithRedirects(url, destPath, onProgress, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      reject(new Error('Invalid download URL.'));
      return;
    }

    if (parsedUrl.protocol !== 'https:' || !ALLOWED_DOWNLOAD_HOSTS.has(parsedUrl.hostname)) {
      reject(new Error(`Blocked untrusted download host: ${parsedUrl.hostname}`));
      return;
    }

    const req = https.get(
      url,
      {
        headers: { 'User-Agent': `GlyphForge/${app.getVersion()}` },
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error('Too many redirects while downloading update.'));
            return;
          }
          downloadFileWithRedirects(res.headers.location, destPath, onProgress, redirectsLeft - 1).then(
            resolve,
            reject
          );
          return;
        }

        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`Download failed (HTTP ${res.statusCode})`));
          return;
        }

        const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
        let downloadedBytes = 0;
        let lastSentPct = -1;

        const fileStream = fs.createWriteStream(destPath);
        res.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          const percent =
            totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
          if (percent !== lastSentPct) {
            lastSentPct = percent;
            onProgress({ percent, downloadedBytes, totalBytes });
          }
        });

        res.pipe(fileStream);

        fileStream.on('finish', () => {
          fileStream.close(() => resolve(destPath));
        });

        fileStream.on('error', (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      }
    );

    req.on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
}

const isDev =
  process.argv.includes('--dev') ||
  (!app.isPackaged && !fs.existsSync(path.join(__dirname, '..', 'dist', 'index.html')));

let mainWindow = null;

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.bmp':
      return 'image/bmp';
    default:
      return 'image/png';
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1120,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#09090B',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    show: false,
    title: 'GlyphForge v2.0 — Multi-Effect ASCII, Shader & Layer Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show();
    }
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', true);
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', false);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (isDev) {
    mainWindow.loadURL('http://127.0.0.1:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

// Window Controls IPC
ipcMain.handle('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.handle('window:toggleMaximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  } else {
    mainWindow.maximize();
    return true;
  }
});

ipcMain.handle('window:close', () => {
  mainWindow?.close();
});

ipcMain.handle('window:isMaximized', () => {
  return mainWindow ? mainWindow.isMaximized() : false;
});

// Native File Dialogs IPC (supports selecting 1 or multiple images at once)
ipcMain.handle('dialog:openImage', async (_event, options = {}) => {
  const allowMultiple = Boolean(options?.multiple);
  const result = await dialog.showOpenDialog(mainWindow, {
    title: allowMultiple ? 'Add Images to Project — GlyphForge' : 'Open Image — GlyphForge',
    properties: allowMultiple ? ['openFile', 'multiSelections'] : ['openFile'],
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true, files: [] };
  }

  const files = await Promise.all(
    result.filePaths.map(async (filePath) => {
      const fileBuffer = await fs.promises.readFile(filePath);
      const mimeType = getMimeType(filePath);
      return {
        fileName: path.basename(filePath),
        dataUrl: `data:${mimeType};base64,${fileBuffer.toString('base64')}`,
      };
    })
  );

  return {
    canceled: false,
    fileName: files[0].fileName,
    dataUrl: files[0].dataUrl,
    files,
  };
});

ipcMain.handle('dialog:savePng', async (_event, { defaultName, dataUrl }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export High-Res PNG — GlyphForge',
    defaultPath: defaultName,
    filters: [{ name: 'PNG Image', extensions: ['png'] }],
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
  await fs.promises.writeFile(result.filePath, Buffer.from(base64Data, 'base64'));
  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle(
  'dialog:saveBinary',
  async (_event, { defaultName, base64Data, extension, filterName }) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: `Export ${filterName} — GlyphForge`,
      defaultPath: defaultName,
      filters: [{ name: filterName, extensions: [extension] }],
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    const stripped = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    await fs.promises.writeFile(result.filePath, Buffer.from(stripped, 'base64'));
    return { canceled: false, filePath: result.filePath };
  }
);

ipcMain.handle(
  'dialog:saveText',
  async (_event, { defaultName, content, extension, filterName }) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: `Export ${filterName} — GlyphForge`,
      defaultPath: defaultName,
      filters: [{ name: filterName, extensions: [extension] }],
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    await fs.promises.writeFile(result.filePath, content, 'utf-8');
    return { canceled: false, filePath: result.filePath };
  }
);

ipcMain.handle('dialog:loadJson', async (_event, options = {}) => {
  const isProject = options?.kind === 'project';
  const result = await dialog.showOpenDialog(mainWindow, {
    title: isProject ? 'Open GlyphForge Project (.gforge)' : 'Import JSON — GlyphForge',
    properties: ['openFile'],
    filters: isProject
      ? [
          { name: 'GlyphForge Project', extensions: ['gforge', 'json'] },
          { name: 'All Files', extensions: ['*'] },
        ]
      : [{ name: 'JSON File', extensions: ['json'] }],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true };
  }

  const filePath = result.filePaths[0];
  const content = await fs.promises.readFile(filePath, 'utf-8');
  return {
    canceled: false,
    fileName: path.basename(filePath),
    content,
  };
});

// Native Clipboard IPC
ipcMain.handle('clipboard:copyPng', (_event, dataUrl) => {
  const img = nativeImage.createFromDataURL(dataUrl);
  clipboard.writeImage(img);
  return { ok: true };
});

ipcMain.handle('clipboard:copyText', (_event, text) => {
  clipboard.writeText(text);
  return { ok: true };
});

// Auto-Update Notifier & 1-Click Windows Installer IPC
ipcMain.handle('updater:getVersion', () => app.getVersion());

ipcMain.handle('updater:check', async () => {
  const currentVersion = app.getVersion();
  try {
    const release = await fetchJson(RELEASES_LATEST_URL);
    const latestTag = String(release.tag_name || '').trim();
    const latestVersion = latestTag.replace(/^v/i, '');
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const setupAsset =
      assets.find((a) => /setup.*\.exe$/i.test(a.name || '')) ||
      assets.find((a) => /\.exe$/i.test(a.name || ''));

    const updateAvailable = latestVersion ? isNewerVersion(latestVersion, currentVersion) : false;

    return {
      status: updateAvailable ? 'available' : 'up-to-date',
      currentVersion,
      latestVersion: latestVersion || currentVersion,
      releaseName: release.name || `GlyphForge ${latestTag}`,
      releaseNotes: String(release.body || '').slice(0, 2000),
      releaseUrl:
        release.html_url || `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
      installerUrl: setupAsset?.browser_download_url || '',
      installerName: setupAsset?.name || '',
      installerSize: setupAsset?.size || 0,
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion,
      latestVersion: currentVersion,
      error: err instanceof Error ? err.message : 'Unable to reach GitHub Releases.',
    };
  }
});

ipcMain.handle('updater:downloadAndInstall', async (_event, { installerUrl, installerName }) => {
  if (!installerUrl) {
    return { ok: false, error: 'No Windows installer URL available for this release.' };
  }
  const safeName = path.basename(installerName || 'GlyphForge-Setup.exe').replace(/[^a-zA-Z0-9._-]/g, '_');
  const destPath = path.join(os.tmpdir(), safeName);

  try {
    await downloadFileWithRedirects(installerUrl, destPath, (progress) => {
      mainWindow?.webContents.send('updater:progress', progress);
    });

    // Launch NSIS installer detached and exit current instance so Windows updates files cleanly
    const child = spawn(destPath, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();

    setTimeout(() => {
      app.quit();
    }, 600);

    return { ok: true, filePath: destPath };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to download update installer.',
    };
  }
});

ipcMain.handle('updater:openReleasePage', async (_event, url) => {
  const target =
    typeof url === 'string' && url.startsWith(`https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`)
      ? url
      : `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;
  await shell.openExternal(target);
  return { ok: true };
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

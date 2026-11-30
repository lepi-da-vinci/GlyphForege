const { app, BrowserWindow, ipcMain, dialog, clipboard, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = process.argv.includes('--dev') || !app.isPackaged && !fs.existsSync(path.join(__dirname, '..', 'dist', 'index.html'));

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
    case '.bmp':
      return 'image/bmp';
    default:
      return 'image/png';
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#EFE6DD',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    show: false,
    title: 'GlyphForge — Real-Time ASCII & Bitmap Art Studio',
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

// Native File Dialogs IPC
ipcMain.handle('dialog:openImage', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Open Image — GlyphForge',
    properties: ['openFile'],
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true };
  }

  const filePath = result.filePaths[0];
  const fileBuffer = await fs.promises.readFile(filePath);
  const mimeType = getMimeType(filePath);
  const dataUrl = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;

  return {
    canceled: false,
    fileName: path.basename(filePath),
    dataUrl,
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
  const buffer = Buffer.from(base64Data, 'base64');
  await fs.promises.writeFile(result.filePath, buffer);

  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle('dialog:saveText', async (_event, { defaultName, content, extension, filterName }) => {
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
});

ipcMain.handle('dialog:loadJson', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Import Palette JSON — GlyphForge',
    properties: ['openFile'],
    filters: [{ name: 'JSON Palette', extensions: ['json'] }],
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

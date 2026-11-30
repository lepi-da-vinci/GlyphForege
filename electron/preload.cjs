const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('glyphForgeAPI', {
  isElectron: true,
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    onMaximizedChanged: (callback) => {
      const listener = (_event, isMax) => callback(isMax);
      ipcRenderer.on('window:maximized-changed', listener);
      return () => ipcRenderer.removeListener('window:maximized-changed', listener);
    },
  },
  dialog: {
    openImage: (options) => ipcRenderer.invoke('dialog:openImage', options),
    savePng: (payload) => ipcRenderer.invoke('dialog:savePng', payload),
    saveBinary: (payload) => ipcRenderer.invoke('dialog:saveBinary', payload),
    saveText: (payload) => ipcRenderer.invoke('dialog:saveText', payload),
    loadJson: (options) => ipcRenderer.invoke('dialog:loadJson', options),
  },
  clipboard: {
    copyPng: (dataUrl) => ipcRenderer.invoke('clipboard:copyPng', dataUrl),
    copyText: (text) => ipcRenderer.invoke('clipboard:copyText', text),
  },
  updater: {
    getVersion: () => ipcRenderer.invoke('updater:getVersion'),
    check: () => ipcRenderer.invoke('updater:check'),
    downloadAndInstall: (payload) => ipcRenderer.invoke('updater:downloadAndInstall', payload),
    openReleasePage: (url) => ipcRenderer.invoke('updater:openReleasePage', url),
    onProgress: (callback) => {
      const listener = (_event, progress) => callback(progress);
      ipcRenderer.on('updater:progress', listener);
      return () => ipcRenderer.removeListener('updater:progress', listener);
    },
  },
});

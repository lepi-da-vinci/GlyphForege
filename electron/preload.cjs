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
    openImage: () => ipcRenderer.invoke('dialog:openImage'),
    savePng: (payload) => ipcRenderer.invoke('dialog:savePng', payload),
    saveText: (payload) => ipcRenderer.invoke('dialog:saveText', payload),
    loadJson: () => ipcRenderer.invoke('dialog:loadJson'),
  },
  clipboard: {
    copyPng: (dataUrl) => ipcRenderer.invoke('clipboard:copyPng', dataUrl),
    copyText: (text) => ipcRenderer.invoke('clipboard:copyText', text),
  },
});

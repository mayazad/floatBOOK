const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('windowAPI', {
  // Window Management
  setWindowPosition: (pos) => ipcRenderer.invoke('set-window-position', pos),
  safeSnapWindow: () => ipcRenderer.invoke('safe-snap-window'),
  expandPanel: (side) => ipcRenderer.invoke('expand-panel', side),
  collapsePanel: () => ipcRenderer.invoke('collapse-panel'),
  updatePanelPosition: (side) => ipcRenderer.invoke("update-panel-position", side),
  takeScreenshot: (arg) => ipcRenderer.invoke('take-screenshot', arg),

  askAi: (text, image, mode, sessionId) => ipcRenderer.invoke('ask-ai', text, image, mode, sessionId),

  // NEW: Multi-file Note Management
  getNotesList: () => ipcRenderer.invoke('get-notes-list'),
  loadNote: (filename) => ipcRenderer.invoke('load-note', filename),
  saveNote: (filename, text) => ipcRenderer.invoke('save-note', filename, text),
  createSession: () => ipcRenderer.invoke('create-new-session'),
  clearChat: (sessionId) => ipcRenderer.invoke('clear-chat', sessionId),

  getAllTags: () => ipcRenderer.invoke('get-all-tags')
})
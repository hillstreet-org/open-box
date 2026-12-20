const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('openBoxDesktop', {
    getInfo: () => ipcRenderer.invoke('open-box:get-info'),
    getConnection: () => ipcRenderer.invoke('open-box:get-connection'),
    chooseMountFolder: (defaultPath) =>
        ipcRenderer.invoke('open-box:choose-mount-folder', defaultPath),
    revealPath: (path) => ipcRenderer.invoke('open-box:reveal-path', path),
})

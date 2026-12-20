const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('openBoxDesktop', {
    getInfo: () => ipcRenderer.invoke('open-box:get-info'),
    chooseMountFolder: (defaultPath) =>
        ipcRenderer.invoke('open-box:choose-mount-folder', defaultPath),
    revealPath: (path) => ipcRenderer.invoke('open-box:reveal-path', path),
})

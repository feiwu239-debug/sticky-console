const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("stickyShell", {
  setAlwaysOnTop: (flag) => ipcRenderer.send("sticky:set-always-on-top", flag),
  setCollapsed: (collapsed) => ipcRenderer.send("sticky:set-collapsed", collapsed),
  enterCapsule: (side) => ipcRenderer.send("sticky:enter-capsule", side),
  exitCapsule: () => ipcRenderer.send("sticky:exit-capsule"),
  closeWindow: () => ipcRenderer.send("sticky:close"),
  hideWindow: () => ipcRenderer.send("sticky:hide"),
  onCapsuleChange: (cb) => {
    const handler = (_event, payload) => cb(payload);
    ipcRenderer.on("sticky:capsule-changed", handler);
    return () => ipcRenderer.removeListener("sticky:capsule-changed", handler);
  },
});

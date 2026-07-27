// Preload — minimal and safe. The app runs fully in the renderer with no
// Node integration; nothing privileged is exposed to the page.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('egsDesktop', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
});

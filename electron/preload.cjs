const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('abdulqaherDesktop', {
  platform: process.platform,
  isDesktopApp: true,
});

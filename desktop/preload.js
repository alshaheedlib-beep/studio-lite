'use strict';
/* بس لصفحات التطبيق نفسها (الإعداد وعدم الاتصال) — صفحات الاستوديو ما بتشوف هالأدوات */
const { contextBridge, ipcRenderer } = require('electron');
if (location.protocol === 'file:') {
  contextBridge.exposeInMainWorld('slApp', {
    current: () => ipcRenderer.invoke('sl:current'),
    setServer: (u) => ipcRenderer.invoke('sl:set', u),
    back: () => ipcRenderer.invoke('sl:back'),
    retry: () => ipcRenderer.invoke('sl:retry'),
    change: () => ipcRenderer.invoke('sl:change'),
  });
}

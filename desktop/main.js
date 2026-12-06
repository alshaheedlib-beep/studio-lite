'use strict';
/* Studio Lite — برنامج الكمبيوتر
   بيفتح رابط الاستوديو بنافذة لحالها. الواجهة من السيرفر، فأي تحديث بيوصل لحاله بدون تنزيل نسخة جديدة. */
const { app, BrowserWindow, Menu, shell, ipcMain, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

let win = null;
const cfgPath = () => path.join(app.getPath('userData'), 'config.json');
function loadCfg() { try { return JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch { return {}; } }
function saveCfg() { try { fs.mkdirSync(path.dirname(cfgPath()), { recursive: true }); fs.writeFileSync(cfgPath(), JSON.stringify(cfg, null, 2)); } catch { /* */ } }
let cfg = loadCfg();

// «solo.1-2-3-4.sslip.io» أو رابط كامل → https://…
function normalize(input) {
  let s = String(input || '').trim().replace(/\s+/g, '');
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?/.test(s) ? 'http://' : 'https://') + s;
  try { return new URL(s).origin; } catch { return null; }
}
async function check(origin) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await net.fetch(origin + '/api/public-settings', { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) return { ok: false, error: 'الرابط اشتغل بس مش رابط Studio Lite — تأكد منه' };
    const j = await r.json(); if (!j || !('studioName' in j)) return { ok: false, error: 'هذا مش رابط Studio Lite' };
    return { ok: true, name: j.studioName };
  } catch (e) { return { ok: false, error: e.name === 'AbortError' ? 'السيرفر ما ردّ — تأكد من النت ومن الرابط' : 'ما قدرت أوصل للرابط — تأكد منه ومن النت' }; }
  finally { clearTimeout(t); }
}

const page = (f, q) => win.loadFile(path.join(__dirname, f), q ? { query: q } : undefined);
function openStudio() { if (!cfg.url) return page('setup.html'); win.loadURL(cfg.url + '/'); }

function createWindow() {
  const b = cfg.bounds || {};
  win = new BrowserWindow({
    width: b.width || 1280, height: b.height || 820, x: b.x, y: b.y, minWidth: 380, minHeight: 500,
    title: cfg.name || 'Studio Lite', backgroundColor: '#f2f4f1', icon: path.join(__dirname, 'icon.png'), show: false, autoHideMenuBar: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  if (b.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  const keep = () => { if (!win || win.isMinimized()) return; cfg.bounds = Object.assign(win.isMaximized() ? (cfg.bounds || {}) : win.getBounds(), { max: win.isMaximized() }); saveCfg(); };
  win.on('resize', keep); win.on('move', keep); win.on('close', keep);
  if (cfg.zoom) win.webContents.on('did-finish-load', () => win.webContents.setZoomLevel(cfg.zoom));
  // النت مقطوع أو السيرفر مش شغّال: صفحة «لا يوجد اتصال» بدل الصفحة البيضا
  win.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => { if (isMain && code !== -3 && /^https?:/.test(url)) page('offline.html', { url: cfg.url || '' }); });
  // روابط برا الاستوديو (واتساب…) بتنفتح بالمتصفح
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:|^mailto:|^tel:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (cfg.url && /^https?:/.test(url) && !url.startsWith(cfg.url)) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.on('page-title-updated', (e, t) => { if (t && cfg.url) { cfg.name = t; saveCfg(); } });
  openStudio();
}

function zoom(d) { if (!win) return; const z = d === 0 ? 0 : Math.max(-3, Math.min(4, win.webContents.getZoomLevel() + d)); win.webContents.setZoomLevel(z); cfg.zoom = z; saveCfg(); }
function buildMenu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ label: 'Studio Lite', submenu: [{ role: 'about', label: 'عن البرنامج' }, { type: 'separator' }, { role: 'hide', label: 'إخفاء' }, { role: 'quit', label: 'خروج' }] }] : []),
    { label: 'البرنامج', submenu: [
      { label: 'تحديث الصفحة', accelerator: 'CmdOrCtrl+R', click: () => win && (cfg.url ? win.loadURL(cfg.url + '/') : openStudio()) },
      { label: 'الرئيسية (الحجوزات)', accelerator: 'CmdOrCtrl+H', click: () => win && cfg.url && win.loadURL(cfg.url + '/#/book') },
      { type: 'separator' },
      { label: 'تغيير رابط الاستوديو…', click: () => win && page('setup.html', { current: cfg.url || '' }) },
      { type: 'separator' },
      ...(mac ? [] : [{ role: 'quit', label: 'خروج', accelerator: 'Alt+F4' }]),
    ] },
    { label: 'تعديل', submenu: [{ role: 'undo', label: 'تراجع' }, { role: 'redo', label: 'إعادة' }, { type: 'separator' }, { role: 'cut', label: 'قص' }, { role: 'copy', label: 'نسخ' }, { role: 'paste', label: 'لصق' }, { role: 'selectAll', label: 'تحديد الكل' }] },
    { label: 'عرض', submenu: [
      { label: 'تكبير', accelerator: 'CmdOrCtrl+=', click: () => zoom(0.5) }, { label: 'تكبير', accelerator: 'CmdOrCtrl+Plus', visible: false, click: () => zoom(0.5) },
      { label: 'تصغير', accelerator: 'CmdOrCtrl+-', click: () => zoom(-0.5) }, { label: 'الحجم الطبيعي', accelerator: 'CmdOrCtrl+0', click: () => zoom(0) },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'ملء الشاشة' }, { label: 'أدوات المطوّر', accelerator: 'CmdOrCtrl+Shift+I', visible: false, click: () => win && win.webContents.toggleDevTools() },
    ] },
  ]));
}

ipcMain.handle('sl:current', () => cfg.url || '');
ipcMain.handle('sl:set', async (_e, input) => {
  const o = normalize(input); if (!o) return { ok: false, error: 'اكتب رابط الاستوديو، مثلاً solo.1-2-3-4.sslip.io' };
  const r = await check(o); if (!r.ok) return r;
  cfg.url = o; cfg.name = r.name || cfg.name; saveCfg(); if (win) win.setTitle(cfg.name || 'Studio Lite'); openStudio(); return { ok: true };
});
ipcMain.handle('sl:back', () => openStudio());
ipcMain.handle('sl:retry', () => openStudio());
ipcMain.handle('sl:change', () => page('setup.html', { current: cfg.url || '' }));

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => { buildMenu(); createWindow(); app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}

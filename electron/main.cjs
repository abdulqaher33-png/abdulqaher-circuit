const { app, BrowserWindow, Menu, session } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

let server = null;
let mainWindow = null;

function resolveDistDir() {
  // In packaged app: resources/dist, in dev: ../dist
  const packagedDist = path.join(process.resourcesPath, 'dist');
  if (fs.existsSync(packagedDist)) return packagedDist;
  return path.join(__dirname, '..', 'dist');
}

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      let filePath = path.join(distDir, relPath);

      if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      });
      fs.createReadStream(filePath).pipe(res);
    });

    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ srv, port: addr.port });
    });
  });
}

async function createWindow() {
  const distDir = resolveDistDir();
  const { srv, port } = await startStaticServer(distDir);
  server = srv;

  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'pwa-512x512.png';
  const iconPath = fs.existsSync(path.join(distDir, iconFile))
    ? path.join(distDir, iconFile)
    : fs.existsSync(path.join(__dirname, '..', 'public', iconFile))
    ? path.join(__dirname, '..', 'public', iconFile)
    : path.join(__dirname, '..', 'public', 'pwa-512x512.png');

  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    title: 'دائرة عبدالقاهر — تصميم ومحاكاة الدوائر الكهربائية والتحكم',
    icon: iconPath,
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  session.defaultSession.on('will-download', (_event, item) => {
    const downloadsDir = app.getPath('downloads');
    const filename = item.getFilename() || 'abdulqaher-circuit-export';
    item.setSaveDialogOptions({
      title: 'حفظ ملف المخطط — دائرة عبدالقاهر',
      defaultPath: path.join(downloadsDir, filename),
    });
  });
  return createWindow();
});

app.on('window-all-closed', () => {
  if (server) {
    server.close();
    server = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

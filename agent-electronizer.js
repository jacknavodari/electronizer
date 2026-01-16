#!/usr/bin/env node
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

function findHtmlInFolder(folder) {
  const files = fs.readdirSync(folder)
  const htmls = files.filter(f => f.toLowerCase().endsWith('.html'))
  if (htmls.length === 0) return null
  const index = htmls.find(f => f.toLowerCase() === 'index.html') || htmls[0]
  return path.join(folder, index)
}

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true })
}

function makePkg(name, options) {
  const build = {
    appId: options.appId || 'com.agent.electronized',
    win: {
      target: 'nsis',
      artifactName: '${productName}-${version}-Setup.${ext}'
    }
  }
  if (options.iconPath) {
    build.win.icon = 'icon.ico'
  }
  const pkgName = (options.nameSlug || (options.productName || name))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return JSON.stringify({
    name: pkgName || 'electron-app',
    version: '1.0.0',
    private: true,
    productName: options.productName || name,
    main: 'main.js',
    scripts: { start: 'electron .', dist: 'electron-builder -w' },
    build,
    devDependencies: { electron: '^31.0.0', 'electron-builder': '^24.9.3' }
  }, null, 2)
}

const mainJs = `
const { app, BrowserWindow, shell } = require('electron')
const path = require('path')
function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  win.loadFile('index.html')
}
app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
`.trim()

const preloadJs = `
const { contextBridge } = require('electron')
contextBridge.exposeInMainWorld('env', { platform: process.platform })
`.trim()

function electronize(htmlPath, outDir, options = {}) {
  const base = path.basename(htmlPath, path.extname(htmlPath))
  ensureDir(outDir)
  if (options.iconPath && fs.existsSync(options.iconPath)) {
    fs.copyFileSync(options.iconPath, path.join(outDir, 'icon.ico'))
  }
  fs.writeFileSync(path.join(outDir, 'package.json'), makePkg(options.productName || base + '-electron', options))
  fs.writeFileSync(path.join(outDir, 'main.js'), mainJs)
  fs.writeFileSync(path.join(outDir, 'preload.js'), preloadJs)
  const html = fs.readFileSync(htmlPath, 'utf8')
  fs.writeFileSync(path.join(outDir, 'index.html'), html)
  execSync('npm install', { cwd: outDir, stdio: 'inherit' })
  execSync('npm run dist', { cwd: outDir, stdio: 'inherit' })
  return outDir
}

function main() {
  const args = process.argv.slice(2)
  const folderArg = args[0] || process.cwd()
  const getArg = (flag) => {
    const i = args.indexOf(flag)
    if (i !== -1 && args[i + 1]) return args[i + 1]
    return null
  }
  const outArg = getArg('--out')
  const nameArg = getArg('--name')
  const iconArg = getArg('--icon')
  const folder = path.resolve(folderArg)
  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
    console.error('Folder not found:', folder)
    process.exit(1)
  }
  const htmlPath = findHtmlInFolder(folder)
  if (!htmlPath) {
    console.error('No HTML file found in folder:', folder)
    process.exit(1)
  }

  const base = path.basename(htmlPath, path.extname(htmlPath))
  const outDir = outArg ? path.resolve(outArg) : path.join(folder, base + '-electron')
  if (fs.existsSync(outDir)) {
    console.error('Output directory already exists:', outDir)
    process.exit(1)
  }
  const created = electronize(htmlPath, outDir, {
    productName: (nameArg || base).replace(/[^a-z0-9]+/gi, ' ').trim() || 'Electron App',
    appId: 'com.agent.' + (nameArg || base).toLowerCase().replace(/[^a-z0-9]+/g, ''),
    iconPath: iconArg ? path.resolve(iconArg) : undefined
  })
  console.log('Completed. Output folder:', created)
  console.log('Installer created under dist in:', created)
  console.log('Usage: agent-electronize.exe <folder> [--out <dir>] [--name <productName>] [--icon <path-to-ico>]')
}

if (require.main === module) main()

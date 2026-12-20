const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron')
const { spawn } = require('node:child_process')
const { createServer } = require('node:http')
const { randomBytes } = require('node:crypto')
const { createReadStream, existsSync } = require('node:fs')
const { mkdir, readFile } = require('node:fs/promises')
const path = require('node:path')

const MIME_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
}

let rcloneProcess
let webServer
let runtime
let mainWindow

function listen(server) {
    return new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(0, '127.0.0.1', () => {
            server.removeListener('error', reject)
            resolve(server.address().port)
        })
    })
}

function stopRclone() {
    if (rcloneProcess && !rcloneProcess.killed) {
        rcloneProcess.kill('SIGTERM')
        rcloneProcess = undefined
    }
}

async function startRclone(apiPort, origin) {
    const binary = app.isPackaged
        ? path.join(process.resourcesPath, 'rclone', 'rclone')
        : path.join(__dirname, '..', 'vendor', 'rclone', 'rclone')
    if (!existsSync(binary)) {
        throw new Error('Bundled rclone executable is missing. Rebuild the desktop package.')
    }

    const sharedConfigPath = path.join(app.getPath('home'), '.config', 'rclone', 'rclone.conf')
    const configPath = existsSync(sharedConfigPath)
        ? sharedConfigPath
        : path.join(app.getPath('userData'), 'rclone.conf')
    await mkdir(path.dirname(configPath), { recursive: true })

    const username = 'open-box'
    const password = randomBytes(24).toString('hex')
    const args = [
        'rcd',
        '--config',
        configPath,
        '--rc-addr',
        `127.0.0.1:${apiPort}`,
        '--rc-user',
        username,
        '--rc-pass',
        password,
        '--rc-allow-origin',
        origin,
    ]

    rcloneProcess = spawn(binary, args, {
        stdio: 'ignore',
        env: { ...process.env, RCLONE_CONFIG: configPath },
    })

    await new Promise((resolve, reject) => {
        let attempts = 0
        const timer = setInterval(async () => {
            attempts += 1
            if (rcloneProcess?.exitCode !== null && rcloneProcess?.exitCode !== undefined) {
                clearInterval(timer)
                reject(new Error('The bundled rclone service exited during startup.'))
                return
            }

            try {
                const response = await fetch(`http://127.0.0.1:${apiPort}/rc/noopauth`, {
                    method: 'POST',
                    headers: {
                        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
                    },
                })
                if (response.ok) {
                    clearInterval(timer)
                    resolve()
                    return
                }
            } catch {}

            if (attempts >= 100) {
                clearInterval(timer)
                reject(new Error('Timed out while starting the local rclone service.'))
            }
        }, 100)
    })

    return { username, password, configPath }
}

async function serveBuild(request, response, root) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405).end()
        return
    }

    let pathname
    try {
        pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname)
    } catch {
        response.writeHead(400).end()
        return
    }

    const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
    const filename = path.resolve(root, relativePath)
    if (filename !== root && !filename.startsWith(`${root}${path.sep}`)) {
        response.writeHead(400).end()
        return
    }

    let target = filename
    if (!existsSync(target)) target = path.join(root, 'index.html')

    try {
        const metadata = await readFile(target).then((data) => data.length)
        response.writeHead(200, {
            'Content-Length': metadata,
            'Content-Type': MIME_TYPES[path.extname(target)] ?? 'application/octet-stream',
            'X-Content-Type-Options': 'nosniff',
        })
        if (request.method === 'HEAD') response.end()
        else createReadStream(target).pipe(response)
    } catch {
        response.writeHead(404).end('Open-box UI build not found. Run npm run build first.')
    }
}

function registerDesktopIpc() {
    ipcMain.handle('open-box:get-info', async () => {
        const defaultMountPath = path.join(app.getPath('desktop'), 'open-box')
        await mkdir(defaultMountPath, { recursive: true })
        return {
            isMacOS: process.platform === 'darwin',
            appName: 'open-box',
            defaultMountPath,
            configPath: runtime?.credentials.configPath,
            mountSupport: existsSync('/Library/Filesystems/macfuse.fs'),
            mountDriver: 'macFUSE',
            installMacFuseUrl: 'https://macfuse.github.io/',
        }
    })

    ipcMain.handle('open-box:get-connection', () => {
        if (!runtime) {
            throw new Error('The local Open-box service is not ready.')
        }

        return {
            url: `http://127.0.0.1:${runtime.apiPort}`,
            user: runtime.credentials.username,
            pass: runtime.credentials.password,
        }
    })

    ipcMain.handle('open-box:choose-mount-folder', async (_event, defaultPath) => {
        const result = await dialog.showOpenDialog(mainWindow, {
            title: 'Choose Open-box mount folder',
            defaultPath: typeof defaultPath === 'string' ? defaultPath : app.getPath('desktop'),
            properties: ['openDirectory', 'createDirectory'],
        })
        return result.canceled ? null : result.filePaths[0]
    })

    ipcMain.handle('open-box:reveal-path', async (_event, requestedPath) => {
        if (typeof requestedPath !== 'string' || !path.isAbsolute(requestedPath)) {
            throw new Error('An absolute local folder path is required.')
        }
        await shell.openPath(requestedPath)
        return true
    })
}

async function createWindow() {
    if (!runtime) {
        const buildRoot = path.join(__dirname, '..', 'dist')
        webServer = createServer((request, response) => {
            void serveBuild(request, response, buildRoot)
        })
        const webPort = await listen(webServer)
        const apiProbe = createServer()
        const apiPort = await listen(apiProbe)
        await new Promise((resolve, reject) =>
            apiProbe.close((error) => (error ? reject(error) : resolve()))
        )

        const origin = `http://127.0.0.1:${webPort}`
        const credentials = await startRclone(apiPort, origin)
        runtime = { apiPort, credentials, origin }
    }

    mainWindow = new BrowserWindow({
        width: 1320,
        height: 860,
        minWidth: 900,
        minHeight: 620,
        title: 'open-box',
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    })
    await mainWindow.loadURL(`${runtime.origin}/login`)
    mainWindow.on('closed', () => {
        mainWindow = undefined
    })
}

app.whenReady()
    .then(() => {
        app.setName('open-box')
        registerDesktopIpc()
        return createWindow()
    })
    .catch((error) => {
        console.error(`[open-box] ${error instanceof Error ? error.message : 'Startup failed'}`)
        app.quit()
    })

app.on('before-quit', () => {
    stopRclone()
    webServer?.close()
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
    if (!mainWindow) {
        createWindow().catch((error) => {
            console.error(`[open-box] ${error instanceof Error ? error.message : 'Startup failed'}`)
            app.quit()
        })
    }
})

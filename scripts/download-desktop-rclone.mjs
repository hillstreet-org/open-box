import { spawn } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const architecture = process.env.RCLONE_ARCH ?? process.arch
const downloadArchitecture =
    architecture === 'arm64'
        ? 'arm64'
        : architecture === 'x64' || architecture === 'amd64'
          ? 'amd64'
          : null
const targetArchitecture = downloadArchitecture === 'amd64' ? 'x64' : 'arm64'
if (!downloadArchitecture) {
    throw new Error(`Unsupported rclone macOS architecture: ${architecture}`)
}

const archiveUrl = `https://downloads.rclone.org/rclone-current-osx-${downloadArchitecture}.zip`

const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'open-box-rclone-'))
const archivePath = path.join(temporaryDirectory, 'rclone.zip')
const extractDirectory = path.join(temporaryDirectory, 'extract')
const targetDirectory = path.resolve('vendor/rclone')
const targetPath = path.join(targetDirectory, 'rclone')

function run(command, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, { stdio: 'inherit' })
        child.once('error', reject)
        child.once('exit', (code) => {
            if (code === 0) resolve()
            else reject(new Error(`${command} exited with status ${code}`))
        })
    })
}

try {
    await run('curl', [
        '--fail',
        '--location',
        '--silent',
        '--show-error',
        '--retry',
        '5',
        '--retry-all-errors',
        '--retry-delay',
        '2',
        '--connect-timeout',
        '30',
        '--max-time',
        '300',
        archiveUrl,
        '--output',
        archivePath,
    ])
    await mkdir(extractDirectory, { recursive: true })
    await run('unzip', ['-q', archivePath, '-d', extractDirectory])
    const archiveEntries = await readdir(extractDirectory, { withFileTypes: true })
    const archiveDirectory = archiveEntries.find((entry) => entry.isDirectory())
    const binaryPath = path.join(extractDirectory, archiveDirectory?.name ?? '', 'rclone')
    await chmod(binaryPath, 0o755)
    await mkdir(targetDirectory, { recursive: true })
    await rm(targetPath, { force: true })
    await rename(binaryPath, targetPath)
    console.log(`Installed rclone (${targetArchitecture}) from ${archiveUrl}`)
} finally {
    await rm(temporaryDirectory, { recursive: true, force: true })
}

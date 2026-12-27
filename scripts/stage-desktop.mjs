import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const root = process.cwd()
const staging = path.join(root, 'desktop', 'app')
const packageInfo = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
let electronVersion
try {
    electronVersion = JSON.parse(
        await readFile(path.join(root, 'node_modules', 'electron', 'package.json'), 'utf8')
    ).version
} catch {
    throw new Error('Electron dependencies are missing. Run npm ci before desktop packaging.')
}

await rm(staging, { recursive: true, force: true })
await mkdir(path.join(staging, 'desktop'), { recursive: true })
await mkdir(path.join(staging, 'vendor', 'rclone'), { recursive: true })
await cp(path.join(root, 'dist'), path.join(staging, 'dist'), { recursive: true })
await cp(path.join(root, 'desktop', 'main.cjs'), path.join(staging, 'desktop', 'main.cjs'))
await cp(path.join(root, 'desktop', 'preload.cjs'), path.join(staging, 'desktop', 'preload.cjs'))
await cp(
    path.join(root, 'desktop', 'entitlements.mac.plist'),
    path.join(staging, 'desktop', 'entitlements.mac.plist')
)
await cp(
    path.join(root, 'vendor', 'rclone', 'rclone'),
    path.join(staging, 'vendor', 'rclone', 'rclone')
)

const appPackage = {
    name: 'open-box-desktop',
    version: packageInfo.version,
    private: true,
    main: 'desktop/main.cjs',
    devDependencies: { electron: electronVersion },
    build: {
        appId: 'com.hillstreet.openbox',
        productName: 'open-box',
        asar: true,
        directories: { output: path.join(os.tmpdir(), 'open-box-release') },
        files: ['dist/**/*', 'desktop/main.cjs', 'desktop/preload.cjs'],
        extraResources: [{ from: 'vendor/rclone', to: 'rclone', filter: ['rclone'] }],
        mac: {
            target: ['dmg'],
            category: 'public.app-category.utilities',
            hardenedRuntime: true,
            entitlements: 'desktop/entitlements.mac.plist',
            entitlementsInherit: 'desktop/entitlements.mac.plist',
        },
        dmg: { artifactName: ['open-box-macos-', '$', '{arch}', '.', '$', '{ext}'].join('') },
        npmRebuild: false,
    },
}
await writeFile(path.join(staging, 'package.json'), `${JSON.stringify(appPackage, null, 2)}\n`)

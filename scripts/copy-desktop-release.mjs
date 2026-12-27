import { cp, mkdir, readdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const outputDirectory = path.join(os.tmpdir(), 'open-box-release')
const releaseDirectory = path.resolve('release')
await mkdir(releaseDirectory, { recursive: true })

const architecture = process.argv[2]
if (architecture && !['arm64', 'x64'].includes(architecture)) {
    throw new Error(`Unsupported macOS architecture: ${architecture}`)
}
const artifacts = (await readdir(outputDirectory)).filter(
    (name) => name.endsWith('.dmg') && (!architecture || name.includes(`-${architecture}.`))
)
if (artifacts.length === 0) {
    throw new Error(`No macOS DMG found in ${outputDirectory}`)
}

for (const artifact of artifacts) {
    await cp(path.join(outputDirectory, artifact), path.join(releaseDirectory, artifact))
    console.log(`Copied ${artifact} to ${releaseDirectory}`)
}

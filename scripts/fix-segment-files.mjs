// Post-build fix for `next build` (output: 'export') on Windows.
//
// Next writes the client router's per-segment prefetch files as
// `__next.<segment path with "/" replaced by ".">.txt`, but on Windows the
// segment path comes from path.relative() with backslashes, so the files end
// up nested (`__next.$d$locale/advertiser/home/__PAGE__.txt`) instead of
// flat (`__next.$d$locale.advertiser.home.__PAGE__.txt`). The client then gets
// 404s for them and falls back to full page loads. This script flattens the
// nested files. On Linux/macOS (e.g. Vercel) the export is already flat and
// this is a no-op.
import { promises as fs } from 'node:fs'
import path from 'node:path'

const OUT = path.resolve(process.argv[2] ?? 'out')

async function filesUnder(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((e) => (e.isDirectory() ? filesUnder(path.join(dir, e.name)) : [path.join(dir, e.name)])),
  )
  return nested.flat()
}

let moved = 0

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  for (const e of entries) {
    if (!e.isDirectory()) continue
    const full = path.join(dir, e.name)
    if (e.name.startsWith('__next.')) {
      for (const file of await filesUnder(full)) {
        const rel = path.relative(full, file).split(path.sep).join('.')
        await fs.rename(file, path.join(dir, `${e.name}.${rel}`))
        moved++
      }
      await fs.rm(full, { recursive: true, force: true })
    } else if (e.name !== '_next') {
      await walk(full)
    }
  }
}

try {
  await fs.access(OUT)
} catch {
  process.exit(0)
}
await walk(OUT)
if (moved > 0) console.log(`fix-segment-files: flattened ${moved} RSC segment files in ${path.relative(process.cwd(), OUT) || '.'}`)

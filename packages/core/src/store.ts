import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { GlanceError } from './errors.js'
import type { Watch } from './types.js'
import { defaultDataDir } from './paths.js'

/** Downloaded videos are kept this long so ask and frames can look again. */
export const KEEP_MEDIA_MS = 24 * 3600_000

/** Load a saved watch by id. */
export function loadWatch(id: string, dataDir = defaultDataDir()): Watch {
  if (!/^wt_[\w-]{6,}$/.test(id)) throw new GlanceError('invalid_request', `"${id}" is not a watch id.`, { param: 'watch_id' })
  const p = join(dataDir, id, 'watch.json')
  if (!existsSync(p)) throw new GlanceError('not_found', `No watch ${id}. It may have been deleted; watch the video again.`, { param: 'watch_id' })
  return JSON.parse(readFileSync(p, 'utf8')) as Watch
}

/** Delete downloaded videos older than KEEP_MEDIA_MS. Results (frames, transcript) stay. */
export function pruneMedia(dataDir = defaultDataDir(), now = Date.now()) {
  if (!existsSync(dataDir)) return
  for (const id of readdirSync(dataDir)) {
    const dir = join(dataDir, id)
    for (const f of safeList(dir)) {
      if (!f.startsWith('source.')) continue
      const p = join(dir, f)
      try { if (now - statSync(p).mtimeMs > KEEP_MEDIA_MS) rmSync(p, { force: true }) } catch { /* already gone */ }
    }
  }
}

const safeList = (d: string) => { try { return readdirSync(d) } catch { return [] } }

/** The video file for a watch, or a clear error if it is gone. */
export function mediaOf(w: Watch): string {
  if (w.media_path && existsSync(w.media_path)) return w.media_path
  throw new GlanceError('not_found', `The video for ${w.id} is no longer stored (downloads are kept 24 hours). Watch the link again.`, { param: 'watch_id' })
}

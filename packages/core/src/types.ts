export type Platform = 'youtube' | 'instagram' | 'tiktok' | 'x' | 'vimeo' | 'upload' | 'web'
export type SourceKind = 'short' | 'reel' | 'video' | 'live_replay' | 'clip' | 'file'

export type Source = {
  url: string
  platform: Platform
  kind: SourceKind
  title: string | null
  author: string | null
  published_at: string | null
  duration_s: number
  /** The post's own caption or description, if any. */
  description?: string | null
}

export type Keyframe = {
  index: number
  t: number
  timecode: string
  /** Local path of the JPEG. */
  image_path: string
  /** file:// URL locally; a signed https URL in the hosted service. */
  image_url: string
  width: number
  height: number
  scene_score: number
}

export type TranscriptSegment = { start: number; end: number; text: string; speaker: string | null }
export type Transcript = { language: string; segments: TranscriptSegment[] }
export type OnScreenText = { t: number; text: string; kind: 'caption' | 'slide' | 'scene' | 'ui' }

export type Watch = {
  id: string
  object: 'watch'
  status: 'completed' | 'failed'
  source: Source
  /** Filled in by milestone 2. */
  summary: string | null
  keyframes: Keyframe[]
  /** Filled in by milestone 2. */
  transcript: Transcript | null
  on_screen_text: OnScreenText[]
  audio: { speech: boolean | null; music: boolean | null; present: boolean }
  memory_id: string | null
  usage: { minutes: number }
  span: { start: number; end: number }
  dir: string
  /** Where the transcript came from. */
  transcript_source: 'captions' | 'auto_captions' | 'whisper' | null
  /** The video file kept for ask and frames (deleted after 24 hours for downloads). */
  media_path: string | null
  created_at: string
}

export type WatchOptions = {
  /** Watch from this second. */
  start?: number
  /** Stop at this second. */
  end?: number
  /** How many keyframes to return, 0–24. Default 6. */
  keyframes?: number
  /** Keyframe width in pixels, 256–1920. Default 768. */
  width?: number
  /** Longest video allowed, in seconds. Default 3 hours. */
  maxDurationS?: number
  /** Where to keep downloads and frames. Default ~/.glance/watches. */
  dataDir?: string
  /** Include the timed transcript. Default true. */
  transcript?: boolean
  /** Read text from the frames. Default true. */
  onScreenText?: boolean
  /** Speech language hint (ISO 639-1), if detection gets it wrong. */
  language?: string
  /** Called with progress messages. */
  onProgress?: (stage: string, fraction?: number) => void
}

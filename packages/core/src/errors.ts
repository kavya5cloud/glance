export type ErrorCode =
  | 'invalid_url'
  | 'invalid_request'
  | 'unsupported_source'
  | 'private_video'
  | 'source_blocked'
  | 'video_too_long'
  | 'not_found'
  | 'rate_limited'
  | 'processing_failed'
  | 'missing_dependency'

/** Advice an agent can act on, per error code. */
const HINT: Record<ErrorCode, string> = {
  invalid_url: 'Check the link, or ask the user for the direct link to the video.',
  invalid_request: 'Fix the parameter named in the message.',
  unsupported_source: 'Ask the user to download the video and pass the file instead.',
  private_video: 'The video needs a login, is private or was removed. Ask for a public link or the file.',
  source_blocked: 'The site blocked this network (common for servers and VPNs). Try from a home connection, or download the video and pass the file.',
  video_too_long: 'Watch part of it with start and end.',
  not_found: 'The file or watch does not exist.',
  rate_limited: 'The site is limiting requests. Wait a minute and try again.',
  processing_failed: 'Try once more. If it fails again, the video may be damaged.',
  missing_dependency: 'Install the missing program and run glance doctor.',
}

export class GlanceError extends Error {
  readonly code: ErrorCode
  readonly param?: string
  readonly hint: string
  constructor(code: ErrorCode, message: string, opts: { param?: string; cause?: unknown } = {}) {
    super(message, { cause: opts.cause })
    this.name = 'GlanceError'
    this.code = code
    this.param = opts.param
    this.hint = HINT[code]
  }
  toJSON() {
    return { error: { code: this.code, message: this.message, param: this.param ?? null, hint: this.hint } }
  }
}

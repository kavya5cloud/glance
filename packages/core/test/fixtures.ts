import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const FIX = join(tmpdir(), 'glance-test-fixtures')

/**
 * A 12.5 s vertical video: 0.5 s of black, then four different scenes cut at 3.5, 6.5 and 9.5 s, with a tone.
 * Generated with ffmpeg so tests need no network and no binary files in git.
 */
export function scenesVideo(): string {
  mkdirSync(FIX, { recursive: true })
  const out = join(FIX, 'scenes.mp4')
  if (existsSync(out)) return out
  const src = ['color=c=black:s=360x640:d=0.5:r=25', 'testsrc2=s=360x640:d=3:r=25', 'smptebars=s=360x640:d=3:r=25', 'mandelbrot=s=360x640:r=25', 'cellauto=s=360x640:r=25:rule=110']
  const durs = [0.5, 3, 3, 3, 3]
  const args = ['-v', 'error', '-y']
  src.forEach(s => args.push('-f', 'lavfi', '-i', s))
  args.push('-f', 'lavfi', '-i', 'sine=frequency=440:duration=12.5')
  const trims = durs.map((d, k) => `[${k}:v]trim=duration=${d},setpts=PTS-STARTPTS,format=yuv420p,setsar=1[v${k}]`).join(';')
  args.push('-filter_complex', `${trims};${durs.map((_, k) => `[v${k}]`).join('')}concat=n=${durs.length}:v=1:a=0[v]`, '-map', '[v]', '-map', `${src.length}:a`, '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-shortest', out)
  execFileSync('ffmpeg', args)
  return out
}

/** A 3 s tone with no video. */
export function audioFile(): string {
  mkdirSync(FIX, { recursive: true })
  const out = join(FIX, 'tone.m4a')
  if (!existsSync(out)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=3', '-c:a', 'aac', out])
  return out
}

/**
 * A 12 s "recipe Reel": spoken steps (espeak-ng) and burned-in captions that change at 6 s.
 * Needs espeak-ng; returns null if it isn't installed.
 */
export function speechReel(): string | null {
  mkdirSync(FIX, { recursive: true })
  const out = join(FIX, 'reel.mp4')
  if (existsSync(out)) return out
  const wav = join(FIX, 'speech.wav')
  try {
    execFileSync('espeak-ng', ['-s', '150', '-w', wav, 'Mash one ripe banana with a fork. Whisk in two eggs. Fold in four tablespoons of oat flour. Cook small pancakes on medium heat for about ninety seconds per side.'])
  } catch { return null }
  const font = [process.env.GLANCE_TEST_FONT ?? '', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'].find(f => f && existsSync(f))
  if (!font) return null
  const cap = (text: string, when: string) => `drawtext=fontfile=${font}:text='${text}':fontsize=60:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=18:x=(w-tw)/2:y=h*0.75:enable='${when}'`
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=720x1280:d=12:r=25', '-i', wav,
    '-filter_complex', `[0:v]${cap('3-ingredient pancakes', 'lt(t,6)')},${cap('4 tbsp oat flour', 'gte(t,6)')},hue=h='if(gte(t,6),90,0)'[v]`,
    '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-shortest', out])
  return out
}

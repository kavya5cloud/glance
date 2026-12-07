/** Small, dependency-free text search: tokens, light stemming and BM25 ranking. */

const STOP = new Set(('a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those ' +
  'what which who whom whose when where why how do does did done can could should would will shall may might must i you he she we they ' +
  'me him her us them my your his our their there here than then so not no yes about into over under again just only very also any some ' +
  'video clip reel short watch watching show shows shown say says said tell').split(' '))

/** Lowercase words without punctuation, with simple English plural and -ing/-ed endings removed. */
export function tokens(text: string): string[] {
  return (text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(w => !STOP.has(w))
    .map(stem)
}

export function stem(w: string): string {
  if (w.length <= 3 || /^\d/.test(w)) return w
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y'
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3)
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2)
  if (w.endsWith('es') && /(s|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2)
  if (w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}

/** Rank documents for a query with BM25. Returns scores in document order. */
export function bm25(query: string, docs: string[], k1 = 1.4, b = 0.75): number[] {
  const q = [...new Set(tokens(query))]
  const dt = docs.map(tokens)
  const N = docs.length || 1, avg = dt.reduce((s, d) => s + d.length, 0) / N || 1
  const df = new Map<string, number>()
  for (const d of dt) for (const w of new Set(d)) df.set(w, (df.get(w) ?? 0) + 1)
  return dt.map(d => {
    let s = 0
    for (const w of q) {
      const f = d.filter(x => x === w || (w.length > 4 && x.startsWith(w))).length
      if (!f) continue
      const idf = Math.log(1 + (N - (df.get(w) ?? 0) + 0.5) / ((df.get(w) ?? 0) + 0.5))
      s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.length / avg))
    }
    return s
  })
}

/** Times mentioned in a question: "at 1:05", "at 14 seconds", "around 2 min". */
export function timesIn(question: string): number[] {
  const out: number[] = []
  for (const m of question.matchAll(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\b/g)) out.push(m[3] ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2])
  for (const m of question.matchAll(/\b(\d+(?:\.\d+)?)\s*(s|sec|secs|seconds?|m|min|mins|minutes?)\b/gi)) out.push(+m[1] * (/^m/i.test(m[2]) ? 60 : 1))
  return out
}

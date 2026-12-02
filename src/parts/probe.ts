// `vibereel review <video> --frame <n> --rects "<selector>,..."`: the render passes the selectors as an input prop, and
// each Live beat on the frame logs where they are in its stage (stage px, as camera targets are measured), on one
// console line the review reads back from the browser's log.
export const rectsProp = 'vibereelRects'
export const rectsLog = 'vibereel:rects '

export type Measured = { selector: string; count: number; x?: number; y?: number; w?: number; h?: number; error?: string }
// `frame` is the Live's own: the frame of the part it is in.
export type RectsReport = { frame: number; width: number; height: number; rects: Measured[] }

/** Splits `a, b[x="1,2"], c:is(d, e)` at the commas between selectors, not those inside brackets, parens or quotes. */
export function splitSelectors(list: string): string[] {
  const out: string[] = []
  let depth = 0, quote = '', start = 0
  for (let i = 0; i < list.length; i++) {
    const c = list[i]
    if (quote) { if (c === quote) quote = ''; continue }
    if (c === '"' || c === "'") quote = c
    else if (c === '[' || c === '(') depth++
    else if (c === ']' || c === ')') depth--
    else if (c === ',' && depth === 0) { out.push(list.slice(start, i)); start = i + 1 }
  }
  out.push(list.slice(start))
  return out.map((s) => s.trim()).filter(Boolean)
}

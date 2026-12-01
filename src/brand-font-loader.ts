const weights = [400, 500, 600, 700, 800, 900]
const generic = /^(system-ui|serif|sans-serif|monospace|cursive|fantasy|math|emoji|fangsong|ui-(serif|sans-serif|rounded|monospace))$/i
const loads = new Map<string, Promise<void>>()
const ready = new Set<string>()
export const brandFontLoaded = (name: string) => ready.has(name)
const unquote = (family: string) => family.trim().replace(/^(["'])(.*)\1$/, '$2')

// Keep the full Google Fonts catalog out of the consumer's Studio and website bundles.
// CSS stacks explicitly opt in to the browser's normal fallback behavior.
async function loadFace(family: string) {
  const registered = () => Array.from(document.fonts).filter(face => unquote(face.family).toLowerCase() === family.toLowerCase())
  if (!registered().length) {
    try {
      await new FontFace(family, `local(${JSON.stringify(family)})`).load()
      return
    } catch { /* No installed face. Load the declared family from Google Fonts. */ }
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    const query = new URLSearchParams({ family: family + ':' + weights.join(','), display: 'block' })
    link.href = `https://fonts.googleapis.com/css?${query.toString()}`
    await new Promise<void>((resolve, reject) => {
      link.onload = () => { resolve() }
      link.onerror = () => {
        link.remove()
        reject(new Error(`Could not load brand font "${family}". Check its Google Fonts name and network access, or register a local @font-face in the film.`))
      }
      document.head.append(link)
    })
  }
  const faces = registered()
  if (!faces.length) throw new Error(`The font stylesheet did not register "${family}".`)
  await Promise.all(faces.map(face => face.load()))
}

export function loadBrandFont(family: string) {
  let load = loads.get(family)
  if (!load) {
    load = loadFace(family).then(() => { ready.add(family) }, (error: unknown) => { loads.delete(family); throw error })
    loads.set(family, load)
  }
  return load
}

export function brandFamilies(display: string, mono: string) {
  return [...new Set([display, mono].map(unquote).filter(name => name && !name.includes(',') && !generic.test(name)))]
}

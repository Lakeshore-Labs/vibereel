import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { useDelayRender } from 'remotion'
import type { FilmStyle } from './style'
import { brandFamilies, loadBrandFont } from './brand-font-loader'

export function BrandFonts({ font, children }: { font: FilmStyle['font']; children: ReactNode }) {
  const families = useMemo(() => brandFamilies(font.display, font.mono), [font.display, font.mono])
  const { delayRender, continueRender, cancelRender } = useDelayRender()
  const [loaded, setLoaded] = useState<string[]>()
  useLayoutEffect(() => {
    if (!families.length || loaded === families) return
    const handle = delayRender(`Loading brand fonts: ${families.join(', ')}`)
    let active = true
    Promise.all(families.map(loadBrandFont)).then(() => {
      if (active) setLoaded(families)
    }, (error: unknown) => { if (active) cancelRender(error) })
    return () => { active = false; continueRender(handle) }
  }, [families, delayRender, continueRender, cancelRender, loaded])
  return !families.length || loaded === families ? children : null
}

import { useEffect, useState, type ReactNode } from 'react'
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from 'remotion'
import { getAvailableFonts } from '@remotion/google-fonts'
import { backdrop, font, motion, weights } from './theme'
export { FPS, sec } from './theme'
export type { Kind, Part, Slice, Cue } from '@lakeshore-labs/video-vibe/timeline'
export type { Word, Recorded, BeatProps } from '@lakeshore-labs/video-vibe/film'
export const OV = motion.OV

// The brand's two faces, loaded from Google Fonts by the names in brand.json, or the `faces` given; nothing mounts
// until they have.
export const FontGate = ({ children, faces = [[font.display, weights.display], [font.mono, weights.mono]] }: { children: ReactNode; faces?: [family: string, weights: string[]][] }) => {
  const [ready, setReady] = useState(false)
  const [handle] = useState(() => delayRender('brand fonts'))
  useEffect(() => {
    const all = getAvailableFonts()
    const load = async (family: string, w: string[]) => {
      const f = all.find((x) => x.fontFamily === family)
      if (!f) throw new Error(`brand font "${family}" is not a Google font`)
      await (await f.load()).loadFont('normal', { weights: w, subsets: ['latin'] }).waitUntilDone()
    }
    Promise.all(faces.map(([family, w]) => load(family, w))).then(() => {
      setReady(true)
      continueRender(handle)
    })
  }, [handle])
  return ready ? <>{children}</> : null
}

// The one backdrop under the whole film: paper and its ink grid, sliding slowly.
export const Backdrop = () => {
  const f = useCurrentFrame()
  const g = `linear-gradient(${backdrop.grid} 1px, transparent 1px), linear-gradient(90deg, ${backdrop.grid} 1px, transparent 1px)`
  const o = (f * motion.gridDrift) % backdrop.size
  return (
    <AbsoluteFill style={{ background: backdrop.paper }}>
      <AbsoluteFill style={{ backgroundImage: g, backgroundSize: `${backdrop.size}px ${backdrop.size}px`, backgroundPosition: `${-o}px ${-o * 0.5}px` }} />
    </AbsoluteFill>
  )
}

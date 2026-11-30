import { AbsoluteFill, Img, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { Logo, brand } from '../../logos'
import { LogoDrift, SNAPCN_STACK } from '@lakeshore-labs/video-vibe/components/logo-drift'
import { Headline } from '@lakeshore-labs/video-vibe/parts'
import { FPS, clear, color, hold, motion, radius, shadow, tempo, type } from '../theme'

// Real logos (logos/) drifting in around a line of type, then pulling back. The line sits on a solid paper
// plate above the field, so no tile ever crosses it. `len`: the part's frames.
export const LogoWall = ({ names, headline, len }: { names: string[]; headline: string; len: number }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const tiles = SNAPCN_STACK.map((t, i) => {
    const name = names[i % names.length]
    // Every tile is named under its logo: ink on a light tile, paper on a brand-coloured one.
    const light = !!brand(name).image
    return { ...t, glyph: name[0], label: name, background: light ? color.surface : brand(name).color, color: light ? color.ink : color.surface, icon: (size: number) => <Logo name={name} size={size * 0.56} img={Img} /> }
  })
  const s = spring({ frame: f, fps, config: motion.spring })
  const size = type.sizes.headline * 0.72
  return (
    <AbsoluteFill>
      {/* The drift held above the caption band, so the line never covers a tile. */}
      <AbsoluteFill style={{ transform: 'scale(0.78)', transformOrigin: '50% 0' }}>
        <LogoDrift headline="" tiles={tiles} exitAt={len / FPS - 0.5 * tempo} theme={clear} glow={false} tileRadius={0} />
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ background: color.paper, border: `1px solid ${color.line}`, borderRadius: radius.card, boxShadow: shadow.card, padding: `${size * 0.45}px ${size * 0.7}px ${size * 0.35}px`, opacity: Math.min(1, s * 1.6), transform: `scale(${0.94 + 0.06 * s})` }}>
          <Headline lines={[headline]} size={size} at={hold(0.1)} align="center" />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

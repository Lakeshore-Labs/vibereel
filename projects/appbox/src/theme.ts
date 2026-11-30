import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'
import brand from '../brand.json' with { type: 'json' }

export const style = createFilmStyle({
  fps: 60,
  tempo: 0.85,
  palette: brand.palette,
  font: { display: brand.font, mono: brand.mono },
})
export const { FPS, tempo, pace, motion, font, type, radius, shadow, chrome, layout, caption,
  cue, sound, hold, sec, titleHold, snap, clear, mode, shotLen, atRec } = style
export const color = { ...style.color, grid: brand.grid.color }
export const weights = { display: ['400', '500', '600', '700', '800', '900'], mono: ['400', '500', '600'] }
export const output = { width: layout.W, height: layout.H }
export const diagram = { edge: 3, packet: 14, draw: 0.8, travel: 1.1 }
export const backdrop = { paper: color.paper, grid: color.grid, size: brand.grid.size, wallpaper: brand.wallpaper }
export const brandName = brand.name
export const brandDomain = brand.domain
export const mark = brand.mark

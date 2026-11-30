import type { ReactNode } from 'react'
import { Panel } from '@lakeshore-labs/video-vibe/parts'

// An AI client's real screenshot (public/clients/, 1525x784) as a floating card, its name over it; `crop` (in the
// screenshot's px) keeps just the part that matters, sharp.
export const client = { width: 1525, height: 784 }
type Crop = { x: number; y: number; w: number; h: number }
export const ClientCard = ({ src, title, x, y, w, at, out, ring, crop = { x: 0, y: 0, w: client.width, h: client.height } }: { src: string; title: ReactNode; x: number; y: number; w: number; at?: number; out?: number; ring?: boolean; crop?: Crop }) => (
  <Panel src={src} size={client} view={crop} box={{ x, y, w, h: (w * crop.h) / crop.w }} title={title} at={at} out={out} ring={ring} />
)

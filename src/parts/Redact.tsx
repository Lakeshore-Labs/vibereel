import type { z } from 'zod'
import type { regionSchema } from './schema'
// Redaction: covers or blurs rectangles of footage. A layer in the recording's own CSS px (the space of Panel's
// `view`), so it goes wherever the footage is drawn: Panel and Shot take `redact` and place it for you.

// x, y, w, h: recording CSS px. from/to: only during this stretch of the recording, in seconds (default always).
// mode: cover (default) hides it for certain; blur keeps the shape of the page behind. color: this cover's fill,
// e.g. the page background. The type is regionSchema's (./schema).
export type Region = z.infer<typeof regionSchema>
export type RedactProps = { regions: Region[]; t: number; color?: string | undefined } // t: the recording's second now shown

export const Redact = ({ regions, t, color = '#111' }: RedactProps) => (
  <>
    {regions.filter((r) => t >= (r.from ?? 0) && t <= (r.to ?? Infinity)).map((r, i) => (
      <div key={i} style={{
        position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h,
        ...(r.mode === 'blur' ? { backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } : { background: r.color ?? color }),
      }} />
    ))}
  </>
)

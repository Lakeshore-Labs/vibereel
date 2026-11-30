// Redaction: covers or blurs rectangles of footage. A layer in the recording's own CSS px (the space of Panel's
// `view`), so it goes wherever the footage is drawn: Panel and Shot take `redact` and place it for you.

export type Region = {
  x: number; y: number; w: number; h: number // recording CSS px
  from?: number; to?: number // only during this stretch of the recording, in seconds; default always
  mode?: 'cover' | 'blur' // cover (default) hides it for certain; blur keeps the shape of the page behind
  color?: string // fill for this cover, e.g. the page background
}
export type RedactProps = { regions: Region[]; t: number; color?: string } // t: the recording's second now shown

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

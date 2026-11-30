// Each organization's logo, drawn, no files: a square of the kit's `mark` with its glyph. No side effects, so the
// film draws them too (src/Hero.tsx).
import { renderToStaticMarkup } from 'react-dom/server'
type Kit = { name: string; mark: string; palette: { primary: string; accent: string } }

export function Mark({ id, b, size = 40, className }: { id: string; b: Kit; size?: number; className?: string }) {
  return (
    <span className={className} style={{ width: size, height: size, borderRadius: size * 0.16, background: b.mark, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} role="img" aria-label={`${b.name} logo`}>
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {id === 'meridian' ? (
          <>
            <circle cx="12" cy="12" r="8.5" stroke="#fff" strokeWidth="1.8" />
            <ellipse cx="12" cy="12" rx="3.6" ry="8.5" stroke={b.palette.primary} strokeWidth="2" />
            <path d="M3.5 12h17" stroke="#fff" strokeWidth="1.4" opacity=".55" />
          </>
        ) : id === 'northwind' ? (
          <>
            <path d="M5 18.5 12 4l7 14.5-7-3.6z" fill="#fff" />
            <path d="M12 4v11" stroke={b.palette.accent} strokeWidth="1.6" />
          </>
        ) : id === 'larkspur' ? (
          // a flower spike: blossoms up a stem
          <>
            <path d="M12 21V9" stroke="#fff" strokeWidth="1.6" />
            <circle cx="12" cy="5.5" r="2.2" fill={b.palette.accent} />
            <circle cx="9" cy="10" r="2.3" fill="#fff" /><circle cx="15" cy="10" r="2.3" fill="#fff" />
            <circle cx="9.5" cy="15" r="2" fill="#fff" opacity=".8" /><circle cx="14.5" cy="15" r="2" fill="#fff" opacity=".8" />
          </>
        ) : id === 'fernhill' ? (
          // a fern frond over a hill
          <>
            <path d="M3.5 19.5c3-3 14-3 17 0" stroke={b.palette.accent} strokeWidth="1.8" />
            <path d="M12 17V4.5M12 7l-3.5-1.5M12 7l3.5-1.5M12 10.5 8 8.5M12 10.5l4-2M12 14l-4.5-2M12 14l4.5-2" stroke="#fff" strokeWidth="1.6" />
          </>
        ) : id === 'tidewell' ? (
          // two tides under a sun
          <>
            <circle cx="12" cy="8" r="3.2" fill={b.palette.accent} />
            <path d="M3.5 14c2.1-1.6 4.2-1.6 6.3 0s4.2 1.6 6.3 0 3-1.2 4.4-.6" stroke="#fff" strokeWidth="1.8" />
            <path d="M3.5 18.5c2.1-1.6 4.2-1.6 6.3 0s4.2 1.6 6.3 0 3-1.2 4.4-.6" stroke="#fff" strokeWidth="1.8" opacity=".6" />
          </>
        ) : (
          // a juniper sprig over an open book
          <>
            <path d="M4 17.5c2.7-1.3 5.4-1.3 8 .8 2.6-2.1 5.3-2.1 8-.8M12 18.3V10" stroke="#fff" strokeWidth="1.6" />
            <circle cx="12" cy="6.2" r="2" fill={b.palette.accent} /><circle cx="9" cy="8.6" r="1.6" fill="#fff" /><circle cx="15" cy="8.6" r="1.6" fill="#fff" />
          </>
        )}
      </svg>
    </span>
  )
}

// A logo as an image source (an SVG data URL), for scenes that take image URLs: the mark's gradient, its glyph.
export function markSrc(id: string, b: Kit): string {
  const [from, to] = b.mark.match(/#[0-9a-f]{6}/gi) ?? [b.palette.primary, b.palette.primary]
  const glyph = renderToStaticMarkup(<Mark id={id} b={b} size={100} />).match(/<svg[\s\S]*<\/svg>/)?.[0].replace('<svg ', '<svg x="19" y="19" ') ?? ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/>${glyph}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

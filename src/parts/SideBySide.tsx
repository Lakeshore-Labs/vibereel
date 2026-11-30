import { Fragment, type ReactNode } from 'react'
import { AbsoluteFill } from 'remotion'
import { useFilmStyle } from '../style'

// Each slot keeps the project's design coordinates, so an existing Shot or Panel can be used as-is.
export type SideBySideProps = {
  left: ReactNode
  right: ReactNode
  separator?: ReactNode
  values?: [ReactNode, ReactNode]
}

export const SideBySide = ({ left, right, separator, values }: SideBySideProps) => {
  const { color, layout, type } = useFilmStyle()
  const margin = Math.min(layout.margin, layout.W / 12)
  const gap = separator == null ? margin / 2 : margin
  const width = (layout.W - 2 * margin - gap) / 2
  const scale = width / layout.W
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `${width}px ${gap}px ${width}px`, alignItems: 'center', textAlign: 'center' }}>
        {[left, right].map((slot, i) => (
          <Fragment key={i}>
            <div style={{ gridRow: 1, gridColumn: 1 + 2 * i, position: 'relative', width, height: layout.H * scale, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', width: layout.W, height: layout.H, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{slot}</div>
            </div>
            {values && <div style={{ ...type.label, gridRow: 2, gridColumn: 1 + 2 * i, marginTop: margin / 4, fontSize: type.sizes.caption, color: color.accent }}>{values[i]}</div>}
          </Fragment>
        ))}
        {separator != null && <div style={{ ...type.label, gridRow: 1, gridColumn: 2, fontSize: type.sizes.caption }}>{separator}</div>}
      </div>
    </AbsoluteFill>
  )
}

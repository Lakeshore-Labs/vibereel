import * as React from "react"
import type { Board } from "../../../src/board"
import { beatHasChanges, useEdits } from "@/lib/edits"
import { beatName, timecode } from "@/lib/format"
import { cn } from "@/lib/utils"

// The board's contents: the film, the brief, each beat. A dot marks a beat with changes not sent.
// The section in view: the last whose top has passed a third of the way down the window.
function useInView(ids: string[]) {
  const [current, setCurrent] = React.useState<string>()
  React.useEffect(() => {
    const update = () => {
      const line = window.innerHeight / 3
      let found: string | undefined
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top
        if (top !== undefined && top <= line) found = id
      }
      setCurrent(found)
    }
    update()
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [ids])
  return current
}

export function Contents({ board, onNavigate, className }: { board: Board; onNavigate?: () => void; className?: string }) {
  const { changes } = useEdits()
  const ids = React.useMemo(() => ["film", "brief", ...board.beats.map((b) => `beat-${b.id}`)], [board.beats])
  const current = useInView(ids)
  const link = "flex items-baseline gap-3 rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current]:bg-accent aria-[current]:text-foreground"
  return (
    <nav aria-label="Contents" className={cn("flex flex-col gap-5 type-small", className)}>
      <ul className="flex flex-col">
        <li>
          <a href="#film" onClick={onNavigate} className={link} aria-current={current === "film" ? "location" : undefined}>
            The film
          </a>
        </li>
        <li>
          <a href="#brief" onClick={onNavigate} className={link} aria-current={current === "brief" ? "location" : undefined}>
            Brief
          </a>
        </li>
      </ul>
      <div className="flex flex-col gap-1">
        <a href="#beats" onClick={onNavigate} className={cn(link, "type-label text-foreground")}>
          Beats
        </a>
        <ol className="flex flex-col">
          {board.beats.map((b, i) => (
            <li key={b.id}>
              <a href={`#beat-${b.id}`} onClick={onNavigate} className={link} aria-current={current === `beat-${b.id}` ? "location" : undefined}>
                <span className="w-4 shrink-0 text-right tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-foreground">{beatName(b.id)}</span>
                {beatHasChanges(changes, b.id) && <span className="size-2 shrink-0 self-center rounded-full bg-mark" aria-label="has changes not sent" />}
                {b.start !== undefined && <span className="shrink-0 tabular-nums">{timecode(b.start)}</span>}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}

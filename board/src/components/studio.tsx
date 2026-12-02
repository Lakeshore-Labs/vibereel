import * as React from "react"
import { ArrowUpRightIcon, ClapperboardIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// A link to the film, or one beat, in Remotion Studio, always shown (in a snapshot too): it works wherever Studio runs.
export function StudioButton({ href, what, short, className }: { href: string; what: string; short?: boolean; className?: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn("shrink-0", className)}
      nativeButton={false}
      render={<a href={href} target="_blank" rel="noreferrer" aria-label={`Open ${what} in Remotion Studio (opens in a new tab)`} />}
    >
      <ClapperboardIcon data-icon="inline-start" aria-hidden="true" />
      {short ? (
        <>
          <span className="sm:hidden">Studio</span>
          <span className="hidden sm:inline">Open in Studio</span>
        </>
      ) : (
        "Open in Studio"
      )}
      <ArrowUpRightIcon data-icon="inline-end" className="text-muted-foreground" aria-hidden="true" />
    </Button>
  )
}

// On the live board: whether Remotion Studio answers, checked now and every 10 s, so the note on how to start it goes
// once it runs. Undefined in a snapshot, or until the first check.
export function useStudioRunning(live: boolean) {
  const [running, setRunning] = React.useState<boolean>()
  React.useEffect(() => {
    if (!live) return
    let stop = false
    const check = async () => {
      try {
        const response = await fetch("/api/studio", { cache: "no-store" })
        const { running } = (await response.json()) as { running: boolean }
        if (!stop) setRunning(running)
      } catch {
        // The board server is down: the page says so on its own.
      }
    }
    void check()
    const timer = window.setInterval(() => void check(), 10_000)
    return () => {
      stop = true
      window.clearInterval(timer)
    }
  }, [live])
  return running
}

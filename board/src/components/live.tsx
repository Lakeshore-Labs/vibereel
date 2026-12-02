import * as React from "react"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

type Status = "loading" | "playing" | "error"

// One of the project's compositions, playing live in the board's player page (the project's own code, bundled by
// `vibereel board`; no render). The page says when it plays or fails; on a failure, or no word within 45 s of starting,
// the fallback (the rendered MP4) shows instead. Started as it nears the screen.
export function LivePlayer({
  src,
  composition,
  frame,
  title,
  fallback,
  caption,
  className,
}: {
  src: string
  composition: string
  // The frame shown before it plays.
  frame?: number
  title: string
  fallback: React.ReactNode
  // Shown under the player while it is the live one.
  caption?: React.ReactNode
  className?: string
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const iframe = React.useRef<HTMLIFrameElement>(null)
  const [status, setStatus] = React.useState<Status>("loading")
  // Started once the player nears the screen (not the iframe's loading="lazy", which can leave a new iframe unloaded).
  const [started, setStarted] = React.useState(false)

  React.useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setStarted(true)
        watch.disconnect()
      }
    }, { rootMargin: "800px 0px" })
    watch.observe(el)
    return () => { watch.disconnect() }
  }, [])

  React.useEffect(() => {
    const onMessage = (e: MessageEvent<{ type?: string; composition?: string; status?: Status }>) => {
      if (e.source !== iframe.current?.contentWindow || e.data.type !== "vibereel-player" || e.data.composition !== composition) return
      if (e.data.status) setStatus(e.data.status)
    }
    window.addEventListener("message", onMessage)
    return () => { window.removeEventListener("message", onMessage) }
  }, [composition])

  React.useEffect(() => {
    if (!started) return
    const timer = window.setTimeout(() => { setStatus((s) => (s === "loading" ? "error" : s)) }, 45_000)
    return () => { window.clearTimeout(timer) }
  }, [started])

  if (status === "error") return <>{fallback}</>
  return (
    <>
    <div ref={box} className={cn("relative aspect-video overflow-hidden rounded-lg bg-black ring-1 ring-foreground/10", className)}>
      {started && (
        <iframe
          ref={iframe}
          src={`${src}?composition=${encodeURIComponent(composition)}${frame ? `&frame=${String(frame)}` : ""}`}
          title={title}
          allow="autoplay; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full border-0"
        />
      )}
      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-white/70 type-small">
          <Spinner aria-hidden="true" />
          Loading the live film…
        </div>
      )}
    </div>
    {caption}
    </>
  )
}

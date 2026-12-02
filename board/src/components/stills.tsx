import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon, Maximize2Icon, MessageSquarePlusIcon } from "lucide-react"
import type { Part, Still } from "../../../src/board"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { NoteEditor, NoteMark } from "@/components/note"
import { useEdits } from "@/lib/edits"
import { timecode } from "@/lib/format"
import { cn } from "@/lib/utils"

export type Panel = { part: Extract<Part, "storyboard" | "take" | "cut">; label: string; stills: Still[] }

// A still's place in words: the cut's stills by their time in the film; the others by their order.
function describe(panel: Panel, still: Still, i: number, fps: number) {
  if (panel.part === "cut" && still.frame !== undefined) return `at ${timecode(still.frame / fps)}`
  return panel.stills.length > 1 ? `${i + 1} of ${panel.stills.length}` : ""
}

// One kind of picture for a beat (storyboard, take or cut): the still, large, and the others to switch to; a note on
// the one shown; full size in a dialog.
export function StillPanel({
  beat,
  beatLabel,
  panel,
  fps,
  primary,
}: {
  beat: string
  beatLabel: string
  panel: Panel
  fps: number
  primary?: boolean
}) {
  const edits = useEdits()
  const [index, setIndex] = React.useState(() => (panel.part === "cut" ? Math.floor((panel.stills.length - 1) / 2) : 0))
  const [noting, setNoting] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  // Stills that failed to load: never shown as an empty box.
  const [broken, setBroken] = React.useState<ReadonlySet<string>>(new Set())
  // The panel shows once its first still has loaded, so a slow load never leaves an empty frame.
  const [loaded, setLoaded] = React.useState(false)
  const shown = panel.stills.filter((s) => !broken.has(s.src))
  const view = { ...panel, stills: shown }
  const i = Math.min(index, shown.length - 1)
  const still = shown.at(i)
  if (!still) return null

  const step = (by: number) => {
    setNoting(false)
    setIndex(Math.max(0, Math.min(view.stills.length - 1, i + by)))
  }
  const where = describe(view, still, i, fps)
  const name = `${panel.label.toLowerCase()} ${where}`.trim()
  const target = { kind: "beat" as const, beat, part: panel.part, still: still.path, ...(still.frame !== undefined && { frame: still.frame }) }
  const place = `${beatLabel}, ${name}`
  const note = edits.get(target)?.note
  const noted = (s: Still) =>
    Boolean(edits.get({ kind: "beat", beat, part: panel.part, still: s.path, ...(s.frame !== undefined && { frame: s.frame }) })?.note)

  const editor = (
    <NoteEditor
      name={name}
      initial={note ?? ""}
      onSave={(text) => {
        edits.setNote(target, place, text)
        setNoting(false)
      }}
      onCancel={() => { setNoting(false) }}
    />
  )

  return (
    <figure className={cn("flex min-w-0 flex-col gap-2.5", !loaded && "hidden")}>
      <figcaption className="flex min-h-7 items-center gap-2">
        <span className={cn("type-label", primary ? "text-foreground" : "text-muted-foreground")}>{panel.label}</span>
        {where && <span className="text-muted-foreground tabular-nums type-small">{where}</span>}
        {!noting && !note && (
          <Button variant="ghost" size="xs" className="ml-auto text-muted-foreground" onClick={() => { setNoting(true) }} aria-label={`Add a note on the ${name}`}>
            <MessageSquarePlusIcon data-icon="inline-start" aria-hidden="true" />
            Note
          </Button>
        )}
      </figcaption>

      <button
        type="button"
        onClick={() => { setOpen(true) }}
        className={cn(
          "group/still relative block overflow-hidden rounded-md outline-none",
          "ring-1 ring-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/60",
          note && "ring-2 ring-mark"
        )}
        aria-label={`Open the ${name} full size`}
      >
        <img
          src={still.src}
          alt={`${beatLabel}: the ${name}`}
          width={1920}
          height={1080}
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0) setLoaded(true)
          }}
          onLoad={() => { setLoaded(true) }}
          onError={() => {
            setBroken((b) => new Set(b).add(still.src))
          }}
          className="aspect-video h-auto w-full object-contain"
        />
        <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-md bg-background/80 text-foreground opacity-0 backdrop-blur-sm transition-opacity duration-150 group-hover/still:opacity-100 group-focus-visible/still:opacity-100">
          <Maximize2Icon className="size-3.5" aria-hidden="true" />
        </span>
      </button>

      {view.stills.length > 1 && (
        <ToggleGroup
          value={[String(i)]}
          onValueChange={(v: string[]) => {
            const next = v.at(0)
            if (next !== undefined) setIndex(Number(next))
          }}
          spacing={1}
          className="max-w-full flex-wrap"
          aria-label={`${panel.label} stills`}
        >
          {view.stills.map((s, j) => (
            <ToggleGroupItem
              key={s.path}
              value={String(j)}
              aria-label={`Show the ${panel.label.toLowerCase()} ${describe(view, s, j, fps)}`}
              className="relative h-auto min-w-0 rounded-sm p-0.5 opacity-60 hover:opacity-100 data-pressed:bg-transparent data-pressed:opacity-100 data-pressed:ring-2 data-pressed:ring-foreground"
            >
              <img src={s.src} alt="" width={64} height={36} decoding="async" className="h-9 w-16 rounded-[3px] object-cover" />
              {noted(s) && <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-mark ring-2 ring-background" aria-hidden="true" />}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      {note && !noting && <NoteMark note={note} onEdit={() => { setNoting(true) }} onRemove={() => { edits.removeNote(target, place) }} />}
      {noting && !open && editor}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-h-[calc(100svh-2rem)] gap-3 overflow-y-auto overscroll-contain p-3 sm:max-w-[min(94vw,1500px)] sm:p-4"
          onKeyDown={(e) => {
            if (e.target instanceof HTMLTextAreaElement || view.stills.length < 2) return
            if (e.key === "ArrowLeft") step(-1)
            if (e.key === "ArrowRight") step(1)
          }}
        >
          <DialogHeader className="flex-row items-center gap-3 pr-10">
            <DialogTitle className="type-label">
              {beatLabel}: {panel.label.toLowerCase()} {where}
            </DialogTitle>
            {view.stills.length > 1 && (
              <div className="ml-auto flex items-center gap-1">
                <Button variant="ghost" size="icon-sm" onClick={() => { step(-1) }} disabled={i === 0} aria-label={`Previous ${panel.label.toLowerCase()} still`}>
                  <ChevronLeftIcon aria-hidden="true" />
                </Button>
                <span className="text-muted-foreground tabular-nums type-small">
                  {i + 1} of {view.stills.length}
                </span>
                <Button variant="ghost" size="icon-sm" onClick={() => { step(1) }} disabled={i === view.stills.length - 1} aria-label={`Next ${panel.label.toLowerCase()} still`}>
                  <ChevronRightIcon aria-hidden="true" />
                </Button>
              </div>
            )}
            <DialogDescription className="sr-only">The still at full size, with a note on it.</DialogDescription>
          </DialogHeader>
          <img src={still.src} alt={`${beatLabel}: the ${name}`} width={1920} height={1080} className="aspect-video h-auto w-full rounded-md object-contain" />
          {note && !noting && <NoteMark note={note} onEdit={() => { setNoting(true) }} onRemove={() => { edits.removeNote(target, place) }} />}
          {noting ? (
            editor
          ) : (
            !note && (
              <div>
                <Button variant="outline" size="sm" onClick={() => { setNoting(true) }}>
                  <MessageSquarePlusIcon data-icon="inline-start" aria-hidden="true" />
                  Add a Note on This Frame
                </Button>
              </div>
            )
          )}
        </DialogContent>
      </Dialog>
    </figure>
  )
}

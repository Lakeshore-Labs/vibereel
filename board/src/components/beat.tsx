import { ArrowUpRightIcon } from "lucide-react"
import type { Beat } from "../../../src/board"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { ReviewText } from "@/components/review-text"
import { StillPanel, type Panel } from "@/components/stills"
import { beatName, timecode } from "@/lib/format"

// One beat: its words on the left, its pictures on the right; the cut (or the newest picture there is) large.
export function BeatSection({ beat, number, fps, live }: { beat: Beat; number: number; fps: number; live: boolean }) {
  const label = beatName(beat.id)
  const panels: Panel[] = [
    { part: "cut" as const, label: "Cut", stills: beat.cut },
    { part: "take" as const, label: "Take", stills: beat.take },
    { part: "storyboard" as const, label: "Storyboard", stills: beat.storyboard },
  ].filter((p) => p.stills.length)
  const main = panels.at(0)
  const rest = panels.slice(1)
  const headingId = `beat-${beat.id}-title`

  return (
    <section id={`beat-${beat.id}`} aria-labelledby={headingId} className="scroll-mt-20 py-10 first:pt-2 sm:py-12">
      <header className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h3 id={headingId} className="flex items-baseline gap-3 type-beat">
          <span className="text-muted-foreground tabular-nums sm:w-7" aria-hidden="true">
            {number}
          </span>
          <span>{label}</span>
        </h3>
        {beat.start !== undefined && (
          <span className="text-muted-foreground tabular-nums type-small">
            {timecode(beat.start)}
            {beat.end !== undefined && <>&ndash;{timecode(beat.end)}</>}
          </span>
        )}
        {live && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto text-muted-foreground"
            nativeButton={false}
            render={<a href={beat.studio} target="_blank" rel="noreferrer" />}
          >
            Tune in Studio
            <ArrowUpRightIcon data-icon="inline-end" aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </Button>
        )}
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-10 xl:pl-10">
        <div className="flex min-w-0 flex-col gap-8">
          {beat.vo ? (
            <ReviewText label="Voice-over" target={{ kind: "beat", beat: beat.id, part: "vo" }} place={`${label}, voice-over`} name="voice-over" value={beat.vo} className="type-read" />
          ) : (
            <Missing label="Voice-over">No voice-over written yet.</Missing>
          )}
          {beat.onScreen ? (
            <ReviewText
              label="On screen"
              target={{ kind: "beat", beat: beat.id, part: "on-screen" }}
              place={`${label}, on-screen line`}
              name="on-screen line"
              value={beat.onScreen}
              className="font-medium type-body"
            />
          ) : (
            <Missing label="On screen">No line on screen.</Missing>
          )}
          {beat.shot && (
            <ReviewText
              label="The shot"
              target={{ kind: "beat", beat: beat.id, part: "shot" }}
              place={`${label}, shot`}
              name="shot"
              value={beat.shot}
              editable={false}
              className="text-muted-foreground type-small"
            />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {main ? (
            <>
              <StillPanel key={`${beat.id}-${main.part}`} beat={beat.id} beatLabel={label} panel={main} fps={fps} primary />
              {rest.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2">
                  {rest.map((p) => (
                    <StillPanel key={`${beat.id}-${p.part}`} beat={beat.id} beatLabel={label} panel={p} fps={fps} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <Empty className="aspect-video rounded-md border border-dashed bg-surround/40">
              <EmptyHeader>
                <EmptyTitle>No pictures yet</EmptyTitle>
                <EmptyDescription>The storyboard, the take and the cut show here once they are made.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      </div>
    </section>
  )
}

const Missing = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-muted-foreground type-label">{label}</span>
    <p className="text-muted-foreground italic type-small">{children}</p>
  </div>
)

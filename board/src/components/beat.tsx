import type { Beat, Board } from "../../../src/board"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { LivePlayer } from "@/components/live"
import { ReviewText } from "@/components/review-text"
import { StillPanel, type Panel } from "@/components/stills"
import { StudioButton } from "@/components/studio"
import { beatName, timecode } from "@/lib/format"

// One beat: its words on the left, its pictures on the right; the cut (or the newest picture there is) large.
// On the live board the beat plays live first (its own composition, <video>-beat-<id>), with every still beside it;
// if it cannot, the rendered cut's stretch for the beat plays instead.
export function BeatSection({ beat, number, board }: { beat: Beat; number: number; board: Board }) {
  const fps = board.fps
  const label = beatName(beat.id)
  const panels: Panel[] = [
    { part: "cut" as const, label: "Cut", stills: beat.cut },
    { part: "take" as const, label: "Take", stills: beat.take },
    { part: "storyboard" as const, label: "Storyboard", stills: beat.storyboard },
  ].filter((p) => p.stills.length)
  const live = board.player
  const main = live ? undefined : panels.at(0)
  const rest = live ? panels : panels.slice(1)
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
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md bg-muted/60 py-2 pr-2 pl-3">
            <p className="text-muted-foreground type-small">Play this beat frame by frame in Remotion Studio</p>
            <StudioButton href={beat.studio} what={`the ${label} beat`} className="bg-background" />
          </div>
          {live && (
            <div className="flex flex-col gap-2.5">
              <LivePlayer
                key={live}
                src={live}
                composition={`${board.video}-beat-${beat.id}`}
                title={`${label}, playing live`}
                fallback={<RenderedBeat beat={beat} board={board} label={label} />}
                caption={
                  <p className="text-muted-foreground type-small">
                    <span className="font-medium text-foreground">Live</span>
                    <span className="ml-3">This beat as the project has it now</span>
                  </p>
                }
              />
            </div>
          )}
          {main || rest.length ? (
            <>
              {main && <StillPanel key={`${beat.id}-${main.part}`} beat={beat.id} beatLabel={label} panel={main} fps={fps} primary />}
              {rest.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2">
                  {rest.map((p) => (
                    <StillPanel key={`${beat.id}-${p.part}`} beat={beat.id} beatLabel={label} panel={p} fps={fps} />
                  ))}
                </div>
              )}
            </>
          ) : live ? null : (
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

// The beat's stretch of the preview render (the one its times come from), when it cannot play live.
function RenderedBeat({ beat, board, label }: { beat: Beat; board: Board; label: string }) {
  if (!board.preview || beat.start === undefined) return null
  const range = `#t=${beat.start.toFixed(2)}${beat.end === undefined ? "" : `,${beat.end.toFixed(2)}`}`
  return (
    <>
      <video
        src={`${board.preview}${range}`}
        controls
        preload="metadata"
        playsInline
        width={1920}
        height={1080}
        className="aspect-video h-auto w-full rounded-lg bg-black ring-1 ring-foreground/10"
        aria-label={`${label}, in the preview render`}
      />
      <p className="text-muted-foreground type-small">
        <span className="font-medium text-foreground">The preview render</span>
        <span className="ml-3">
          {timecode(beat.start)}
          {beat.end !== undefined && <>&ndash;{timecode(beat.end)}</>}
        </span>
      </p>
    </>
  )
}

const Missing = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-muted-foreground type-label">{label}</span>
    <p className="text-muted-foreground italic type-small">{children}</p>
  </div>
)

import { ArrowUpRightIcon } from "lucide-react"
import type { Board } from "../../../src/board"
import { count, joined, when } from "@/lib/format"

// Where the film stands, in sentences: what waits on the reviewer, what is approved, what is in progress.
export function Standing({ board }: { board: Board }) {
  const done = board.steps.filter((s) => s.status === "approved").map((s) => s.name)
  const working = board.steps.filter((s) => s.status === "draft" || (s.status === "ready" && !board.waiting)).map((s) => s.name)
  const ahead = board.steps.filter((s) => s.status === "missing").map((s) => s.name)
  const finished = done.length === board.steps.length

  const headline = board.waiting
    ? "Waiting on you."
    : finished
      ? "Finished. Every step is approved."
      : working.length
        ? `In progress: ${lower(joined(working))}.`
        : "Not started yet."

  return (
    <div className="flex flex-col gap-4">
      <p className="type-title">{headline}</p>
      {board.waiting && <p className="type-read">{board.waiting}</p>}
      {finished && <p className="type-body">Nothing waits on you. Watch the final film, and send a note if anything should change.</p>}
      <dl className="flex flex-col gap-2 type-body">
        {done.length > 0 && !finished && <Line term="Approved" text={sentence(done)} />}
        {working.length > 0 && board.waiting && <Line term="In progress" text={sentence(working)} />}
        {ahead.length > 0 && <Line term="Still to come" text={sentence(ahead)} />}
        {board.open > 0 && <Line term="Your notes" text={`${count(board.open, "note")} sent earlier ${board.open === 1 ? "is" : "are"} still open.`} />}
      </dl>
    </div>
  )
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
// Step names as a list in a sentence: "Brief, script and storyboard."
const sentence = (names: string[]) => `${joined(names.map((n, i) => (i ? lower(n) : n)))}.`

function Line({ term, text }: { term: string; text: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="shrink-0 text-muted-foreground sm:w-28">{term}</dt>
      <dd className="text-pretty">{text}</dd>
    </div>
  )
}

// The newest render of the film, to watch.
export function Film({ board }: { board: Board }) {
  const film = board.film
  const poster = board.beats.find((b) => b.cut.length)?.cut[0]?.src
  if (!film) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-lg bg-surround p-6 text-center text-muted-foreground type-body">
        No cut to watch yet. It shows here once the film is first rendered.
      </div>
    )
  }
  return (
    <figure className="flex flex-col gap-2.5">
      <video
        src={film.src}
        poster={poster}
        controls
        preload="metadata"
        playsInline
        width={1920}
        height={1080}
        className="aspect-video h-auto w-full rounded-lg bg-black ring-1 ring-foreground/10"
        aria-label={film.final ? "The final film" : "The current cut"}
      />
      <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-muted-foreground type-small">
        <span className="font-medium text-foreground">{film.final ? "The final film" : "The current cut"}</span>
        <span>Rendered {when(film.at)}</span>
        <a href={film.src} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" translate="no">
          {film.path}
          <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </figcaption>
    </figure>
  )
}

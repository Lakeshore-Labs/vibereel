import { ArrowUpRightIcon } from "lucide-react"
import type { Board } from "../../../src/board"
import { count, when } from "@/lib/format"

// Where the film stands: one line, read from the handoff files by the server, and what is approved so far.
export function Standing({ board }: { board: Board }) {
  const { line, detail, finished } = board.standing
  return (
    <div className="flex flex-col gap-4">
      <p className="type-title">{line}</p>
      {detail && <p className="text-muted-foreground type-body">{detail}</p>}
      {finished && board.film && <p className="type-body">Watch the final film, and send a note if anything should change.</p>}
      {board.open > 0 && (
        <p className="text-muted-foreground type-body">
          {count(board.open, "note")} you sent earlier {board.open === 1 ? "is" : "are"} still open.
        </p>
      )}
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

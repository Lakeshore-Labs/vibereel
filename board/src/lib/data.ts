import * as React from "react"
import type { Board } from "../../../src/board"

declare global {
  // A snapshot's data, inlined by `vibereel board --snapshot` (an interface, to merge with Window's own).
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface Window {
    __BOARD__?: Board
  }
}

type State =
  | { kind: "loading" }
  | { kind: "ready"; board: Board }
  | { kind: "error"; message: string }

// The board's data: inlined in a snapshot, else from the server, fetched again each time the film's files change.
export function useBoard() {
  const [state, setState] = React.useState<State>(() =>
    window.__BOARD__ ? { kind: "ready", board: window.__BOARD__ } : { kind: "loading" }
  )

  const load = React.useCallback(async () => {
    try {
      const response = await fetch("/api/board", { cache: "no-store" })
      if (!response.ok) throw new Error(`The board server answered ${response.status}.`)
      setState({ kind: "ready", board: (await response.json()) as Board })
    } catch (error) {
      setState({ kind: "error", message: error instanceof Error ? error.message : String(error) })
    }
  }, [])

  React.useEffect(() => {
    if (window.__BOARD__) return
    // Fetched once the event stream is open, and again on each change and after each reconnection.
    const events = new EventSource("/api/events")
    events.addEventListener("open", () => {
      void load()
    })
    events.addEventListener("error", () => {
      if (events.readyState === EventSource.CLOSED) setState({ kind: "error", message: "The connection to the board server closed." })
    })
    events.addEventListener("change", () => void load())
    return () => { events.close() }
  }, [load])

  return { state, reload: load }
}

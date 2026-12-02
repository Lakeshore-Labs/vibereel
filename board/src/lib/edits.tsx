import * as React from "react"
import type { Edit, Target } from "../../../src/board"
import { toast } from "@/components/ui/toast"

// The reviewer's changes not yet sent: per target, a new text, a note, or both. Kept in localStorage per film, so a
// reload does not lose them.
export type Pending = Edit & { place: string }
type Changes = Record<string, Pending>

const keyOf = (t: Target) => JSON.stringify(t)

type Store = {
  changes: Changes
  get: (target: Target) => Pending | undefined
  setText: (target: Target, place: string, before: string, after: string) => void
  setNote: (target: Target, place: string, note: string) => void
  // Removes a note, with a toast to bring it back.
  removeNote: (target: Target, place: string) => void
  clear: () => void
}

const Context = React.createContext<Store | undefined>(undefined)

function tidy(p: Pending): Pending | undefined {
  const { before, after, note, ...rest } = p
  const edited = before !== undefined && after !== undefined && after.trim() !== before.trim()
  const noted = note?.trim()
  if (!edited && !noted) return undefined
  return { ...rest, ...(edited && { before, after }), ...(noted && { note: noted }) }
}

export function EditsProvider({ video, children }: { video: string; children: React.ReactNode }) {
  const storage = `vibereel-board:${video}`
  const [changes, setChanges] = React.useState<Changes>(() => {
    try {
      return JSON.parse(localStorage.getItem(storage) ?? "{}") as Changes
    } catch {
      return {}
    }
  })

  React.useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify(changes))
    } catch {
      // Storage full or off: the changes still live in the page.
    }
  }, [changes, storage])

  const update = React.useCallback((target: Target, place: string, change: Partial<Edit>) => {
    setChanges((all) => {
      const key = keyOf(target)
      const next = tidy({ ...(all[key] ?? { target, place }), ...change })
      const { [key]: _old, ...rest } = all
      return next ? { ...rest, [key]: next } : rest
    })
  }, [])

  const store = React.useMemo<Store>(() => {
    const get = (target: Target) => {
      const key = keyOf(target)
      return Object.hasOwn(changes, key) ? changes[key] : undefined
    }
    return {
      changes,
      get,
      setText: (target, place, before, after) => { update(target, place, { before, after }) },
      setNote: (target, place, note) => { update(target, place, { note }) },
      removeNote: (target, place) => {
        const note = get(target)?.note
        update(target, place, { note: "" })
        if (!note) return
        const id: string = toast.add({
          title: "Note removed",
          actionProps: {
            children: "Undo",
            onClick: () => {
              update(target, place, { note })
              toast.close(id)
            },
          },
        })
      },
      clear: () => { setChanges({}) },
    }
  }, [changes, update])

  return <Context.Provider value={store}>{children}</Context.Provider>
}

export function useEdits() {
  const store = React.useContext(Context)
  if (!store) throw new Error("useEdits outside EditsProvider")
  return store
}

// Whether a beat has changes waiting.
export const beatHasChanges = (changes: Changes, beat: string) =>
  Object.values(changes).some((c) => c.target.kind === "beat" && c.target.beat === beat)

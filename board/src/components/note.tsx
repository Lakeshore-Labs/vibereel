import * as React from "react"
import { PencilIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

// A note being written.
export function NoteEditor({
  name,
  initial,
  onSave,
  onCancel,
}: {
  name: string
  initial: string
  onSave: (note: string) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = React.useState(initial)
  const id = React.useId()
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(draft)
      }}
    >
      <label htmlFor={id} className="sr-only">
        Note on the {name}
      </label>
      <Textarea
        id={id}
        name="note"
        autoComplete="off"
        value={draft}
        onChange={(e) => { setDraft(e.target.value) }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel()
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onSave(draft)
        }}
        placeholder={`What should change in the ${name}…`}
        // The reviewer just asked to write a note: the cursor goes there.
        autoFocus
        className="min-h-20 bg-card"
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!draft.trim()}>
          Add Note
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

// A note left, in grease pencil.
export function NoteMark({ note, onEdit, onRemove }: { note: string; onEdit: () => void; onRemove: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-md border-l-[3px] border-mark bg-mark/15 py-2 pr-1 pl-3 dark:bg-mark/10">
      <p className="min-w-0 flex-1 py-0.5 break-words type-body">
        <span className="sr-only">Your note: </span>
        {note}
      </p>
      <div className="flex shrink-0">
        <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Edit note">
          <PencilIcon aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label="Remove note">
          <Trash2Icon aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

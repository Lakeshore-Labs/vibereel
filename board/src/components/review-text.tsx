import * as React from "react"
import { MessageSquarePlusIcon, PencilIcon, Undo2Icon } from "lucide-react"
import type { Target } from "../../../src/board"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Textarea } from "@/components/ui/textarea"
import { useEdits } from "@/lib/edits"
import { cn } from "@/lib/utils"
import { NoteEditor, NoteMark } from "@/components/note"

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)

// A text the reviewer can rewrite in place or leave a note on. Its edit shows as a grease-pencil mark, with the words
// it replaced underneath.
export function ReviewText({
  target,
  place,
  name,
  value,
  className,
  editable = true,
  label,
  labelClassName,
  labelBelow = false,
  as: Tag = "p",
}: {
  target: Target
  // Where this text is, for the list of changes ("Connect, voice-over").
  place: string
  // What the text is, for labels ("voice-over").
  name: string
  value: string
  className?: string
  editable?: boolean
  // Shown above the text, with the Edit and Note buttons beside it. Without one, the buttons show on hover, over the
  // text's corner (and below it on touch screens).
  label?: React.ReactNode
  labelClassName?: string
  labelBelow?: boolean
  as?: "p" | "div" | "blockquote"
}) {
  const edits = useEdits()
  const pending = edits.get(target)
  const text = pending?.after ?? value
  const [editing, setEditing] = React.useState(false)
  const [noting, setNoting] = React.useState(false)
  const [draft, setDraft] = React.useState(text)
  const id = React.useId()

  const start = () => {
    setDraft(text)
    setEditing(true)
  }
  const save = () => {
    edits.setText(target, place, value, draft)
    setEditing(false)
  }

  const actions = !editing && !noting && (
    <div className="flex items-center gap-0.5">
      {editable && (
        <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={start} aria-label={`Edit the ${name}`}>
          <PencilIcon data-icon="inline-start" aria-hidden="true" />
          Edit
        </Button>
      )}
      {!pending?.note && (
        <Button variant="ghost" size="xs" className="text-muted-foreground" onClick={() => { setNoting(true) }} aria-label={`Add a note on the ${name}`}>
          <MessageSquarePlusIcon data-icon="inline-start" aria-hidden="true" />
          Note
        </Button>
      )}
    </div>
  )

  return (
    <div className="group/text relative flex flex-col gap-2">
      {label !== undefined ? (
        <div className={cn("-mb-0.5 flex min-h-6 items-center gap-2", labelBelow && "order-last mt-1 mb-0")}>
          <span className={cn("text-muted-foreground type-label", labelClassName)}>{label}</span>
          <div className={labelBelow ? "-ml-1" : "-mr-2 ml-auto"}>{actions}</div>
        </div>
      ) : (
        actions && (
          <div className="-mx-1 order-last rounded-md [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:absolute [@media(hover:hover)]:-top-1 [@media(hover:hover)]:right-0 [@media(hover:hover)]:bg-card [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:shadow-sm [@media(hover:hover)]:ring-1 [@media(hover:hover)]:ring-foreground/10 [@media(hover:hover)]:group-hover/text:pointer-events-auto [@media(hover:hover)]:group-hover/text:opacity-100 [@media(hover:hover)]:group-focus-within/text:pointer-events-auto [@media(hover:hover)]:group-focus-within/text:opacity-100">
            {actions}
          </div>
        )
      )}
      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <label htmlFor={id} className="sr-only">
            Edit the {name}
          </label>
          <Textarea
            id={id}
            name={name}
            autoComplete="off"
            value={draft}
            onChange={(e) => { setDraft(e.target.value) }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setEditing(false)
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save()
            }}
            // The reviewer just asked to edit this text: the cursor goes there.
            autoFocus
            className={cn("resize-none bg-card", className)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm">
              Save Edit
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setEditing(false) }}>
              Cancel
            </Button>
            <span className="ml-auto hidden text-muted-foreground type-small sm:inline">
              <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd> <Kbd>Enter</Kbd> to save, <Kbd>Esc</Kbd> to cancel
            </span>
          </div>
        </form>
      ) : (
        <div
          className={cn(
            "relative",
            pending?.after !== undefined &&
              "before:absolute before:inset-y-0 before:-left-3 before:w-[3px] before:rounded-full before:bg-mark sm:before:-left-4"
          )}
        >
          <Tag className={cn("break-words", className)}>{text}</Tag>
          {pending?.after !== undefined && (
            <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-muted-foreground type-small">
              <span>
                <span className="font-medium text-mark-ink">Edited.</span> Was: <span className="line-through decoration-muted-foreground/60">{value}</span>
              </span>
              <Button
                variant="link"
                size="xs"
                className="h-auto px-0 text-muted-foreground hover:text-foreground"
                onClick={() => { edits.setText(target, place, value, value) }}
              >
                <Undo2Icon data-icon="inline-start" aria-hidden="true" />
                Undo
              </Button>
            </p>
          )}
        </div>
      )}

      {pending?.note && !noting && (
        <NoteMark note={pending.note} onEdit={() => { setNoting(true) }} onRemove={() => { edits.removeNote(target, place) }} />
      )}
      {noting && (
        <NoteEditor
          name={name}
          initial={pending?.note ?? ""}
          onSave={(note) => {
            edits.setNote(target, place, note)
            setNoting(false)
          }}
          onCancel={() => { setNoting(false) }}
        />
      )}
    </div>
  )
}

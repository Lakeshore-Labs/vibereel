import * as React from "react"
import { SendIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { changeOf } from "../../../src/board"
import { useEdits } from "@/lib/edits"
import { count } from "@/lib/format"

// The one Send for every edit and note: a review of what goes, then feedback.md.
export function SendChanges({ video, snapshot }: { video: string; snapshot: boolean }) {
  const edits = useEdits()
  const list = Object.values(edits.changes)
  const [open, setOpen] = React.useState(false)
  const [sending, setSending] = React.useState(false)
  const [error, setError] = React.useState<string>()
  const n = list.length

  const send = async () => {
    setSending(true)
    setError(undefined)
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(list.map(({ place: _place, ...edit }) => edit)),
      })
      const answer = (await response.json()) as { file?: string; error?: string }
      if (!response.ok) throw new Error(answer.error ?? `The board server answered ${response.status}.`)
      edits.clear()
      setOpen(false)
      toast.add({ title: `Sent ${count(n, "change")}`, description: `Added to ${answer.file ?? "feedback.md"}.`, type: "success" })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSending(false)
    }
  }

  const label = n ? `Send ${count(n, "Change")}` : "Send Changes"
  const button = (
    <Button onClick={() => { setOpen(true) }} disabled={!n || snapshot} className="tabular-nums">
      <SendIcon data-icon="inline-start" aria-hidden="true" />
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{n ? `Send ${n}` : "Send"}</span>
    </Button>
  )

  return (
    <>
      {!n || snapshot ? (
        <Tooltip>
          <TooltipTrigger render={<span tabIndex={0} className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />}>{button}</TooltipTrigger>
          <TooltipContent>{snapshot ? "Sending is off in a snapshot. Open the live board to send." : "Edit a line or add a note first."}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-5 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl leading-tight font-semibold [font-stretch:88%]">{label}</DialogTitle>
            <DialogDescription className="type-body">
              Each one is added to the film&rsquo;s feedback list, <span translate="no">videos/{video}/feedback.md</span>, for whoever made that part.
            </DialogDescription>
          </DialogHeader>
          <ol className="-mx-4 -mb-5 flex max-h-[min(60svh,32rem)] flex-col divide-y overflow-y-auto overscroll-contain border-t px-4">
            {list.map((c) => {
              const change = c.before !== undefined && c.after !== undefined ? changeOf(c.before, c.after) : undefined
              return (
                <li key={JSON.stringify(c.target)} className="flex flex-col gap-1 py-3">
                  <span className="text-muted-foreground type-label">{c.place}</span>
                  {change && (
                    <p className="break-words type-body">
                      {change.from ? (
                        <>
                          Change <q className="line-through decoration-muted-foreground/60">{change.from}</q> to <q className="rounded-sm bg-mark/25 px-0.5">{change.to}</q>
                        </>
                      ) : (
                        <>
                          Write <q className="rounded-sm bg-mark/25 px-0.5">{change.to}</q>
                        </>
                      )}
                    </p>
                  )}
                  {c.note && <p className="break-words type-body">Note: {c.note}</p>}
                </li>
              )
            })}
          </ol>
          {error && (
            <p role="alert" className="text-destructive type-small">
              Not sent: {error} Check that <span translate="no">vibereel board</span> is still running, then try again.
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setOpen(false) }}>
              Keep Editing
            </Button>
            <Button onClick={() => void send()} disabled={sending}>
              {sending ? <Spinner data-icon="inline-start" /> : <SendIcon data-icon="inline-start" aria-hidden="true" />}
              {sending ? "Sending…" : label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

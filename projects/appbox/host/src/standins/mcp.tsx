// Stand-in: an AI client with the organization's Refunds app connected over MCP. A request becomes a call of
// the app's operation, the app's own approval screen renders in the chat (an MCP App), and a change
// to the app is made and built from the same chat. A generic client, not any vendor's UI. Plays by itself.
import { useEffect, useState } from 'react'
import { Check, Code2, Hammer, Plug, Shield, Sparkles, Undo2 } from 'lucide-react'
import { Badge, Button } from '@appbox/platform-web'
import { brand, data } from '@/brand'
import { cn } from '@/lib/utils'
import { Bubble as UIBubble, BubbleContent } from '@/components/ui/bubble'
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker'
import { paper } from './kit'

const at = [600, 1500, 2600, 4300, 5300, 6400, 7400] // ms each step appears
// The chat's turns as shadcn bubbles; each tool call as a marker in the run log (ReUI marker).
const Bubble = ({ me, children }: { me?: boolean; children: React.ReactNode }) => (
  <UIBubble align={me ? 'end' : 'start'} variant={me ? 'default' : 'muted'} className="max-w-[70%] animate-in fade-in slide-in-from-bottom-2 duration-500"><BubbleContent className="px-4 py-3 text-[15px] leading-relaxed">{children}</BubbleContent></UIBubble>
)
const Call = ({ op, args, done }: { op: string; args: string; done: boolean }) => (
  <Marker className="rounded-md border bg-card px-4 py-2.5 text-sm shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
    <MarkerIcon className="text-primary"><Plug /></MarkerIcon>
    <MarkerContent className="flex min-w-0 flex-1 items-center gap-3">
      <span className="font-medium">{brand.domain.split('.')[0]}-refunds</span><code className="rounded bg-muted px-1.5 py-0.5 text-xs">{op}</code>
      <span className="truncate text-muted-foreground">{args}</span>
      <span className="ml-auto">{done ? <Check className="size-4 text-emerald-600" /> : <span className="block size-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />}</span>
    </MarkerContent>
  </Marker>
)

export function Mcp() {
  const [t, setT] = useState(0)
  useEffect(() => { const s = Date.now(); const i = setInterval(() => setT(Date.now() - s), 100); return () => clearInterval(i) }, [])
  const shown = (n: number) => t >= at[n]
  const m = data.mcp, approver = data.people.approver.name
  const [approved, setApproved] = useState(false)
  useEffect(() => { if (t >= 3600 && !approved) setApproved(true) }, [t, approved])
  return (
    <div className="flex h-full text-foreground" style={paper}>
      <aside className="w-72 shrink-0 border-r bg-muted/30 p-5">
        <div className="mb-6 flex items-center gap-2 font-semibold"><Sparkles className="size-5 text-primary" />Your AI assistant</div>
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Connected over MCP</div>
        <div className="space-y-2">
          {[[`${brand.name} Refunds`, `refunds.${brand.domain}/mcp`, true], [`${brand.name} Incidents`, `incidents.${brand.domain}/mcp`, false]].map(([n, u, on]) => (
            <div key={String(n)} className={cn('rounded-xl border bg-card p-3', on && 'ring-2 ring-primary/30')}>
              <div className="flex items-center gap-2 text-sm font-medium"><span className="flex size-6 items-center justify-center rounded-md text-xs font-bold text-white" style={{ background: brand.mark }}>{brand.name[0]}</span>{n}</div>
              <div className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{u}</div>
              <div className="mt-2 flex items-center gap-1 text-xs text-emerald-700"><Shield className="size-3" />Signed in as {approver}</div>
            </div>
          ))}
        </div>
        <div className="mt-8 text-xs text-muted-foreground">The same apps connect to Claude, ChatGPT and any MCP client.</div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-10 py-8">
          {shown(0) && <Bubble me>{m.ask}</Bubble>}
          {shown(1) && <Call op="requestRefund" args={m.args} done={shown(2)} />}
          {shown(2) && (
            // The app's own screen, rendered in the chat: an MCP App view.
            <div className="max-w-xl overflow-hidden rounded-2xl border bg-card shadow-lg animate-in fade-in zoom-in-95 duration-500">
              <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground"><Undo2 className="size-3.5" />Refunds · app view<Badge variant="secondary" className="ml-auto">MCP App</Badge></div>
              <div className="space-y-3 p-5">
                <div className="flex items-baseline justify-between"><div className="text-lg font-semibold">{m.title}</div><span className="text-sm text-muted-foreground">ord_8KQ2</span></div>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  {m.facts.map(([k, v]) => <div key={k} className="rounded-lg bg-muted/50 p-2"><div className="text-xs text-muted-foreground">{k}</div><div className="font-medium">{v}</div></div>)}
                </div>
                {approved
                  ? <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-700 animate-in fade-in"><Check className="size-4" />Approved by {approver} · rf_2291</div>
                  : <div className="flex justify-end gap-2"><Button variant="ghost">Decline</Button><Button>Approve</Button></div>}
              </div>
            </div>
          )}
          {shown(3) && <Bubble>{m.reply}</Bubble>}
          {shown(4) && <Bubble me>{m.change}</Bubble>}
          {shown(5) && <Call op="writeFiles" args="schema.sql · openapi.yaml · pages/Refund.tsx" done={shown(6)} />}
          {shown(6) && (
            <div className="flex items-center gap-3 rounded-xl border bg-card px-4 py-2.5 text-sm shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
              <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700"><Hammer className="size-4" /></span>
              <span className="font-medium">Built Refunds v15</span><span className="text-muted-foreground">0 diagnostics · live on {brand.name}'s desktop</span><Code2 className="ml-auto size-4 text-muted-foreground" />
            </div>
          )}
        </div>
        <div className="border-t px-10 py-5"><div className="rounded-2xl border bg-card px-5 py-3.5 text-muted-foreground">Message your assistant…</div></div>
      </main>
    </div>
  )
}

import * as React from "react"
import { CameraIcon, ClapperboardIcon, ListIcon, MoonIcon, RotateCwIcon, SunIcon } from "lucide-react"
import type { Board } from "../../src/board"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { BeatSection } from "@/components/beat"
import { Brief } from "@/components/brief"
import { Contents } from "@/components/nav"
import { ReviewText } from "@/components/review-text"
import { SendChanges } from "@/components/send"
import { Film, Standing } from "@/components/standing"
import { StudioButton, useStudioRunning } from "@/components/studio"
import { useTheme } from "@/components/theme-provider"
import { useBoard } from "@/lib/data"
import { EditsProvider, useEdits } from "@/lib/edits"
import { count, timecode, when } from "@/lib/format"

export function App() {
  const { state, reload } = useBoard()
  if (state.kind === "loading") return <Loading />
  if (state.kind === "error")
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle className="type-beat">The board can&rsquo;t reach its server</EmptyTitle>
            <EmptyDescription className="type-body">
              {state.message} Start it again with <code translate="no">vibereel board</code> in the film&rsquo;s project, then reload.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => void reload()}>
              <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
              Try Again
            </Button>
          </EmptyContent>
        </Empty>
      </main>
    )
  return (
    <EditsProvider video={state.board.video}>
      <BoardPage board={state.board} />
    </EditsProvider>
  )
}

function BoardPage({ board }: { board: Board }) {
  const snapshot = Boolean(board.snapshot)
  const { changes } = useEdits()
  const pending = Object.keys(changes).length
  const [navOpen, setNavOpen] = React.useState(false)
  const studioRunning = useStudioRunning(!snapshot)

  // Changes not sent are kept in this browser, but a warning before leaving says they have not gone anywhere.
  React.useEffect(() => {
    if (!pending || snapshot) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener("beforeunload", warn)
    return () => { window.removeEventListener("beforeunload", warn) }
  }, [pending, snapshot])

  React.useEffect(() => {
    document.title = `${board.video}: review board`
  }, [board.video])

  const last = board.beats.at(-1)
  const length = last?.end

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring">
        Skip to the board
      </a>
      <header className="sticky top-0 z-40 border-b bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md supports-backdrop-filter:bg-background/75">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Sheet open={navOpen} onOpenChange={setNavOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="-ml-2 xl:hidden" aria-label="Contents" />}>
              <ListIcon aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 overflow-y-auto overscroll-contain">
              <SheetHeader>
                <SheetTitle translate="no">{board.video}</SheetTitle>
              </SheetHeader>
              <Contents board={board} onNavigate={() => { setNavOpen(false) }} className="px-2 pb-6" />
            </SheetContent>
          </Sheet>
          <h1 className="flex min-w-0 items-baseline gap-2.5">
            <span className="truncate text-[1.0625rem] font-semibold [font-stretch:85%]" translate="no">
              {board.video}
            </span>
            <span className="hidden font-normal text-muted-foreground type-small sm:inline">Review board</span>
          </h1>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <StudioButton href={board.studio} what="the film" short />
            <ThemeToggle />
            <SendChanges video={board.video} snapshot={snapshot} />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 sm:px-6 lg:px-8 xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-14">
        <aside className="hidden xl:block">
          <Contents board={board} className="sticky top-14 max-h-[calc(100svh-3.5rem)] overflow-y-auto overscroll-contain py-10 pr-2" />
        </aside>

        <main id="main" className="min-w-0 pb-24">
          {snapshot && board.snapshot && (
            <Alert className="mt-6">
              <CameraIcon aria-hidden="true" />
              <AlertTitle>Snapshot from {when(board.snapshot)}, sending is off</AlertTitle>
              <AlertDescription>
                <p>
                  Edits and notes work here but stay in this browser. To send them, open the live board: <Code>vibereel board {board.video}</Code>
                </p>
                <p>
                  Open in Studio works on a computer where Remotion Studio is running: <Code>pnpm studio</Code> in the film&rsquo;s project.
                </p>
              </AlertDescription>
            </Alert>
          )}
          {studioRunning === false && (
            <Alert className="mt-6">
              <ClapperboardIcon aria-hidden="true" />
              <AlertTitle>Remotion Studio isn&rsquo;t running</AlertTitle>
              <AlertDescription>
                <p>
                  To open the film or a beat in Studio, run <Code>pnpm studio</Code> in the film&rsquo;s project, then use Open in Studio. This note goes
                  once Studio is up.
                </p>
              </AlertDescription>
            </Alert>
          )}

          <section id="film" aria-label="The film" className="scroll-mt-20 pt-8 sm:pt-12">
            {board.statement ? (
              <div className="max-w-[58rem]">
                <ReviewText
                  target={{ kind: "brief", label: "The statement the film leaves" }}
                  place="Brief, the statement the film leaves"
                  name="statement"
                  value={board.statement}
                  as="blockquote"
                  className="max-w-[26ch] type-statement"
                  label="The line the viewer should leave with"
                  labelBelow
                />
              </div>
            ) : (
              <p className="text-muted-foreground type-title">The brief has no statement yet.</p>
            )}

            <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-12">
              <Film board={board} />
              <Standing board={board} />
            </div>
          </section>

          <Separator className="my-12 sm:my-16" />

          <section id="brief" aria-labelledby="brief-title" className="scroll-mt-20">
            <h2 id="brief-title" className="mb-10 type-title">
              Brief
            </h2>
            <Brief board={board} />
          </section>

          <Separator className="my-12 sm:my-16" />

          <section id="beats" aria-labelledby="beats-title" className="scroll-mt-20">
            <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 id="beats-title" className="type-title">
                Beats
              </h2>
              <p className="text-muted-foreground tabular-nums type-small">
                {count(board.beats.length, "beat")}
                {length !== undefined && <>, {timecode(length)} in all</>}
              </p>
            </div>
            {board.beats.length ? (
              <div className="divide-y">
                {board.beats.map((b, i) => (
                  <BeatSection key={b.id} beat={b} number={i + 1} fps={board.fps} />
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground type-body">No beats yet. They show here once the script is written.</p>
            )}
          </section>
        </main>
      </div>
    </>
  )
}

const Code = ({ children }: { children: React.ReactNode }) => (
  <code translate="no" className="rounded-sm bg-muted px-1 py-0.5 text-[0.85em] whitespace-nowrap">
    {children}
  </code>
)

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
  return (
    <Button variant="ghost" size="icon" onClick={() => { setTheme(dark ? "light" : "dark") }} aria-label={dark ? "Switch to light" : "Switch to dark"}>
      {dark ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
    </Button>
  )
}

function Loading() {
  return (
    <main className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-14 sm:px-6 lg:px-8 xl:pl-[17.5rem]" aria-busy="true">
      <span className="sr-only" role="status">
        Loading the board…
      </span>
      <Skeleton className="h-16 w-3/4" />
      <Skeleton className="h-16 w-1/2" />
      <div className="grid gap-10 lg:grid-cols-[7fr_4fr]">
        <Skeleton className="aspect-video w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </main>
  )
}

import { ArrowUpRightIcon, ClapperboardIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// A link to the film, or one beat, in Remotion Studio, always shown (in a snapshot too): it works wherever Studio runs.
export function StudioButton({ href, what, short, className }: { href: string; what: string; short?: boolean; className?: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn("shrink-0", className)}
      nativeButton={false}
      render={<a href={href} target="_blank" rel="noreferrer" aria-label={`Open ${what} in Remotion Studio (opens in a new tab)`} />}
    >
      <ClapperboardIcon data-icon="inline-start" aria-hidden="true" />
      {short ? (
        <>
          <span className="sm:hidden">Studio</span>
          <span className="hidden sm:inline">Open in Studio</span>
        </>
      ) : (
        "Open in Studio"
      )}
      <ArrowUpRightIcon data-icon="inline-end" className="text-muted-foreground" aria-hidden="true" />
    </Button>
  )
}

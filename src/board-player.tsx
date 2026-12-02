// The board's live player: a page that plays one of the project's own compositions (`?composition=<id>`) with
// @remotion/player, no render. `vibereel board` bundles it with the project's Remotion bundler and config in place of
// Remotion's render entry (src/node/board-player.ts), so the project's remotion.ts registers its root as it does for
// Studio; the page collects the compositions the way Studio does (the root inside Remotion's composition manager),
// resolves the one asked for (calculateMetadata included) and plays it. It tells the board whether it plays, so the
// board can fall back to the rendered MP4.
import { Player } from '@remotion/player'
import { type ComponentType, createElement, useContext, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Internals, type VideoConfig } from 'remotion'

type Registered = {
  id: string
  component: ComponentType<Record<string, unknown>>
  defaultProps: Record<string, unknown>
  calculateMetadata: unknown
  durationInFrames?: number
  fps?: number
  width?: number
  height?: number
}
type Message = { type: 'vibereel-player'; composition: string; status: 'playing' | 'error'; message?: string }

const query = new URLSearchParams(location.search)
const id = query.get('composition') ?? ''
// The frame it shows before it plays (`&frame=`), so a film that opens on black does not look empty.
const initialFrame = Number(query.get('frame') ?? 0)
const tell = (status: Message['status'], message?: string) => {
  const m: Message = { type: 'vibereel-player', composition: id, status, ...(message && { message }) }
  parent.postMessage(m, '*')
}
window.addEventListener('error', (e) => { tell('error', e.message) })
window.addEventListener('unhandledrejection', (e) => { tell('error', String(e.reason)) })

// Once the first frame is drawn: as Remotion's renderer waits before it takes a frame, no delayRender() pending (fonts,
// images, media, data) for 300 ms, then the fonts and two animation frames; at most 15 s. Until then the board shows its
// loading note, not a black frame.
async function drawn() {
  const scope = window as unknown as { remotion_delayRenderHandles?: unknown[] }
  await new Promise<void>((resolve) => {
    const start = Date.now()
    let clear = 0
    const timer = window.setInterval(() => {
      clear = (scope.remotion_delayRenderHandles ?? []).length ? 0 : clear + 1
      if (clear >= 3 || Date.now() - start > 15_000) {
        window.clearInterval(timer)
        resolve()
      }
    }, 100)
  })
  await document.fonts.ready
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
}

// Reports the registered compositions once the root has mounted them.
function Collect({ onFound }: { onFound: (all: Registered[]) => void }) {
  const { compositions } = useContext(Internals.CompositionManager) as unknown as { compositions: Registered[] }
  useEffect(() => {
    if (compositions.length) onFound(compositions)
  }, [compositions, onFound])
  return null
}

function Play({ composition }: { composition: Registered }) {
  const [config, setConfig] = useState<VideoConfig>()
  useEffect(() => {
    const signal = new AbortController()
    const resolve = Internals.resolveVideoConfig as unknown as (p: Record<string, unknown>) => VideoConfig | Promise<VideoConfig>
    Promise.resolve(resolve({
      calculateMetadata: composition.calculateMetadata,
      signal: signal.signal,
      defaultProps: composition.defaultProps,
      // As Studio resolves a composition: its default props are the props.
      inputProps: composition.defaultProps,
      compositionId: composition.id,
      compositionDurationInFrames: composition.durationInFrames ?? null,
      compositionFps: composition.fps ?? null,
      compositionWidth: composition.width ?? null,
      compositionHeight: composition.height ?? null,
    })).then(setConfig, (error: unknown) => {
      console.error(error)
      tell('error', error instanceof Error ? error.message : String(error))
    })
    return () => { signal.abort() }
  }, [composition])
  // The composition, saying it plays once its first frame is drawn (not when its metadata resolves).
  const Shown = useMemo(() => {
    const Shown = (props: Record<string, unknown>) => {
      useEffect(() => {
        void drawn().then(() => { tell('playing') })
      }, [])
      return createElement(composition.component, props)
    }
    return Shown
  }, [composition])
  if (!config) return null
  return (
    <Player
      component={Shown}
      inputProps={config.props}
      durationInFrames={config.durationInFrames}
      fps={config.fps}
      compositionWidth={config.width}
      compositionHeight={config.height}
      initialFrame={Math.min(Math.max(0, Math.round(initialFrame) || 0), config.durationInFrames - 1)}
      controls
      clickToPlay
      doubleClickToFullscreen
      allowFullscreen
      spaceKeyToPlayOrPause
      acknowledgeRemotionLicense
      style={{ width: '100%', aspectRatio: `${String(config.width)} / ${String(config.height)}` }}
    />
  )
}

Internals.waitForRoot((Root) => {
  const registry = document.createElement('div')
  registry.hidden = true
  document.body.append(registry)
  const player = document.getElementById('player') ?? document.body
  const Manager = Internals.CompositionManagerProvider as unknown as ComponentType<Record<string, unknown>>
  let shown = false
  const onFound = (all: Registered[]) => {
    if (shown) return
    shown = true
    const composition = all.find((c) => c.id === id)
    if (!composition) {
      tell('error', `The project has no composition "${id}".`)
      return
    }
    createRoot(player).render(<Play composition={composition} />)
  }
  // As Remotion's render entry evaluates a root to list its compositions.
  const Contexts = Internals.RemotionRootContexts as unknown as ComponentType<Record<string, unknown>>
  const Assets = Internals.RenderAssetManagerProvider as unknown as ComponentType<Record<string, unknown>>
  createRoot(registry).render(
    <Manager onlyRenderComposition={null} currentCompositionMetadata={null} initialCompositions={[]} initialCanvasContent={null}>
      <Contexts frameState={null} audioEnabled={false} videoEnabled={false} logLevel="info" numberOfAudioTags={0} audioLatencyHint="playback" _experimentalKeepAudioContextAlive={false}>
        <Assets collectAssets={null}>
          <Root />
        </Assets>
      </Contexts>
      <Collect onFound={onFound} />
    </Manager>
  )
})

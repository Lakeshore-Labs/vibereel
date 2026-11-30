// The host: our real desktop, white-labelled by the organization's brand (brand.tsx: Meridian by
// default, ?brand=northwind for the other), its windows the stand-ins for screens the product does not
// have yet. ?show=<id> opens one as a window; a fresh document every load.
import {
  Appearance,
  component,
  createDesktopStore,
  Desktop,
  memoryStorage,
  registerComponents,
  shells,
  type Document,
  type Item,
  type Listed,
  type Open,
} from '@appbox/platform-web/desktop'
import {
  AppWindow,
  BookOpen,
  Code2,
  CreditCard,
  LayoutGrid,
  Link2,
  MessageSquare,
  Palette,
  ReceiptText,
  Siren,
  Sparkles,
  Undo2,
  UserPlus,
  Users,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { initializePageDocument, createPageSurface } from '@appbox/platform-web/page'
import { Toaster } from '@/components/ui/sonner'
import { brand, data, useBrand } from './brand'
import { icons } from './icons'
import { Applications } from './standins/applications'
import { CatalogApp } from './standins/apps/catalog'
import { DunningApp } from './standins/apps/dunning'
import { ExpensesApp } from './standins/apps/expenses'
import { HiringApp } from './standins/apps/hiring'
import { IncidentsApp } from './standins/apps/incidents'
import { RefundsApp } from './standins/apps/refunds'
import { Assistants } from './standins/assistants'
import { AssistantEditor } from './standins/assistants/editor'
import { Install } from './standins/install'

import { Builder } from './standins/builder'
import { IncidentsCard, OpenIncidentsCard, RefundsCard, RevenueCard } from './standins/cards'
import { Editor, Repo } from './standins/checkout'
import { Connections } from './standins/connections'
import { Devices } from './standins/devices'
import { DevTerm } from './standins/devterm'
import { Mcp } from './standins/mcp'
import { RecordPage } from './standins/record'
import { Recovery } from './standins/recovery'
import { SigninPage } from './standins/signin'
import { Social } from './standins/social'
import { Branding, Organization } from './standins/organization'
import { Tray } from './standins/tray'
import { Workflow as RefundWorkflow } from './standins/workflow'
import './index.css'

const standins = {
  'card-refunds': RefundsCard,
  'card-revenue': RevenueCard,
  'card-incidents': IncidentsCard,
  'card-open-incidents': OpenIncidentsCard,
  appearance: () => (
    <div className="appearance-host">
      <Appearance />
    </div>
  ),
  mcp: Mcp,
  devices: Devices,
  social: Social,
  recovery: Recovery,
  record: RecordPage,
  signin: SigninPage,
  devterm: DevTerm,
  refunds: RefundWorkflow,
  organization: () => <Organization />,
  branding: Branding,
  assistants: Assistants,
  builder: Builder,
  connections: Connections,
  applications: Applications,
  tray: Tray,
  editor: Editor,
  repo: Repo,
  'assistant-editor': AssistantEditor,
  install: Install,
  'refunds-app': RefundsApp,
  incidents: IncidentsApp,
  dunning: DunningApp,
  hiring: HiringApp,
  catalog: CatalogApp,
  expenses: ExpensesApp,
}
registerComponents(standins)

const item = (address: string): Item => ({ renderer: 'component', address })
// The organization's apps first (named as its data set's `own.desk` names them, if it does), then the OS's own.
// [listed id, name, icon, stand-in]
const desk = (i: number, name: string, Icon: LucideIcon): [string, LucideIcon] => {
  const d = data.own.desk?.[i]
  return d ? [d[0], icons[d[1]] ?? Icon] : [name, Icon]
}
const apps: [string, string, LucideIcon, string][] = [
  ['refunds', data.own.app, icons[data.own.icon] ?? Undo2, 'refunds-app'],
  ['incidents', ...desk(0, 'Incidents', Siren), 'incidents'],
  ['dunning', ...desk(1, 'Dunning', CreditCard), 'dunning'],
  ['hiring', ...desk(2, 'Hiring', UserPlus), 'hiring'],
  ['catalog', ...desk(3, 'Book Catalog', BookOpen), 'catalog'],
  ['expenses', ...desk(4, 'Expenses', ReceiptText), 'expenses'],
  ['workflows', 'Workflows', Workflow, 'refunds'],
  ['organization', 'Organization', Users, 'organization'],
  ['assistants', 'Assistants', Sparkles, 'assistants'],
  ['tray', 'Assistant', AppWindow, 'tray'],
  ['builder', 'Builder', Code2, 'builder'],
  ['connections', 'Connections', Link2, 'connections'],
  ['applications', 'Applications', LayoutGrid, 'applications'],
  ['appearance', 'Appearance', Palette, 'appearance'],
  ['mcp', 'AI assistant', MessageSquare, 'mcp'],
]
const story = new URLSearchParams(location.search).get('story')
// ?story=workspaces: Incidents also offers its open incidents as a live card to place.
const cardsOf: Record<string, Listed['items']> =
  story === 'workspaces' ? { incidents: [{ ...item('card-open-incidents'), name: 'Open incidents' }] } : {}
const allListed: Listed[] = apps.map(([id, name, Icon, address]) => ({
  id,
  name,
  icon: <Icon strokeWidth={1.65} />,
  items: [item(address), ...(cardsOf[id] ?? [])],
}))
// ?story=before: Meridian's desktop before Refunds exists; ?story=land: the same, then Refunds lands in
// the dock, on the desktop and as a live card, as the coder finishes building it. ?story=install: Meridian's
// desktop as it is; once the brand is Northwind's, without Refunds until the install stand-in installs it.
const later = new Set(['refunds', 'workflows'])
const without = allListed.filter((l) => !later.has(l.id))
const listed = story && story !== 'install' && story !== 'workspaces' ? without : allListed
const open = new URLSearchParams(location.search).get('show')
const win = (address: string): Open => ({
  id: 'window:1',
  item: item(address),
  mode: 'window',
  minimised: false,
  box: { x: 120, y: 70, w: 1680, h: 900 },
})
const card = (n: number, address: string, w: number, h: number): Open => ({
  id: `card:${n}`,
  item: item(address),
  mode: 'card',
  minimised: false,
  cells: { desktop: { w, h } },
})
// On a phone one live card, so the icons under it clear the dock.
// ?cards=none: a desktop without the live cards (the hero's, where the film's own cards are not the organization's).
const cards =
  new URLSearchParams(location.search).get('cards') === 'none'
    ? []
    : [card(1, 'card-refunds', 3, 2), card(2, 'card-revenue', 3, 2), card(3, 'card-incidents', 3, 2)].filter(
        (c) =>
          (!story || c.item.address !== 'card-refunds') && (innerWidth >= 600 || c.item.address !== 'card-revenue'),
      )
const base = { pinned: listed.map((l) => l.id), icons: listed.map((l) => ({ item: l.items[0] })) }
const at = (n: number, address: string, x: number, y: number, w: number, h: number): Open => ({
  id: `window:${n}`,
  item: item(address),
  mode: 'window',
  minimised: false,
  box: { x, y, w, h },
})
// ?story=workspaces: a workspace for each job, each with its own windows and live cards.
const workspaces =
  story === 'workspaces'
    ? [
        {
          ...base,
          name: 'Finance',
          open: [
            card(1, 'card-refunds', 3, 2),
            ...(innerWidth >= 600 ? [card(2, 'card-revenue', 3, 2)] : []),
            at(1, 'refunds-app', 700, 70, 1140, 800),
          ],
        },
        {
          ...base,
          name: 'Ops',
          open: [
            card(3, 'card-incidents', 3, 2),
            at(2, 'incidents', 90, 60, 1060, 760),
            at(3, 'dunning', 860, 200, 960, 680),
          ],
        },
        { ...base, name: 'Launch', open: [at(4, 'catalog', 1010, 60, 890, 540), at(5, 'hiring', 1050, 310, 850, 630)] },
      ]
    : [{ ...base, shell: brand.shell, open: [...cards, ...(open ? [win(open)] : [])] }]
const doc: Document = { skin: { wallpaper: 'brand' }, workspaces }

initializePageDocument(document)
const page = createPageSurface(document, () => ({ roots: [document.body], excluded: [] }))
const store = createDesktopStore(memoryStorage(), doc)

// A brand switch re-mounts the desktop over the same document: every window re-renders in the new
// brand, and the wallpaper goes back to the brand's.
function Root() {
  const id = useBrand()
  const [apps, setApps] = useState(listed)
  useEffect(() => {
    const {
      doc: { skin = {} },
      setSkin,
    } = store.getState()
    if (skin.wallpaper !== 'brand') setSkin({ ...skin, wallpaper: 'brand' })
  }, [id])
  useEffect(() => {
    if (story !== 'install') return
    const { dispatch } = store.getState()
    dispatch(0, { type: 'state', id: 'window:1', title: id === 'northwind' ? 'App Store' : 'Export' })
    if (id !== 'northwind') return
    setApps(without)
    dispatch(0, { type: 'removeIcon', address: 'refunds-app' })
    const installed = () => {
      setApps(allListed)
      dispatch(0, { type: 'addIcon', item: item('refunds-app') })
      dispatch(0, { type: 'close', id: 'window:1' })
      dispatch(0, {
        type: 'open',
        item: item('refunds-app'),
        mode: 'window',
        box: { x: 120, y: 70, w: 1680, h: 900 },
        viewport: { w: innerWidth, h: innerHeight },
      })
    }
    addEventListener('appbox:installed', installed)
    return () => removeEventListener('appbox:installed', installed)
  }, [id])
  // ?story=workspaces: the Open incidents card, once placed, takes a compact three-by-two cell.
  useEffect(() => {
    if (story !== 'workspaces') return
    return store.subscribe(({ doc, shown, dispatch }) => {
      const c = doc.workspaces[shown]?.open.find((o) => o.item.address === 'card-open-incidents')
      if (c && c.cells?.desktop?.h !== 2)
        dispatch(shown, {
          type: 'open',
          item: c.item,
          mode: 'card',
          cell: { w: 3, h: 2 },
          viewport: { w: innerWidth, h: innerHeight },
        })
    })
  }, [])
  // ?show=signin: the organization's sign-in page, in a window titled as one.
  useEffect(() => {
    if (open === 'signin') store.getState().dispatch(0, { type: 'state', id: 'window:1', title: 'Sign in' })
  }, [])
  // ?landAt=x,y: the cell the landing card takes (the hero's, clear of the site's title); otherwise the first free one.
  const landAt = new URLSearchParams(location.search).get('landAt')?.split(',').map(Number)
  useEffect(() => {
    if (story !== 'land') return
    const t = setTimeout(() => {
      const { dispatch } = store.getState()
      setApps(allListed)
      dispatch(0, { type: 'pin', pinned: allListed.map((l) => l.id) })
      dispatch(0, { type: 'addIcon', item: item('refunds-app') })
      dispatch(0, {
        type: 'open',
        item: item('card-refunds'),
        mode: 'card',
        cell: { w: 3, h: 2, ...(landAt && { x: landAt[0], y: landAt[1] }) },
        viewport: { w: innerWidth, h: innerHeight },
      })
    }, 2500)
    return () => clearTimeout(t)
  }, [])
  // ?story=install: the install stand-in's window is Builder's on Meridian, Applications' on Northwind.
  const owner = id === 'northwind' ? 'applications' : 'builder'
  const shown =
    story === 'install'
      ? apps.map((l) => (l.id === owner ? { ...l, items: [...l.items, item('install')] } : l))
      : apps
          // ?show=signin: the sign-in page is Organization's.
          .map((l) =>
            open === 'signin' && l.id === 'organization' ? { ...l, items: [...l.items, item('signin')] } : l,
          )
  return (
    <>
      {story === 'workspaces' && <WorkspaceName />}
      <Desktop key={id} page={page} store={store} listed={shown} renderers={{ component }} shells={shells} />
    </>
  )
}
// ?story=workspaces: the shown workspace's name, over the desktop, as it changes.
function WorkspaceName() {
  const { shown, doc } = useSyncExternalStore(store.subscribe, store.getState)
  const names = doc.workspaces.map((w) => w.name ?? '')
  if (!names[shown]) return null
  return (
    // On a phone, in the status bar's left corner, clear of the notch; on a desktop, over the dock.
    <div
      className={`pointer-events-none fixed z-50 flex ${innerWidth < 600 ? 'left-4 top-2.5 gap-2 px-2.5 py-1' : 'bottom-[104px] left-1/2 -translate-x-1/2 gap-3 px-4 py-2'} items-center rounded-[4px] bg-(--palette-text)/90 text-white shadow-xl backdrop-blur`}
    >
      <span
        key={shown}
        className="text-[15px] max-sm:text-[13px] font-extrabold tracking-tight animate-in fade-in slide-in-from-bottom-1 duration-300"
      >
        {names[shown]}
      </span>
      <span className="flex gap-1">
        {names.map((n, i) => (
          <i
            key={n}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === shown ? 'w-4 bg-primary' : 'w-1.5 bg-white/40'}`}
          />
        ))}
      </span>
    </div>
  )
}
// ?page=<id>: one page on its own at the viewport, as at its own address, without the desktop around it.
const pageId = new URLSearchParams(location.search).get('page') as keyof typeof standins | null
function Page({ id }: { id: keyof typeof standins }) {
  const brandId = useBrand()
  const Standin = standins[id]
  return (
    <div key={brandId} className="h-screen w-screen overflow-hidden bg-background text-foreground">
      <Standin />
    </div>
  )
}
// The kits' toasts (sonner), one place for every page.
createRoot(document.getElementById('root')!).render(
  <>
    {pageId ? <Page id={pageId} /> : <Root />}
    <Toaster position="bottom-right" />
  </>,
)

// The stand-ins' mock data, as types: plain data only (no React, no functions), so the host and the
// Remotion side can both import it, and structuredClone can copy a whole DataSet.
import type { AppsData } from './apps'

/** The organization, from its brand kit. */
export type Org = { name: string; domain: string; slug: string; tagline: string }

/** Who does what in the story; each data set names its own people for these parts (agent: the Refunds requester). */
export type Part = 'me' | 'approver' | 'analyst' | 'agent' | 'guest' | 'engineer'
export type Person = { name: string; email: string }

export type Role = 'editor' | 'viewer' | 'guest'
export type Member = Person & { role: Role; teams: string[]; active: string; online?: boolean }
export type Invitation = { email: string; role: Role; expires: string; left: number }
/** tone: a Tailwind gradient (from-… to-…), the team's face. */
export type Team = { name: string; about: string; tone: string; access?: Role }
/** Who holds a role on the organization itself. */
export type OrgHolder = { kind: 'Team' | 'API key'; name: string; what: string; role: Role; tone: string; logo?: string }
/** What each role may call, as operations grouped by kind; who: role initials, e.g. 'EdVi'. */
export type RoleMatrix = { on: string; app: boolean; roles: string[]; kinds: [kind: string, ops: [op: string, who: string][]][] }

/** A share of an app or a team: a person, a team or an API key, with a role. */
export type HolderKind = 'person' | 'team' | 'key'
export type Holder = { kind: HolderKind; name: string; detail: string; role: string; logo?: string }

/** An app on the host. icon: a lucide icon name the component maps; from/to: its tile gradient. */
export type App = { title: string; name: string; icon: string; from: string; to: string; mounted: boolean; rebuild?: boolean; build: string; purpose: string }
export type Build = { hash: string; when: string; by: 'person' | 'builder'; what: string; version: number }
export type StoreApp = { title: string; by: string; icon: string; from: string; to: string; about: string; installs: string }

/** Builder's view of an app: its source, its versions. */
export type Impl = 'generated' | 'SQL function' | 'Go' | 'prompt' | 'connection operation'
export type Group = 'pages' | 'kinds' | 'operations' | 'workflows' | 'access' | 'components' | 'appearance' | 'connections'
export type SourceItem = { id: string; group: Group; label: string; file: string; code: string; impl?: Impl; kind?: string; note?: string }
export type BuilderApp = { name: string; title: string; color: string; version: number | null; ops: string[]; state: 'ok' | 'refused' | 'absent'; why?: string }
export type Field = [name: string, type: string, note?: string]
export type Commit = { who: string; via?: string; msg: string; sha: string; age: string }
export type TermLine = { k: 'cmd' | 'out' | 'ok' | 'dim'; s: string }

/** A refund in the queue. */
export type Risk = 'low' | 'medium' | 'high'
export type Refund = { order: string; customer: string; amount: string; risk: Risk; status: 'requested' | 'approved' | 'declined' }
/** Run 1042 of the refund workflow: its steps, who or what did each, and when. */
export type RunStep = { title: string; wait?: string; at: string; who: string; note: string; face?: boolean }
export type Run = { id: number; started: string; title: string; steps: RunStep[] }

export type Auth = 'oauth' | 'header' | 'none'
export type Connection = { id: string; name: string; sub: string; color: string; fg?: string; url: string; auth: Auth; status: 'connected' | 'not' | 'noauth'; ops: number; enabled: number; apps: string[]; mine: boolean; views: string[] }
export type RegistryEntry = { name: string; color: string; fg?: string; cat: string; sub: string; auth: Auth }
export type Hint = 'read' | 'write' | 'destructive'
export type ConnOp = { name: string; hint: Hint; on: boolean; desc: string }

export type Op = { name: string; kind: string; write?: boolean }
export type Assistant = {
  id: string; name: string; tint: string; model: string; instructions: string; ops: string[]
  shares: { name: string; what: string; role: 'editor' | 'viewer' }[]; chats: number[]; updated: string; by: string
}
export type Chat = { who: string; title: string; when: string; turns: number; cost: number; status: string }
export type Turn = { from: string; text: string }
/** The tray's chats; who: an assistant id. */
export type TrayChat = { id: 'setup' | 'acme' | 'globex' | 'digest'; title: string; who: string; when: string; group: 'Today' | 'Yesterday'; ask?: string; reply?: string }
export type BuildStep = { icon: string; title: string; file: string; detail: string; ms: number }
export type ToolCall = { icon: 'read' | 'run' | 'think'; label: string; chip: string; detailMono: boolean; detail: { text: string; tone?: 'add' }[] }
export type ModelCall = { n: number; tokens: string; cost: number }

/** The devices capability: a Raspberry Pi fleet across sites, a staged rollout, one returns desk's peripherals
 * by role and what each sends on, a dock's relay, and a question asked of the fleet in SQL over its twins. */
export type Presence = 'online' | 'offline'
export type Device = { name: string; site: string; group: string; model: string; presence: Presence; temp: number; uptime: string; release?: string; seen?: string }
/** role: the capability the app binds (printer.escpos, nfc.reader…); node: what the device grants it. */
export type Peripheral = { role: string; label: string; model: string; node: string }
/** A peripheral's event, as it reaches a workflow; role names the peripheral that sent it. */
export type DeviceEvent = { role: string; title: string; detail: string; to: string }
export type DevicesData = {
  sites: { name: string; devices: number; online: number; groups: string[] }[]
  fleet: Device[]
  rollout: { release: string; from: string; group: string; size: number; devices: string[]; stages: [label: string, devices: number][]; gate: string }
  desk: { name: string; site: string; address: string; outputs: [key: string, panel: string, showing: string][]; peripherals: Peripheral[]; events: DeviceEvent[]; slip: [string, string][]; weight: string; badge: string; order: string }
  relay: { device: string; site: string; line: string; label: string }
  ask: { question: string; sql: string; columns: string[]; rows: string[][]; answer: string }
}

/** The organization's own app and the assistant's task on it, as the tray, its live card and the landing name them. */
export type Own = {
  app: string; icon: string; color: string // icon: a lucide icon name the host maps; color: its tile's
  desk?: [name: string, icon: string][] // the organization's other five apps, as its desktop lists them; else the film's
  card: { count: number; label: string } // the live card's number and what it counts
  approval: { op: string; value: string; pill: string; done: [before: string, id: string, after: string] }
  ops: string[] // what the approval chat's assistant calls
  role: string // the approver's role on the app
}
/** The team inside a team, on Organization's Teams. */
export type Nested = { parent: string; team: string; about: string; members: string[]; tone: string; holds: string }

export type DataSet = {
  org: Org
  people: Record<Part, Person>
  /** customers[0] is the one refund run 1042 is for. */
  customers: { name: string; slug: string }[]

  organization: { members: Member[]; invitations: Invitation[]; teams: Team[]; newTeam: Team; holders: OrgHolder[]; roles: Record<Role, string>; matrices: RoleMatrix[]; nested: Nested }
  own: Own
  applications: { apps: App[]; builds: Build[]; otherBuilds: Omit<Build, 'hash'>[]; shares: Holder[]; teamMembers: Holder[]; store: StoreApp[]; guests: number }
  share: { roles: Record<string, string>; member: string; candidates: Holder[] }
  builder: {
    apps: BuilderApp[]; items: SourceItem[]; files: string[]; fga: string; kindFields: Record<string, Field[]>
    pageReason: string; writes: [status: 'A' | 'M', file: string, delta: string][]; suggestions: string[]
  }
  checkout: { files: string[]; stamped: string[]; sources: Record<string, string>; commits: Commit[]; lastTouch: Record<string, [msg: string, age: string]>; branches: string[]; terminal: TermLine[]; langs: [lang: string, pct: number][]; topics: string[] }
  refunds: Refund[]
  run: Run
  issues: [title: string, events: string, at: string][]
  connections: { list: Connection[]; registry: RegistryEntry[]; stripeOps: ConnOp[]; otherOps: Record<string, ConnOp[]>; bindings: Record<string, { alias: string; ops: string[] }>; viewRows: [id: string, name: string, amount: string, status: string][] }
  assistants: { list: Assistant[]; apps: { app: string; ops: Op[] }[]; models: string[]; chats: Chat[]; transcript: Turn[] }
  tray: { chats: TrayChat[]; setupAsk: string; setupSteps: BuildStep[]; setupPlan: { primary: string; secondary: string }[]; acmeAsk: string; acmeReply: string; acmeTools: ToolCall[]; acmeArgs: [string, string][]; calls: Record<'setup' | 'acme', ModelCall[]>; suggestions: string[] }
  /** The organization's own apps' data. */
  apps: AppsData
  mcp: { ask: string; args: string; title: string; facts: [string, string][]; reply: string; change: string }
  devices: DevicesData
}

/** Social (beat "Social"): one inbox across the channels, the week's posts, Studio. */
export type Channel = 'Facebook' | 'Instagram' | 'LinkedIn' | 'Google' | 'Messenger'
/** Meridian's photos, drawn: what Library holds and Studio builds from. */
export type Photo = 'parcel' | 'depot' | 'van' | 'desk' | 'shelves' | 'crew'
export type InboxItem = {
  id: string; channel: Channel; who: string; kind: 'Review' | 'Comment' | 'Message'; stars?: number
  tone: 'urgent' | 'question' | 'praise'; text: string; draft: string; why: string
  state: 'held' | 'auto' | 'draft'; ago: string
}
export type CalPost = { day: number; time: string; channels: Channel[]; title: string; photo: Photo; paused?: string }
export type Concept = { title: string; angle: string; grounded: string; photo: Photo }
export type SocialData = {
  inbox: InboxItem[]; held: string; auto: string
  /** What the platform knows about the held review's author, beside it. */
  context: [label: string, value: string][]
  rules: string[]; week: string; days: string[]; posts: CalPost[]
  brief: string; concepts: Concept[]
  linkedin: { headline: string; body: string; cta: string }; instagram: { overlay: string; caption: string; tags: string }
}

/** Combine anything (beat "Combine anything"): Review Recovery, built from three apps through bindings. */
export type RecoveryPart = { app: string; title: string; does: string; ops: string[]; alias: string }
export type RecoveryData = {
  ask: string; title: string; parts: RecoveryPart[]
  kinds: [name: string, fields: string][]; operations: string[]; workflow: [state: string, op: string][]
  review: { who: string; channel: Channel; stars: number; text: string; ago: string }
  refund: { id: string; customer: string; order: string; amount: string; reason: string; risk: string }
  screen: { place: string; desk: string; line: string }
  reply: string
  /** The run's log: time, the operation called, what it did. */
  log: [at: string, op: string, what: string][]
}

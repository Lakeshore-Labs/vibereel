// The library beats' data (script.md "Library"): the anatomy of Refunds in Builder, the record of chats and
// runs, precise access, sign-in and keys, workspaces, and the checkout a developer clones and builds.
import { meridian } from './meridian'

const { me, approver: dana, analyst: grace, agent: sam, guest: leo, engineer: priya } = meridian.people
const [acme, globex, initech] = meridian.customers
const domain = meridian.org.domain

// ---------- Under the hood: Refunds' access rules, as Builder's explorer shows them ----------
/** [on kind, relation, who may hold it, operations it reaches] */
export type AccessRule = [kind: string, relation: string, holders: string, ops: string[]]
export const anatomy = {
  access: [
    ['app', 'approver', 'a member or a team', ['approveRefund', 'declineRefund', 'getRisk']],
    ['app', 'requester', 'a member, a team, or any approver', ['listRefunds', 'requestRefund', 'getCustomer']],
    ['refund', 'can_list', 'requester, from its app', ['listRefunds']],
    ['refund', 'can_request', 'requester, from its app', ['requestRefund']],
    ['refund', 'can_approve', 'approver, from its app', ['approveRefund', 'issueRefund']],
    ['refund', 'can_decline', 'approver, from its app', ['declineRefund']],
  ] as AccessRule[],
}

// ---------- On the record ----------
export type RecordRow = {
  id: string; kind: 'turn' | 'run'; title: string; assistant?: string; actor: string; app: string[]
  day: 'Today' | 'Yesterday'; at: string; steps: number; ops: number; models: number; tokens: number; cost: number; ms: number
  status: 'waiting' | 'done' | 'failed'; touched: string[]
}
/** A step of a turn: what it did, timed; a call's arguments and result; the instances it touched; a model call's route, tokens and cost. */
export type RecordStep =
  | { t: 'said'; who: string; text: string; at: string }
  | { t: 'model'; n: number; route: string; tokensIn: number; tokensOut: number; ms: number; cost: number }
  | { t: 'call'; app: string; op: string; impl: string; args: string; result: string; ms: number; touched: [kind: string, id: string, how: 'read' | 'created' | 'changed'][]; inner?: { route: string; tokensIn: number; tokensOut: number; cost: number } }
  | { t: 'ask'; text: string }

export const record = {
  members: [dana.name, sam.name, grace.name, leo.name, me.name, priya.name],
  assistants: ['Refunds Desk', 'Ops Copilot', 'Finance Digest', 'Builder'],
  apps: ['Refunds', 'Stripe', 'Linear', 'Sentry', 'Dunning'],
  ranges: ['Today', 'Last 7 days', 'Last 30 days'],
  rows: [
    { id: 'acme', kind: 'turn', title: `Refund ${acme.name}'s duplicate $480 charge`, assistant: 'Refunds Desk', actor: dana.name, app: ['Refunds', 'Stripe'], day: 'Today', at: '10:42', steps: 7, ops: 4, models: 4, tokens: 14.5, cost: 0.042, ms: 5840, status: 'waiting', touched: ['Refund RF-1042', `Customer ${acme.slug}`, 'Charge ch_3Pq1Ln'] },
    { id: 'run1042', kind: 'run', title: 'refund workflow · run 1042', actor: dana.name, app: ['Refunds'], day: 'Today', at: '10:42', steps: 3, ops: 2, models: 1, tokens: 0.9, cost: 0.001, ms: 2310, status: 'waiting', touched: ['Refund RF-1042'] },
    { id: 'linear', kind: 'turn', title: 'Link the checkout errors to Linear', assistant: 'Ops Copilot', actor: sam.name, app: ['Sentry', 'Linear'], day: 'Today', at: '10:18', steps: 6, ops: 3, models: 3, tokens: 21.8, cost: 0.061, ms: 7420, status: 'done', touched: ['Issue LIN-482', 'Issue SEN-2291'] },
    { id: 'globex', kind: 'turn', title: `Why was ${globex.name} refunded twice?`, assistant: 'Refunds Desk', actor: sam.name, app: ['Refunds', 'Stripe'], day: 'Today', at: '10:04', steps: 5, ops: 3, models: 3, tokens: 12.9, cost: 0.038, ms: 4980, status: 'done', touched: ['Refund RF-0998', 'Charge ch_3Pn2Xe'] },
    { id: 'over1k', kind: 'turn', title: 'Refunds over $1k this week', assistant: 'Finance Digest', actor: grace.name, app: ['Refunds'], day: 'Today', at: '09:31', steps: 3, ops: 1, models: 2, tokens: 6.1, cost: 0.018, ms: 2240, status: 'done', touched: ['Refund RF-1031', 'Refund RF-1036'] },
    { id: 'run1041', kind: 'run', title: 'refund workflow · run 1041', actor: leo.name, app: ['Refunds'], day: 'Today', at: '09:12', steps: 3, ops: 2, models: 1, tokens: 0.8, cost: 0.001, ms: 1630, status: 'done', touched: ['Refund RF-1041'] },
    { id: 'ord77', kind: 'turn', title: 'Customer asks about order ord_77F1', assistant: 'Refunds Desk', actor: leo.name, app: ['Refunds'], day: 'Yesterday', at: '16:47', steps: 4, ops: 2, models: 2, tokens: 10.4, cost: 0.033, ms: 3910, status: 'done', touched: ['Refund RF-1038'] },
    { id: 'initech', kind: 'turn', title: `Decline the ${initech.name} request`, assistant: 'Refunds Desk', actor: dana.name, app: ['Refunds'], day: 'Yesterday', at: '15:02', steps: 3, ops: 2, models: 2, tokens: 6.8, cost: 0.021, ms: 2770, status: 'done', touched: ['Refund RF-1036'] },
    { id: 'reason', kind: 'turn', title: 'Add a reason field to Refund', assistant: 'Builder', actor: me.name, app: ['Refunds'], day: 'Yesterday', at: '11:26', steps: 9, ops: 5, models: 5, tokens: 48.2, cost: 0.212, ms: 18400, status: 'done', touched: ['App refunds', 'Version 14'] },
    { id: 'sentry', kind: 'turn', title: 'Which errors are new since v14?', assistant: 'Ops Copilot', actor: priya.name, app: ['Sentry'], day: 'Yesterday', at: '09:55', steps: 3, ops: 1, models: 2, tokens: 9.7, cost: 0.027, ms: 3300, status: 'failed', touched: [] },
    { id: 'dunning', kind: 'run', title: 'dunning reminder · run 318', actor: 'Nightly export (API key)', app: ['Dunning', 'Stripe'], day: 'Yesterday', at: '02:00', steps: 4, ops: 4, models: 0, tokens: 0, cost: 0, ms: 3120, status: 'done', touched: ['Invoice INV-7731'] },
  ] as RecordRow[],
  /** The Acme turn, step by step: three rounds, a model call each, and a prompt operation's own call. */
  acme: {
    chat: `Refund for ${acme.name}, $480`, turn: 3, model: 'claude-sonnet-5.5',
    steps: [
      { t: 'said', who: dana.name, text: `${acme.name} says they were charged twice for order ord_8KQ2. Refund the duplicate.`, at: '10:42:07' },
      { t: 'model', n: 1, route: 'anthropic / claude-sonnet-5.5', tokensIn: 3100, tokensOut: 200, ms: 910, cost: 0.011 },
      { t: 'call', app: 'Refunds', op: 'listRefunds', impl: 'generated', args: `{ customer: "${acme.slug}" }`, result: '0 open refunds', ms: 180, touched: [['Customer', acme.slug, 'read']] },
      { t: 'call', app: 'Stripe', op: 'list_charges', impl: 'connection operation', args: '{ order: "ord_8KQ2" }', result: '2 charges of $480.00', ms: 412, touched: [['Charge', 'ch_3Pq1Lm', 'read'], ['Charge', 'ch_3Pq1Ln', 'read']] },
      { t: 'model', n: 2, route: 'anthropic / claude-sonnet-5.5', tokensIn: 4600, tokensOut: 300, ms: 1180, cost: 0.016 },
      { t: 'call', app: 'Refunds', op: 'getRisk', impl: 'prompt', args: `{ customer: "${acme.slug}" }`, result: 'low · 12 / 100', ms: 840, touched: [['Customer', acme.slug, 'read']], inner: { route: 'anthropic / claude-haiku-5.5', tokensIn: 800, tokensOut: 100, cost: 0.001 } },
      { t: 'call', app: 'Refunds', op: 'requestRefund', impl: 'generated', args: '{ order: "ord_8KQ2", amount: 480.00, reason: "duplicate_charge" }', result: 'RF-1042 · requested', ms: 96, touched: [['Refund', 'RF-1042', 'created']] },
      { t: 'model', n: 3, route: 'anthropic / claude-sonnet-5.5', tokensIn: 5000, tokensOut: 400, ms: 1390, cost: 0.014 },
      { t: 'said', who: 'Refunds Desk', text: `${acme.name} is low risk, but $480 is over the $250 limit. I requested the refund; it waits for your approval.`, at: '10:42:13' },
      { t: 'ask', text: `Approve $480.00 to ${acme.name}?` },
    ] as RecordStep[],
  },
}

// ---------- Access ----------
export const access = {
  /** Roles of each kind, and the operations each reaches. */
  kinds: [
    { kind: 'Refund', app: 'Refunds', roles: [
      ['viewer', ['listRefunds']],
      ['requester', ['listRefunds', 'requestRefund']],
      ['approver', ['listRefunds', 'approveRefund', 'declineRefund']],
    ] },
    { kind: 'Customer', app: 'Refunds', roles: [
      ['requester', ['getCustomer']],
      ['approver', ['getRisk']],
    ] },
    { kind: 'Team', app: meridian.org.name, roles: [
      ['member only', ['getTeam']],
      ['viewer', ['listTeams', 'getTeam']],
      ['editor', ['createTeam', 'updateTeam', 'deleteTeam', 'shareTeam']],
    ] },
    { kind: 'Organization', app: meridian.org.name, roles: [
      ['viewer', ['listMembers', 'listOrganizationShares']],
      ['editor', ['invite', 'setMemberRole', 'removeMember', 'shareOrganization', 'unshareOrganization']],
    ] },
  ] as { kind: string; app: string; roles: [string, string[]][] }[],
  /** One refund, shared on its own. */
  instance: { id: 'RF-1042', kind: 'Refund', title: `${acme.name} · $480.00 · duplicate charge`, app: 'Refunds' },
  instanceRoles: {
    viewer: 'Can see this refund and its history, and change nothing.',
    editor: 'Can change this refund\'s details.',
    approver: 'Can approve or decline this refund.',
  } as Record<string, string>,
  instanceHolders: [
    { kind: 'team', name: 'Approvers', detail: 'Team in Finance · through Refunds', role: 'approver' },
    { kind: 'person', name: dana.name, detail: dana.email, role: 'editor' },
    { kind: 'person', name: leo.name, detail: `${leo.email} · guest`, role: 'viewer' },
  ],
  instanceCandidates: [
    { kind: 'person', name: grace.name, detail: grace.email, role: '' },
    { kind: 'person', name: sam.name, detail: sam.email, role: '' },
    { kind: 'person', name: priya.name, detail: priya.email, role: '' },
    { kind: 'team', name: 'Support', detail: 'Team · 2 members', role: '' },
    { kind: 'key', name: 'Zendesk bridge', detail: 'Your API key · ab_live_…9f2c', role: '' },
  ],
  /** A team inside a team: Approvers sits in Finance, so a share with Finance reaches its members too. */
  /** What the guest reaches: only what was shared with them, and what that reaches. */
  guest: {
    who: leo, from: 'Support contractor',
    shared: [
      { what: 'Refund RF-1042', detail: `${acme.name} · $480.00 · requested`, role: 'viewer', app: 'Refunds' },
      { what: 'Support', detail: 'Team · member', role: 'member', app: meridian.org.name },
    ],
    hidden: ['Members', 'Teams', 'Other refunds', 'Incidents', 'Hiring', 'Expenses', 'Dunning'],
  },
}

// ---------- Sign-in and keys ----------
export const signin = {
  sso: { name: `${meridian.org.name} SSO`, provider: 'Okta', protocol: 'OIDC', issuer: `https://${meridian.org.slug}.okta.com/oauth2/default`, client: '0oa9x7meridian2k', domains: [domain], since: 'Sep 2, 2026', members: 46 },
  providers: ['Okta', 'Google', 'Microsoft'],
  user: dana,
  keys: [
    { name: 'Stripe sync', prefix: 'ab_live_…3a8e', created: 'Aug 14', used: '4m ago', role: 'requester on Refunds' },
    { name: 'Nightly export', prefix: 'ab_live_…41d7', created: 'Jul 30', used: '8h ago', role: 'viewer on Meridian' },
    { name: 'Old CI token', prefix: 'ab_live_…c0f1', created: 'Mar 3', used: '94 days ago', role: 'editor on Refunds' },
  ],
  // A made-up key for the mock-up, built from pieces so no key-shaped literal sits in the source.
  newKey: { name: 'Warehouse scanners', secret: ['ab_live_7Hq2vNx9', 'KpR4mT8wLs3Z', 'bY6cJf1dQe5a'].join(''), prefix: 'ab_live_…5a' },
  clients: [
    { name: 'Claude', logo: 'Claude', audience: `mcp.${domain}`, since: 'Sep 18', used: '2m ago', scopes: ['Refunds: read', 'Refunds: request and approve', 'Incidents: read'] },
    { name: 'ChatGPT', logo: 'OpenAI', audience: `mcp.${domain}`, since: 'Oct 2', used: '1h ago', scopes: ['Refunds: read', 'Dunning: read', 'Hiring: read'] },
    { name: 'Claude Code', logo: 'Claude Code', audience: `refunds.${domain}`, since: 'Oct 11', used: 'yesterday', scopes: ['Refunds: build', 'Refunds: read files', 'Refunds: write files'] },
  ],
}

// ---------- For developers: the checkout, cloned, built, run, and changed over MCP ----------
export type DevLine = { at: number; pane: 'shell' | 'claude'; k: 'cmd' | 'out' | 'dim' | 'ok' | 'you' | 'tool' | 'say'; s: string; d?: string }
const repo = `git.${domain}/${meridian.org.slug}/refunds`
export const devterm = {
  repo,
  /** Seconds from the start; the shell, then Claude Code connected to the running app over MCP. */
  lines: [
    { at: 0.3, pane: 'shell', k: 'cmd', s: `git clone ${repo}` },
    { at: 1.2, pane: 'shell', k: 'out', s: "Cloning into 'refunds'..." },
    { at: 1.4, pane: 'shell', k: 'dim', s: 'remote: Enumerating objects: 412, done.' },
    { at: 1.7, pane: 'shell', k: 'out', s: 'Receiving objects: 100% (412/412), 186.40 KiB | 4.12 MiB/s, done.' },
    { at: 2.0, pane: 'shell', k: 'cmd', s: 'cd refunds && go build ./...' },
    { at: 2.7, pane: 'shell', k: 'dim', s: `go: downloading git.${domain}/platform/sdk v1.8.0` },
    { at: 3.0, pane: 'shell', k: 'dim', s: 'go: downloading github.com/jackc/pgx/v5 v5.7.2' },
    { at: 3.5, pane: 'shell', k: 'ok', s: '✓ built ./cmd/refunds in 2.8s' },
    { at: 3.9, pane: 'shell', k: 'cmd', s: './refunds' },
    { at: 4.5, pane: 'shell', k: 'out', s: 'refunds v14 · 2 kinds · 14 operations · 3 pages' },
    { at: 4.7, pane: 'shell', k: 'ok', s: '→ serving http://localhost:8080' },
    { at: 4.9, pane: 'shell', k: 'out', s: '→ MCP at http://localhost:8080/mcp' },
    { at: 6.0, pane: 'claude', k: 'cmd', s: 'claude' },
    { at: 6.5, pane: 'claude', k: 'dim', s: 'connected · refunds (MCP, localhost:8080/mcp) · 14 tools' },
    { at: 6.9, pane: 'claude', k: 'you', s: 'Add an operation refundReason that says why a refund was requested.' },
    { at: 8.7, pane: 'claude', k: 'tool', s: 'refunds · listOperations', d: '14 operations' },
    { at: 9.3, pane: 'claude', k: 'tool', s: 'edit api/openapi.yaml', d: '+16' },
    { at: 9.9, pane: 'claude', k: 'tool', s: 'write operations/refund_reason.go', d: '+22' },
    { at: 11.0, pane: 'claude', k: 'tool', s: 'go build ./...', d: '✓ 1.9s' },
    { at: 11.2, pane: 'shell', k: 'ok', s: '↻ rebuilt · 15 operations · refundReason' },
    { at: 11.8, pane: 'claude', k: 'tool', s: 'refunds · refundReason { id: "RF-1042" }', d: '"Duplicate charge"' },
    { at: 12.6, pane: 'claude', k: 'say', s: 'Added refundReason. The build passes and the Refunds page shows each reason.' },
  ] as DevLine[],
  /** The file Claude Code writes, as the editor shows it. */
  file: 'operations/refund_reason.go',
  code: `package operations

import (
	"context"

	"${repo}/api"
)

// RefundReason says why a refund was requested,
// from its reason, in words a person reads.
func (s *Server) RefundReason(ctx context.Context, req api.RefundReasonRequest) (*api.Reason, error) {
	r, err := s.db.GetRefund(ctx, req.ID)
	if err != nil {
		return nil, err
	}
	return &api.Reason{
		Refund: r.ID,
		Code:   r.Reason,
		Text:   reasons[r.Reason],
	}, nil
}`,
  rows: [
    ['RF-1042', acme.name, '$480.00', 'Duplicate charge', 'requested'],
    ['RF-1041', initech.name, '$95.00', 'Damaged on arrival', 'approved'],
    ['RF-1038', globex.name, '$1,240.00', 'Never arrived', 'requested'],
    ['RF-1036', 'Umbrella', '$310.00', 'Wrong item', 'declined'],
    ['RF-1031', 'Northwind', '$62.50', 'Late delivery', 'approved'],
  ],
}

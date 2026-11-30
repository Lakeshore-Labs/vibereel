// Meridian's data set: the default organization's people, apps, runs, connections and assistants.
// make() builds a set for any brand kit, cast and customers; northwind.ts reuses it.
import kit from '../brand.json'
import { appsData } from './apps'
import { source } from './source'
import type { DataSet, DevicesData, Part, Person, RecoveryData, SocialData } from './types'

export type Kit = { name: string; domain: string; tagline: string; font: string; palette: { primary: string; accent: string } }
export type Customer = DataSet['customers'][number]

const person = (name: string, domain: string, local = name.toLowerCase().replace(' ', '.')): Person => ({ name, email: `${local}@${domain}` })
/** The cast, by part, from first-and-last names; me signs in with a first name only. */
export function cast(domain: string, names: Record<Part, string>): Record<Part, Person> {
  const p = Object.fromEntries(Object.entries(names).map(([k, n]) => [k, person(n, domain)])) as Record<Part, Person>
  p.me = person(names.me, domain, names.me.split(' ')[0].toLowerCase())
  return p
}

const conn = (read: string[], write: string[], destructive: string[], [r, w]: [number, number]) => [
  ...read.map((name, i) => ({ name, hint: 'read' as const, on: i < r, desc: 'Reads ' + name.split('_').slice(1).join(' ') })),
  ...write.map((name, i) => ({ name, hint: 'write' as const, on: i < w, desc: name.split('_')[0][0].toUpperCase() + name.split('_')[0].slice(1) + 's ' + name.split('_').slice(1).join(' ') })),
  ...destructive.map((name) => ({ name, hint: 'destructive' as const, on: false, desc: 'Cannot be undone' })),
]

export function make(k: Kit, people: Record<Part, Person>, customers: Customer[], invited: [string, string]): Omit<DataSet, 'devices'> {
  const org = { name: k.name, domain: k.domain, slug: k.domain.split('.')[0], tagline: k.tagline }
  const src = source(org, { primary: k.palette.primary, accent: k.palette.accent, font: k.font })
  const { me, approver: dana, analyst: grace, agent: sam, guest: leo, engineer: priya } = people
  const [acme, globex, initech, umbrella, other] = customers
  const first = (p: Person) => p.name.split(' ')[0]

  return {
    org, people, customers,

    organization: {
      members: [
        { ...me, role: 'editor', teams: [], active: 'Active now', online: true },
        { ...dana, role: 'editor', teams: ['Finance'], active: '2m ago', online: true },
        { ...grace, role: 'viewer', teams: ['Finance'], active: '1h ago' },
        { ...sam, role: 'editor', teams: ['Support', 'Engineering'], active: '12m ago', online: true },
        { ...leo, role: 'guest', teams: ['Support'], active: 'Yesterday' },
        { ...priya, role: 'viewer', teams: ['Engineering'], active: '3h ago' },
      ],
      invitations: [
        { email: `${invited[0]}@${k.domain}`, role: 'viewer', expires: 'in 6 days', left: 0.85 },
        { email: `${invited[1]}@${k.domain}`, role: 'editor', expires: 'in 2 days', left: 0.28 },
      ],
      teams: [
        { name: 'Finance', about: 'Approves refunds and payouts', tone: 'from-emerald-400 to-teal-500', access: 'editor' },
        { name: 'Support', about: 'Answers customers, files refunds', tone: 'from-violet-400 to-fuchsia-500' },
        { name: 'Engineering', about: 'Builds and runs the apps', tone: 'from-sky-400 to-indigo-500', access: 'viewer' },
      ],
      newTeam: { name: 'Operations', about: 'New team', tone: 'from-amber-400 to-orange-500' },
      holders: [
        { kind: 'Team', name: 'Finance', what: `2 members · ${dana.name}, ${grace.name}`, role: 'editor', tone: 'from-emerald-400 to-teal-500' },
        { kind: 'Team', name: 'Engineering', what: `2 members · ${sam.name}, ${priya.name}`, role: 'viewer', tone: 'from-sky-400 to-indigo-500' },
        { kind: 'API key', name: 'Stripe sync', what: `Created by ${dana.name} · used 4m ago`, role: 'viewer', tone: 'from-zinc-500 to-zinc-700', logo: 'Stripe' },
      ],
      roles: {
        editor: 'Can change everything in the organization, and decide who has access to it.',
        viewer: 'Can see everything in the organization, and change nothing.',
        guest: 'Sees only what is shared with them.',
      },
      nested: { parent: 'Finance', team: 'Approvers', about: 'Approve refunds over $250', members: [dana.name], tone: 'from-orange-400 to-rose-500', holds: 'approver on Refunds' },
      matrices: [
        { on: k.name, app: false, roles: ['Editor', 'Viewer', 'Member only'], kinds: [
          ['Member', [['listMembers', 'EdVi'], ['invite', 'Ed'], ['setMemberRole', 'Ed'], ['removeMember', 'Ed']]],
          ['Team', [['listTeams', 'EdVi'], ['getTeam', 'EdViMe'], ['createTeam', 'Ed'], ['updateTeam', 'Ed'], ['deleteTeam', 'Ed'], ['shareTeam', 'Ed']]],
          ['Share', [['listOrganizationShares', 'EdVi'], ['shareOrganization', 'Ed'], ['unshareOrganization', 'Ed']]],
        ] },
        { on: 'Refunds', app: true, roles: ['Approver', 'Requester', 'Viewer'], kinds: [
          ['Refund', [['approveRefund', 'Ap'], ['declineRefund', 'Ap'], ['requestRefund', 'Re'], ['listRefunds', 'ApReVi']]],
          ['Customer', [['getRisk', 'Ap'], ['getCustomer', 'Re']]],
        ] },
      ],
    },

    own: {
      app: 'Refunds', icon: 'Undo2', color: '#5B5BD6', card: { count: problem.count, label: 'waiting for Finance' },
      approval: { op: 'Refunds · requestRefund', value: '$480.00', pill: 'low risk', done: ['Approved by you. requestRefund → ', 'rf_2291', ', Stripe refund pending settlement.'] },
      ops: ['listRefunds', 'list_charges', 'getRisk', 'requestRefund'],
      role: 'Approver on Refunds',
    },

    applications: {
      apps: [
        { title: 'Refunds', name: 'refunds', icon: 'ReceiptText', from: '#5B8CFF', to: '#36D6B5', mounted: true, build: '7f3c2a1', purpose: 'Customers request refunds; Finance approves them.' },
        { title: 'Incidents', name: 'incidents', icon: 'Siren', from: '#FF6B6B', to: '#F2994A', mounted: true, build: 'a91f02c', purpose: 'Page on-call, track an outage to its postmortem.' },
        { title: 'Dunning', name: 'dunning', icon: 'Mail', from: '#7C5CFF', to: '#C084FC', mounted: true, build: '5d22e80', purpose: 'Chase failed payments with a polite cadence.' },
        { title: 'Hiring', name: 'hiring', icon: 'Briefcase', from: '#10B981', to: '#84CC16', mounted: false, build: '0c3b7a4', purpose: 'Candidates, interviews and offers in one pipeline.' },
        { title: 'Book Catalog', name: 'book-catalog', icon: 'BookOpen', from: '#F59E0B', to: '#F97316', mounted: true, rebuild: true, build: '2e8d1f9', purpose: 'Every title the company owns, and who has it.' },
        { title: 'Reading list', name: 'reading-list', icon: 'Bookmark', from: '#EC4899', to: '#F472B6', mounted: true, build: '8a4c6d0', purpose: 'What the team is reading next.' },
      ],
      builds: [
        { hash: '7f3c2a1', when: 'Today, 10:42', by: 'builder', what: 'Approvals over $500 check the customer’s risk', version: 14 },
        { hash: '4b91e0d', when: 'Yesterday, 16:20', by: 'person', what: 'Refund reasons are a list', version: 13 },
        { hash: 'c0a77f3', when: 'Oct 9, 11:05', by: 'builder', what: 'A second approver over $2,000', version: 11 },
        { hash: '91de4b2', when: 'Oct 7, 09:30', by: 'person', what: 'First build', version: 8 },
      ],
      otherBuilds: [
        { when: 'Oct 11, 14:18', by: 'builder', what: 'Pages follow the desktop’s skin', version: 6 },
        { when: 'Oct 4, 10:02', by: 'person', what: 'First build', version: 3 },
      ],
      shares: [
        { kind: 'team', name: 'Finance', detail: 'Team · 2 members', role: 'editor' },
        { kind: 'person', name: dana.name, detail: dana.email, role: 'editor' },
        { kind: 'person', name: grace.name, detail: grace.email, role: 'approver' },
        { kind: 'key', name: 'Stripe sync', detail: 'API key · ab_live_…3a8e', role: 'requester', logo: 'Stripe' },
      ],
      teamMembers: [
        { kind: 'person', name: dana.name, detail: dana.email, role: 'member' },
        { kind: 'person', name: grace.name, detail: grace.email, role: 'member' },
      ],
      store: [
        { title: 'Inventory', by: 'Stockwise', icon: 'Package', from: '#0EA5E9', to: '#6366F1', about: 'Stock levels, reorder points and suppliers, with a low-stock alert workflow.', installs: '2.4k' },
        { title: 'Field Service', by: 'Fieldkit', icon: 'Wrench', from: '#14B8A6', to: '#22C55E', about: 'Schedule technicians, track jobs on site, collect a signature at the end.', installs: '1.1k' },
        { title: 'Expense Reports', by: 'Harbor & Co', icon: 'ReceiptText', from: '#F43F5E', to: '#FB923C', about: 'Snap a receipt, submit it, and route it to the right approver.', installs: '3.8k' },
        { title: 'Onboarding', by: 'Peoplework', icon: 'Rocket', from: '#8B5CF6', to: '#EC4899', about: 'A checklist per new hire: accounts, laptop, first-week meetings.', installs: '960' },
        { title: 'Knowledge Base', by: 'Acme Tools', icon: 'BookOpen', from: '#F59E0B', to: '#EAB308', about: 'Articles your team and your assistants answer from.', installs: '5.2k' },
        { title: 'Status Page', by: 'Beacon', icon: 'Globe', from: '#64748B', to: '#0EA5E9', about: 'Tell customers what’s up, fed straight from Incidents.', installs: '780' },
      ],
      guests: 128,
    },

    share: {
      roles: {
        editor: 'Can change the app, publish its builds and decide who has access.',
        viewer: 'Can open the app and see everything in it, and change nothing.',
        approver: 'Can approve and decline refunds, and see each customer’s risk.',
        requester: 'Can request refunds for customers and see their history.',
      },
      member: 'Becomes a member of the team, with everything shared with it.',
      candidates: [
        { kind: 'person', name: sam.name, detail: sam.email, role: '' },
        { kind: 'person', name: priya.name, detail: priya.email, role: '' },
        { kind: 'person', name: leo.name, detail: leo.email, role: '' },
        { kind: 'person', name: me.name, detail: me.email, role: '' },
        { kind: 'team', name: 'Support', detail: 'Team · 2 members', role: '' },
        { kind: 'team', name: 'Engineering', detail: 'Team · 1 member', role: '' },
        { kind: 'team', name: 'Finance', detail: 'Team · 2 members', role: '' },
        { kind: 'key', name: 'Zendesk bridge', detail: 'Your API key · ab_live_…9f2c', role: '' },
        { kind: 'key', name: 'Nightly export', detail: 'Your API key · ab_live_…41d7', role: '' },
      ],
    },

    builder: {
      apps: [
        { name: 'refunds', title: 'Refunds', color: '#5B8CFF', version: 14, state: 'ok', ops: [] },
        { name: 'incidents', title: 'Incidents', color: '#F0616D', version: 9, state: 'ok', ops: ['listIncidents', 'openIncident', 'resolveIncident', 'pageOnCall'] },
        { name: 'dunning', title: 'Dunning', color: '#F5A524', version: 6, state: 'ok', ops: ['listInvoices', 'sendReminder', 'pauseDunning'] },
        { name: 'books', title: 'Book Catalog', color: '#36D6B5', version: 3, state: 'ok', ops: ['listBooks', 'addBook', 'checkoutBook'] },
        { name: 'payroll', title: 'Payroll', color: '#8B5CF6', version: null, state: 'refused', ops: [], why: 'You need the editor role on Payroll to read its source.' },
        { name: 'expenses', title: 'Expenses', color: '#94A3B8', version: null, state: 'absent', ops: [], why: 'Expenses is published, but not on this host. Install it to build here.' },
      ],
      items: src.items,
      files: ['app.yaml', 'schema.sql', 'openapi.yaml', 'access.fga', 'operations/approve_refund.go', 'operations/get_risk.prompt', 'operations/issue_refund.yaml', 'web/appearance.json', 'web/src/components/amount-cell.tsx', 'web/src/components/refund-status.tsx', 'web/src/pages/refund.tsx', 'web/src/pages/refunds.tsx', 'workflows/refund.yaml'],
      fga: src.fga,
      kindFields: {
        Refund: [['id', 'uuid', 'key'], ['customer', 'Customer', 'ref'], ['order_no', 'text'], ['charge', 'text'], ['amount', 'integer', 'cents'], ['reason', 'text'], ['status', 'requested | approved | declined'], ['decided_by', 'text', 'optional'], ['decided_at', 'timestamptz', 'optional']],
        Customer: [['id', 'uuid', 'key'], ['name', 'text'], ['email', 'text', 'unique'], ['created_at', 'timestamptz']],
      },
      pageReason: 'Damaged on arrival',
      writes: [['M', 'operations/approve_refund.go', '+4 −1'], ['M', 'web/src/pages/refund.tsx', '+12 −3'], ['A', 'web/src/components/risk-card.tsx', '+38']],
      suggestions: ['Add a reason field', 'Notify the customer by email', 'Over $500 needs two approvers'],
    },

    checkout: {
      stamped: ['README.md', 'go.mod', 'go.work', 'Taskfile.yml', '.gitignore', 'cmd/refunds/main.go', 'web/package.json', 'web/vite.config.ts'],
      files: [
        'README.md', 'go.mod', 'go.work', 'Taskfile.yml', '.gitignore', 'access.fga', 'api/openapi.yaml', 'cmd/refunds/main.go',
        'db/schema.sql', 'db/migrations/0001_refunds.sql', 'db/migrations/0002_risk.sql',
        'operations/approve_refund.go', 'operations/decline_refund.go', 'operations/get_risk.go', 'operations/request_refund.go',
        'web/package.json', 'web/vite.config.ts', 'web/src/pages/refunds.tsx', 'web/src/pages/refund.tsx', 'web/src/components/risk-card.tsx',
        'workflows/refund.yaml',
      ],
      sources: src.checkout,
      commits: [
        { who: 'Builder', via: dana.name, msg: 'Publish v14', sha: 'b71d0a3', age: '2 days ago' },
        { who: 'Builder', via: dana.name, msg: 'Add risk card to Refund page', sha: '4e19c02', age: '2 days ago' },
        { who: 'Builder', via: dana.name, msg: 'approveRefund: medium risk needs a note', sha: '9f2c41e', age: '2 days ago' },
        { who: grace.name, msg: 'Finance answers within 2 days, not 3', sha: 'c07a8d5', age: '5 days ago' },
        { who: 'Builder', via: sam.name, msg: 'Add 0002_risk migration', sha: '77ab310', age: '1 week ago' },
        { who: sam.name, msg: 'Notify Linear when a refund is decided', sha: '1d6be93', age: '1 week ago' },
        { who: 'Builder', via: dana.name, msg: 'Publish v13', sha: 'e5520fa', age: '2 weeks ago' },
      ],
      lastTouch: {
        api: ['approveRefund: medium risk needs a note', '2 days ago'], cmd: ['Stamp the checkout for v14', '2 days ago'], db: ['Add 0002_risk migration', '1 week ago'],
        operations: ['approveRefund: medium risk needs a note', '2 days ago'], web: ['Add risk card to Refund page', '2 days ago'], workflows: ['Finance answers within 2 days, not 3', '5 days ago'],
        '.gitignore': ['Stamp the checkout for v14', '2 days ago'], 'README.md': ['Publish v14', '2 days ago'], 'Taskfile.yml': ['Stamp the checkout for v14', '2 days ago'],
        'access.fga': ['Approvers decide, requesters request', '3 weeks ago'], 'go.mod': ['sdk v1.8.0', '2 weeks ago'], 'go.work': ['Stamp the checkout for v14', '2 days ago'],
      },
      branches: ['main', 'risk-card', 'finance-two-days'],
      terminal: [
        { k: 'cmd', s: `git clone git@git.${k.domain}:${org.slug}/refunds.git` },
        { k: 'out', s: "Cloning into 'refunds'..." },
        { k: 'dim', s: 'remote: Enumerating objects: 412, done.' },
        { k: 'out', s: 'Receiving objects: 100% (412/412), 186.40 KiB | 4.12 MiB/s, done.' },
        { k: 'out', s: 'Resolving deltas: 100% (168/168), done.' },
        { k: 'cmd', s: 'cd refunds && go build ./...' },
        { k: 'dim', s: `go: downloading git.${k.domain}/platform/sdk v1.8.0` },
        { k: 'dim', s: 'go: downloading github.com/jackc/pgx/v5 v5.7.2' },
        { k: 'cmd', s: 'pnpm -C web build' },
        { k: 'dim', s: '> refunds-web@14.0.0 build ~/refunds/web' },
        { k: 'dim', s: '> tsc -b && vite build' },
        { k: 'out', s: 'vite v6.3.5 building for production...' },
        { k: 'ok', s: '✓ 1,284 modules transformed.' },
        { k: 'out', s: 'dist/index.html                   0.46 kB │ gzip:  0.30 kB' },
        { k: 'out', s: 'dist/assets/index-Bq7H2c9e.css   18.92 kB │ gzip:  4.61 kB' },
        { k: 'out', s: 'dist/assets/index-D8xk1fQa.js   212.37 kB │ gzip: 68.04 kB' },
        { k: 'ok', s: '✓ built in 2.41s' },
        { k: 'cmd', s: 'git commit -qam "Risk card: show the 90-day count"' },
        { k: 'cmd', s: 'git push origin main' },
        { k: 'dim', s: 'Writing objects: 100% (5/5), 612 bytes | 612.00 KiB/s, done.' },
        { k: 'out', s: `To git.${k.domain}:${org.slug}/refunds.git` },
        { k: 'ok', s: '   b71d0a3..e04c9f2  main -> main' },
      ],
      langs: [['Go', 46.2], ['TypeScript', 31.5], ['SQL', 14.1], ['YAML', 8.2]],
      topics: ['go', 'vite', 'react', 'refunds', 'finance'],
    },

    refunds: [
      { order: '#48213', customer: acme.name, amount: '$480.00', risk: 'medium', status: 'requested' },
      { order: '#48177', customer: globex.name, amount: '$1,240.00', risk: 'high', status: 'requested' },
      { order: '#48102', customer: initech.name, amount: '$95.00', risk: 'low', status: 'declined' },
      { order: '#48066', customer: umbrella.name, amount: '$310.00', risk: 'medium', status: 'requested' },
      { order: '#48190', customer: other.name, amount: '$32.50', risk: 'low', status: 'approved' },
    ],
    run: {
      id: 1042, started: '14:02:11', title: `$480.00 refund · ${acme.name}`,
      steps: [
        { title: 'Refund requested', at: '14:02:11', who: sam.name, note: `Order #48213 · ${acme.name} · $480.00`, face: true },
        { title: 'Risk: medium', at: '14:02:12', who: 'customers.getRisk', note: 'Three refunds in 90 days' },
        { title: 'Fraud score 12', at: '14:02:13', who: 'Stripe Radar', note: 'Low · no signals on card or device' },
        { title: `Approved by ${dana.name}`, wait: `Waiting for ${dana.name}`, at: '14:09:47', who: dana.name, note: '“Long-time customer, approve.”', face: true },
        { title: 'Refund issued', at: '14:09:48', who: 'stripe.refunds.create', note: 're_3PqL8x… · customer notified' },
      ],
    },
    issues: [['TypeError in invoice.tsx', '12 events', 'now'], ['Timeout calling Stripe', '4 events', '3m'], ['Webhook signature failed', '2 events', '18m'], ['Slow query on orders', '9 events', '1h']],

    connections: {
      list: [
        { id: 'stripe', name: 'Stripe', sub: 'Payments, invoices, refunds', color: '#635BFF', url: 'https://mcp.stripe.com', auth: 'oauth', status: 'connected', ops: 34, enabled: 12, apps: ['Refunds', 'Dunning'], mine: true, views: ['Customers', 'Invoices', 'Refunds', 'Balance'] },
        { id: 'linear', name: 'Linear', sub: 'Issues, projects, cycles', color: '#5E6AD2', url: 'https://mcp.linear.app/mcp', auth: 'oauth', status: 'connected', ops: 16, enabled: 8, apps: ['Releases'], mine: true, views: ['Issues', 'Cycles'] },
        { id: 'sentry', name: 'Sentry', sub: 'Errors and performance', color: '#362D59', url: 'https://mcp.sentry.dev/mcp', auth: 'oauth', status: 'connected', ops: 12, enabled: 6, apps: ['Incidents'], mine: false, views: ['Issues', 'Releases'] },
        { id: 'atlassian', name: 'Atlassian', sub: 'Jira and Confluence', color: '#0052CC', url: 'https://mcp.atlassian.com/v1/sse', auth: 'oauth', status: 'connected', ops: 16, enabled: 9, apps: ['Incidents', 'Releases'], mine: true, views: ['Jira issues', 'Confluence pages'] },
        { id: 'notion', name: 'Notion', sub: 'Docs and databases', color: '#111111', url: 'https://mcp.notion.com/mcp', auth: 'oauth', status: 'connected', ops: 8, enabled: 5, apps: ['Onboarding'], mine: false, views: ['Pages'] },
        { id: 'zapier', name: 'Zapier', sub: '9,000+ apps through one connection', color: '#FF4F00', url: 'https://mcp.zapier.com/api/mcp', auth: 'header', status: 'connected', ops: 8, enabled: 7, apps: ['Dunning'], mine: false, views: ['Zaps'] },
        { id: 'grafana', name: 'Grafana', sub: 'Dashboards and alerts', color: '#F46800', url: `https://grafana.${k.domain}/mcp`, auth: 'header', status: 'connected', ops: 8, enabled: 4, apps: ['Incidents'], mine: true, views: ['Alerts'] },
        { id: 'deepwiki', name: 'DeepWiki', sub: 'Docs for any public repo', color: '#0F766E', url: 'https://mcp.deepwiki.com/mcp', auth: 'none', status: 'noauth', ops: 3, enabled: 3, apps: [], mine: false, views: [] },
        { id: 'slack', name: 'Slack', sub: 'Channels and messages', color: '#4A154B', url: 'https://mcp.slack.com/mcp', auth: 'oauth', status: 'not', ops: 0, enabled: 0, apps: ['Incidents'], mine: false, views: [] },
        { id: 'hubspot', name: 'HubSpot', sub: 'CRM contacts and deals', color: '#FF7A59', url: 'https://mcp.hubspot.com', auth: 'header', status: 'not', ops: 0, enabled: 0, apps: [], mine: false, views: [] },
      ],
      registry: [
        { name: 'Stripe', color: '#635BFF', cat: 'Money', sub: 'Payments', auth: 'oauth' },
        { name: 'PayPal', color: '#003087', cat: 'Money', sub: 'Payments and payouts', auth: 'oauth' },
        { name: 'Avalara', color: '#FF6600', cat: 'Money', sub: 'Sales tax', auth: 'header' },
        { name: 'Atlassian', color: '#0052CC', cat: 'Work', sub: 'Jira, Confluence', auth: 'oauth' },
        { name: 'Linear', color: '#5E6AD2', cat: 'Work', sub: 'Issue tracking', auth: 'oauth' },
        { name: 'Notion', color: '#111111', cat: 'Work', sub: 'Docs', auth: 'oauth' },
        { name: 'Monday', color: '#FF3D57', cat: 'Work', sub: 'Work management', auth: 'oauth' },
        { name: 'Airtable', color: '#FCB400', fg: '#1a1a1a', cat: 'Work', sub: 'Bases', auth: 'header' },
        { name: 'Todoist', color: '#E44332', cat: 'Work', sub: 'Tasks', auth: 'oauth' },
        { name: 'Sentry', color: '#362D59', cat: 'Engineering', sub: 'Errors', auth: 'oauth' },
        { name: 'Grafana', color: '#F46800', cat: 'Engineering', sub: 'Observability', auth: 'header' },
        { name: 'GitLab', color: '#FC6D26', cat: 'Engineering', sub: 'Code and CI', auth: 'oauth' },
        { name: 'CircleCI', color: '#343434', cat: 'Engineering', sub: 'Pipelines', auth: 'header' },
        { name: 'Netdata', color: '#00AB44', cat: 'Engineering', sub: 'Monitoring', auth: 'header' },
        { name: 'Figma', color: '#A259FF', cat: 'Design', sub: 'Design files', auth: 'oauth' },
        { name: 'Canva', color: '#00C4CC', cat: 'Design', sub: 'Designs', auth: 'oauth' },
        { name: 'Miro', color: '#FFD02F', fg: '#050038', cat: 'Design', sub: 'Boards', auth: 'oauth' },
        { name: 'Webflow', color: '#4353FF', cat: 'Design', sub: 'Sites and CMS', auth: 'oauth' },
        { name: 'Zapier', color: '#FF4F00', cat: 'Everything', sub: '9,000+ apps', auth: 'header' },
        { name: 'Composio', color: '#1F1F1F', cat: 'Everything', sub: '1,000+ apps', auth: 'header' },
        { name: 'Slack', color: '#4A154B', cat: 'Work', sub: 'Messages', auth: 'oauth' },
        { name: 'HubSpot', color: '#FF7A59', cat: 'Sales', sub: 'CRM', auth: 'header' },
        { name: 'Salesforce', color: '#00A1E0', cat: 'Sales', sub: 'CRM', auth: 'oauth' },
        { name: 'Google Workspace', color: '#4285F4', cat: 'Work', sub: 'Gmail, Drive, Calendar', auth: 'oauth' },
      ],
      // Stripe's 34 operations, 12 enabled (Refunds and Dunning bind from these).
      stripeOps: [
        ...['list_customers', 'retrieve_customer', 'list_invoices', 'retrieve_invoice', 'list_charges', 'list_refunds', 'list_subscriptions', 'retrieve_balance', 'list_payment_intents', 'list_products', 'list_prices', 'list_disputes', 'list_coupons', 'search_documentation']
          .map((name, i) => ({ name, hint: 'read' as const, on: i < 8, desc: 'Reads ' + name.split('_').slice(1).join(' ') })),
        ...['create_refund', 'send_invoice', 'finalize_invoice', 'update_subscription', 'create_customer', 'update_customer', 'create_invoice', 'create_invoice_item', 'pay_invoice', 'create_payment_link', 'create_product', 'create_price', 'create_coupon', 'update_dispute']
          .map((name, i) => ({ name, hint: 'write' as const, on: i < 4, desc: name.split('_')[0][0].toUpperCase() + name.split('_')[0].slice(1) + 's ' + name.split('_').slice(1).join(' ') })),
        ...['cancel_subscription', 'void_invoice', 'delete_customer', 'delete_product', 'delete_coupon', 'close_dispute']
          .map((name) => ({ name, hint: 'destructive' as const, on: false, desc: 'Cannot be undone' })),
      ],
      // Every other connection's own operations: [read, write, destructive], the first `on` enabled.
      otherOps: {
        linear: conn(['list_issues', 'get_issue', 'list_projects', 'list_cycles', 'list_teams', 'search_issues', 'list_comments', 'get_user'], ['create_issue', 'update_issue', 'add_comment', 'create_project', 'assign_issue', 'set_cycle'], ['delete_issue', 'archive_project'], [5, 3]),
        sentry: conn(['list_issues', 'get_issue', 'list_events', 'get_event', 'list_releases', 'list_projects', 'search_errors'], ['update_issue', 'assign_issue', 'create_release', 'add_note'], ['delete_issue'], [5, 1]),
        atlassian: conn(['search_jira', 'get_jira_issue', 'list_projects', 'search_confluence', 'get_page'], ['create_jira_issue', 'transition_issue', 'add_comment', 'create_page', 'update_page'], ['delete_page'], [5, 4]),
        notion: conn(['search', 'get_page', 'query_database', 'list_users'], ['create_page', 'update_page', 'append_blocks'], ['archive_page'], [4, 1]),
        zapier: conn(['list_zaps', 'get_zap', 'list_actions'], ['run_action', 'enable_zap', 'send_email', 'add_row'], ['delete_zap'], [3, 4]),
        grafana: conn(['list_dashboards', 'get_dashboard', 'query_prometheus', 'query_loki', 'list_alerts'], ['create_annotation', 'silence_alert'], ['delete_silence'], [3, 1]),
        slack: conn(['list_channels', 'read_channel', 'search_messages', 'list_users'], ['send_message', 'add_reaction', 'create_channel'], ['delete_message'], [3, 2]),
        hubspot: conn(['list_contacts', 'get_contact', 'list_deals', 'search_companies'], ['create_contact', 'update_deal', 'log_activity'], ['delete_contact'], [3, 2]),
        deepwiki: conn(['read_wiki_structure', 'read_wiki_contents', 'ask_question'], [], [], [3, 0]),
      },
      bindings: {
        Refunds: { alias: 'stripe', ops: ['list_charges', 'retrieve_customer', 'list_refunds', 'create_refund'] },
        Dunning: { alias: 'billing', ops: ['list_invoices', 'send_invoice', 'finalize_invoice', 'update_subscription'] },
      },
      viewRows: [['cus_Q8f2', 'Northwind Traders', '$12,400.00', 'Paid'], ['cus_Q7a9', 'Halcyon Foods', '$3,180.50', 'Open'], ['cus_Q6k1', 'Brightline Co.', '$880.00', 'Past due'], ['cus_Q5z3', 'Atlas Freight', '$21,045.00', 'Paid'], ['cus_Q4m8', 'Juniper Health', '$6,300.00', 'Open']],
    },

    assistants: {
      apps: [
        { app: 'Refunds', ops: [
          { name: 'listRefunds', kind: 'Refund' }, { name: 'requestRefund', kind: 'Refund', write: true },
          { name: 'approveRefund', kind: 'Refund', write: true }, { name: 'declineRefund', kind: 'Refund', write: true },
          { name: 'getRisk', kind: 'Customer' }, { name: 'getCustomer', kind: 'Customer' },
        ] },
        { app: 'Stripe', ops: [{ name: 'list_charges', kind: 'Charge' }, { name: 'create_refund', kind: 'Refund', write: true }] },
        { app: 'Linear', ops: [{ name: 'create_issue', kind: 'Issue', write: true }, { name: 'search_issues', kind: 'Issue' }] },
        { app: 'Sentry', ops: [{ name: 'list_issues', kind: 'Issue' }] },
      ],
      models: ['Claude Sonnet 5.5', 'Claude Opus 5.5', 'Claude Haiku 5', 'GPT-6 mini'],
      list: [
        {
          id: 'refunds-desk', name: 'Refunds Desk', tint: '#5B8CFF', model: 'Claude Sonnet 5.5', updated: '2h ago', by: dana.name,
          instructions: `You handle refund requests for ${k.name} customers.\n\n- Always check the customer's risk with getRisk before anything else.\n- Refund orders under $250 with low risk right away.\n- Anything larger, or medium/high risk: request the refund and wait for an approver.\n- Never promise a refund in writing before it is approved.`,
          ops: ['Refunds/listRefunds', 'Refunds/requestRefund', 'Refunds/approveRefund', 'Refunds/getRisk', 'Refunds/getCustomer', 'Stripe/list_charges'],
          shares: [{ name: 'Finance', what: 'Team · 2 members', role: 'viewer' }, { name: 'Support', what: 'Team · 2 members', role: 'viewer' }, { name: dana.name, what: dana.email, role: 'editor' }],
          chats: [3, 5, 4, 8, 7, 11, 9, 14, 12, 16, 15, 19],
        },
        {
          id: 'ops-copilot', name: 'Ops Copilot', tint: '#36D6B5', model: 'Claude Opus 5.5', updated: 'yesterday', by: sam.name,
          instructions: 'You help the operations team triage incidents. Read Sentry issues, link them to Linear, and summarise what changed. Never close an issue yourself.',
          ops: ['Sentry/list_issues', 'Linear/create_issue', 'Linear/search_issues'],
          shares: [{ name: 'Engineering', what: 'Team · 1 member', role: 'viewer' }, { name: sam.name, what: sam.email, role: 'editor' }],
          chats: [6, 4, 7, 5, 9, 6, 8, 7, 10, 9, 8, 11],
        },
        {
          id: 'builder', name: 'Builder', tint: '#A78BFA', model: 'Claude Opus 5.5', updated: '3d ago', by: me.name,
          instructions: 'You are the in-app coder. Write kinds, operations, pages and workflows for the organization\'s apps, build them, and ask before publishing.',
          ops: ['Refunds/listRefunds', 'Refunds/getRisk'],
          shares: [{ name: k.name, what: 'Organization · editors', role: 'viewer' }],
          chats: [1, 2, 2, 4, 3, 5, 6, 5, 8, 7, 9, 10],
        },
        {
          id: 'finance-digest', name: 'Finance Digest', tint: '#F59E0B', model: 'Claude Haiku 5', updated: '1w ago', by: grace.name,
          instructions: 'Every Monday, summarise last week\'s refunds by reason and amount for the finance team.',
          ops: ['Refunds/listRefunds', 'Stripe/list_charges'],
          shares: [{ name: 'Finance', what: 'Team · 2 members', role: 'viewer' }],
          chats: [2, 2, 3, 2, 3, 2, 4, 3, 3, 4, 3, 4],
        },
      ],
      chats: [
        { who: dana.name, title: `Refund for ${acme.name}, $480`, when: '4m ago', turns: 3, cost: 0.042, status: 'Waiting on approval' },
        { who: sam.name, title: `Why was ${globex.name} refunded twice?`, when: '38m ago', turns: 5, cost: 0.061, status: 'Done' },
        { who: grace.name, title: 'Refunds over $1k this week', when: '2h ago', turns: 2, cost: 0.018, status: 'Done' },
        { who: leo.name, title: 'Customer asks about order ord_77F1', when: 'yesterday', turns: 4, cost: 0.033, status: 'Done' },
        { who: dana.name, title: `Decline the ${initech.name} request`, when: 'yesterday', turns: 2, cost: 0.021, status: 'Done' },
      ],
      transcript: [
        { from: dana.name, text: `${acme.name} was charged twice for order ord_8KQ2. Refund the duplicate, $480.` },
        { from: 'step', text: `listRefunds · customer ${acme.slug} · 0 open` },
        { from: 'step', text: `getRisk · ${acme.slug} · low (12)` },
        { from: 'Refunds Desk', text: `${acme.name} is low risk, but $480 is over the $250 limit, so I requested the refund and need an approver: requestRefund { amount: 480, order: "ord_8KQ2" }.` },
      ],
    },

    tray: {
      chats: [
        { id: 'setup', title: 'Set up refunds handling', who: 'builder', when: 'now', group: 'Today' },
        { id: 'acme', title: `Refund for ${acme.name}`, who: 'refunds-desk', when: '4m', group: 'Today' },
        { id: 'globex', title: `Why was ${globex.name} refunded twice?`, who: 'refunds-desk', when: '38m', group: 'Today',
          ask: `Why was ${globex.name} refunded twice last week?`,
          reply: `${globex.name} was refunded once by ${first(sam)} through the Refunds page (rf_2240) and once directly in Stripe (re_3Pq…). I opened LIN-482 so the Stripe one is recorded as a refund in the app.` },
        { id: 'digest', title: 'Weekly refunds by reason', who: 'finance-digest', when: 'Mon', group: 'Yesterday',
          ask: 'Summarise last week\'s refunds by reason.',
          reply: '42 refunds, $9,310 in total. Duplicate charge 48%, damaged in transit 27%, late delivery 17%, other 8%.' },
      ],
      setupAsk: 'When a customer asks for a refund, check their risk. Refund small low-risk orders right away; otherwise run the fraud check and send it to finance.',
      setupSteps: [
        { icon: 'Search', title: 'Read the organization\'s apps', file: k.domain, detail: 'no app named refunds; creating one', ms: 420 },
        { icon: 'Database', title: 'Wrote kind Refund', file: 'schema.sql', detail: 'amount, currency, order, reason, status, risk', ms: 910 },
        { icon: 'Database', title: 'Wrote kind Customer', file: 'schema.sql', detail: 'name, email, stripeId, lifetimeValue', ms: 640 },
        { icon: 'Blocks', title: 'Wrote 5 operations', file: 'openapi.yaml', detail: 'listRefunds · requestRefund · approveRefund · declineRefund · getRisk', ms: 1320 },
        { icon: 'FileCode2', title: 'Wrote page Refunds', file: 'web/src/pages/refunds.tsx', detail: 'queue, risk badge, approve and decline', ms: 1780 },
        { icon: 'Workflow', title: 'Wrote workflow refund', file: 'workflows/refund.yaml', detail: 'risk → auto-refund | fraud check → finance', ms: 1150 },
        { icon: 'Hammer', title: 'Built Refunds', file: '214 KB', detail: '0 diagnostics · 1.8s', ms: 1800 },
      ],
      setupPlan: [
        { primary: 'Reading the request', secondary: 'refunds, risk, fraud check, finance' },
        { primary: `Checking ${k.name}'s apps`, secondary: 'no Refunds app yet' },
        { primary: 'Planning Refunds', secondary: '2 kinds · 5 operations · a page · a workflow' },
      ],
      acmeAsk: `${acme.name} says they were charged twice for order ord_8KQ2. Refund the duplicate.`,
      acmeReply: `${acme.name} was charged twice for ord_8KQ2 and is low risk. $480 is over the $250 auto-refund limit, so I need your approval before I refund it.`,
      acmeTools: [
        { icon: 'read', label: 'listRefunds', chip: `customer: ${acme.slug} → 0 open`, detailMono: true, detail: [{ text: `GET /refunds?customer=${acme.slug} · 180ms` }, { text: '[]' }] },
        { icon: 'run', label: 'Stripe · list_charges', chip: 'ord_8KQ2 → 2 charges of $480.00', detailMono: true, detail: [{ text: 'ch_3Pq1Lm  $480.00  Oct 12 09:14:02' }, { text: 'ch_3Pq1Ln  $480.00  Oct 12 09:14:06', tone: 'add' }] },
        { icon: 'think', label: 'getRisk', chip: `${acme.slug} → low (12 / 100)`, detailMono: false, detail: [{ text: 'Customer since 2023, 41 orders, no chargebacks.' }] },
      ],
      acmeArgs: [['customer', `"${acme.slug}"`], ['order', '"ord_8KQ2"'], ['amount', '480.00'], ['currency', '"USD"'], ['reason', '"duplicate_charge"']],
      calls: {
        setup: [{ n: 1, tokens: '4.2k → 0.6k', cost: 0.021 }, { n: 2, tokens: '9.8k → 3.1k', cost: 0.064 }, { n: 3, tokens: '14.1k → 2.4k', cost: 0.078 }, { n: 4, tokens: '15.0k → 0.4k', cost: 0.049 }],
        acme: [{ n: 1, tokens: '3.1k → 0.2k', cost: 0.011 }, { n: 2, tokens: '4.6k → 0.3k', cost: 0.016 }, { n: 3, tokens: '5.0k → 0.4k', cost: 0.015 }],
      },
      suggestions: ['Show refunds waiting for approval', 'Add a reason field to Refund', 'Who refunded the most this week?'],
    },

    apps: appsData(people, customers),

    mcp: {
      ask: `${acme.name} was charged twice for order 8KQ2. Refund the duplicate.`,
      args: '{ order: "ord_8KQ2", amount: 480.00 }',
      title: `Refund $480.00 to ${acme.name}`,
      facts: [['Risk', 'Low'], ['Fraud score', '12'], ['Policy', 'Over $250: approval']],
      reply: `Refunded. Stripe settles in 5–7 days; ${acme.name.split(' ')[0]} is notified.`,
      change: 'Add a reason field to refunds, required over $250.',
    },
  }
}

// The devices capability (beat "Devices"): a Raspberry Pi fleet over three sites; the returns desk's screen,
// v3, rolled out to the 12 returns kiosks; one desk's peripherals by role, each event sent on to Refunds; a
// dock's relay; and which Dock 3 scanners went offline, asked in SQL over the fleet's twins.
export function fleet(sites: [main: string, second: string, third: string], customer: string, approver: string): DevicesData {
  const [a, b, c] = sites
  return {
    sites: [
      { name: a, devices: 20, online: 18, groups: ['returns-kiosks', 'docks', 'scanners', 'wall-screens'] },
      { name: b, devices: 14, online: 14, groups: ['returns-kiosks', 'docks', 'cameras'] },
      { name: c, devices: 8, online: 8, groups: ['returns-kiosks', 'counters'] },
    ],
    fleet: [
      { name: 'returns-desk-1', site: a, group: 'returns-kiosks', model: 'Raspberry Pi 5', presence: 'online', temp: 52.4, uptime: '18d 4h', release: 'returns-desk v2' },
      { name: 'returns-desk-2', site: a, group: 'returns-kiosks', model: 'Raspberry Pi 5', presence: 'online', temp: 49.8, uptime: '18d 4h', release: 'returns-desk v2' },
      { name: 'dock-3-gate', site: a, group: 'docks', model: 'Raspberry Pi 4', presence: 'online', temp: 44.1, uptime: '41d 9h', release: 'bay-doors v7' },
      { name: 'dock-3-scan-1', site: a, group: 'scanners', model: 'Raspberry Pi Zero 2 W', presence: 'offline', temp: 0, uptime: '—', release: 'scan-in v12', seen: '14:02' },
      { name: 'pick-floor-board', site: a, group: 'wall-screens', model: 'Raspberry Pi 5', presence: 'online', temp: 57.9, uptime: '6d 22h', release: 'pick-rate v4' },
      { name: 'reno-returns-1', site: b, group: 'returns-kiosks', model: 'Raspberry Pi 5', presence: 'online', temp: 50.6, uptime: '9d 1h', release: 'returns-desk v2' },
      { name: 'reno-dock-1-cam', site: b, group: 'cameras', model: 'Raspberry Pi 5', presence: 'online', temp: 61.2, uptime: '27d 15h', release: 'dock-cam v3' },
      { name: 'pdx-counter-1', site: c, group: 'returns-kiosks', model: 'Raspberry Pi 5', presence: 'online', temp: 47.3, uptime: '3d 7h', release: 'returns-desk v2' },
    ],
    rollout: {
      release: 'Returns desk screen v3', from: 'v2', group: 'returns-kiosks', size: 12,
      devices: ['returns-desk-1', 'returns-desk-2', 'reno-returns-1', 'returns-desk-3', 'returns-desk-4', 'returns-desk-5', 'returns-desk-6', 'reno-returns-2', 'reno-returns-3', 'reno-returns-4', 'pdx-counter-1', 'pdx-counter-2'],
      stages: [['Canary', 1], ['25%', 3], ['100%', 12]], gate: 'healthy 30s · no crash loop' },
    desk: {
      name: 'returns-desk-1', site: `${a} · Returns desk`, address: '10.40.3.21',
      outputs: [['HDMI-A-1', '24" touch · 1920×1080', 'Returns desk v3'], ['SPI-0', '3.5" TFT · 480×320', 'Now serving']],
      peripherals: [
        { role: 'nfc.reader', label: 'Card reader', model: 'ACS ACR122U', node: '/dev/bus/usb' },
        { role: 'scanner.hid', label: 'Barcode scanner', model: 'Zebra DS2208', node: '/dev/hidraw1' },
        { role: 'scale.hid', label: 'Parcel scale', model: 'USB POS scale · 15 kg', node: '/dev/hidraw0' },
        { role: 'camera', label: 'Parcel camera', model: 'Camera Module 3', node: '/dev/video0' },
        { role: 'printer.escpos', label: 'Receipt printer', model: 'Epson TM-T20III', node: '/dev/usb/lp0' },
      ],
      events: [
        { role: 'nfc.reader', title: 'Card tapped', detail: `${customer} · member 4471`, to: 'Refunds workflow' },
        { role: 'scanner.hid', title: 'Label scanned', detail: 'ord_8KQ2 · return label', to: 'Refunds workflow' },
        { role: 'scale.hid', title: 'Parcel weighed', detail: '2.34 kg · within 3% of shipped', to: 'Refunds workflow' },
        { role: 'camera', title: 'Snapshot', detail: 'parcel-0912.jpg · label read', to: 'Refunds workflow' },
        { role: 'printer.escpos', title: 'Refund slip printed', detail: 'rf_2291 · $480.00', to: 'Refunds workflow' },
      ],
      slip: [['Refund', 'rf_2291'], ['Order', 'ord_8KQ2'], ['Customer', customer], ['Parcel', '2.34 kg'], ['Approved', approver]],
      weight: '2.34', badge: `${customer} · member 4471`, order: 'ord_8KQ2',
    },
    relay: { device: 'dock-3-gate', site: `${a} · Dock 3`, line: 'gpio.relay · gpiochip0 line 17', label: 'Loading bay door' },
    ask: {
      question: 'Which scanners went offline at Dock 3?',
      sql: "SELECT name, last_seen, last_log\nFROM devices\nWHERE tag = 'dock-3'\n  AND role = 'scanner.hid'\n  AND presence = 'offline'\nORDER BY last_seen;",
      columns: ['name', 'last_seen', 'last_log'],
      rows: [['dock-3-scan-1', '14:02', 'usb 1-1.3: device disconnected'], ['dock-3-scan-4', '14:19', 'under-voltage detected']],
      answer: `Two, both at Dock 3 in ${a}: scan-1 lost its USB scanner at 14:02 and scan-4 browned out at 14:19. The other four Dock 3 scanners are online.`,
    },
  }
}

// The refunds mess before Refunds exists: the inbox, the spreadsheet, the Stripe dashboard, the week's count.
export const problem = {
  count: 43,
  countLabel: 'refund requests this week',
  emails: [
    { from: 'Globex · billing', subject: 'Refund for order #48213?', time: '9:12 AM' },
    { from: 'Acme Corp', subject: 'Charged twice!!', time: '9:40 AM' },
    { from: 'Umbrella', subject: 'Still waiting on my refund', time: '10:03 AM' },
    { from: 'Initech · ops', subject: 'RE: RE: refund status??', time: '10:26 AM' },
    { from: 'Northwind', subject: 'Who approves this?', time: '11:02 AM' },
  ],
  sheet: {
    name: 'refunds_FINAL_v3.xlsx',
    cols: ['Order', 'Customer', 'Amount', 'Reason', 'Approved', 'Refunded'],
    rows: [
      ['#48213', 'Globex', '$1,240.00', 'duplicate?', '', ''],
      ['#48190', 'Acme Corp', '$480.00', 'charged twice', 'Dana?', ''],
      ['#48177', 'Initech', '$95.00', '', 'yes', '✓'],
      ['#48164', 'Umbrella', '$310.00', 'damaged', '', ''],
      ['#48152', '', '$62.50', '', '', ''],
    ],
  },
  stripe: {
    title: 'Payments',
    rows: [
      { id: 'ch_3Pq1Ln', amount: '$480.00', status: 'Refund pending' },
      { id: 'ch_3Pp9Ka', amount: '$1,240.00', status: 'Disputed' },
      { id: 'ch_3Pn2Xe', amount: '$310.00', status: 'Succeeded' },
    ],
  },
}

const cast0 = cast(kit.domain, { me: 'Alice Moreau', approver: 'Dana Okafor', analyst: 'Grace Kim', agent: 'Sam Reyes', guest: 'Leo Martins', engineer: 'Priya Shah' })
export const meridian: DataSet = {
  ...make(
    kit,
    cast0,
    [{ name: 'Acme Corp', slug: 'acme-corp' }, { name: 'Globex', slug: 'globex' }, { name: 'Initech', slug: 'initech' }, { name: 'Umbrella', slug: 'umbrella' }, { name: 'Northwind', slug: 'northwind' }],
    ['jordan.lee', 'mei.chen'],
  ),
  devices: fleet(['Oakland DC', 'Reno DC', 'Portland returns'], 'Acme Corp', cast0.approver.name),
}


// The assistant editor (beat "Assistants"): Finance's Refunds Desk configured. The line typed into its
// instructions (typed by the beat), the models on offer, which operations it may see per app, its limits, its test chat.
const [acme] = meridian.customers
export const editor = {
  /** Who serves the model; open: open weights, run on the organization's own servers. Cost is per chat, from its last 30 days. */
  providers: [
    { name: 'Anthropic', logo: 'Anthropic', models: [
      { name: 'Claude Sonnet 5.5', cost: '$0.04', speed: 4, context: '1M' },
      { name: 'Claude Opus 5.5', cost: '$0.11', speed: 2, context: '1M' },
      { name: 'Claude Haiku 5.5', cost: '$0.01', speed: 5, context: '200K' },
    ] },
    { name: 'OpenAI', logo: 'OpenAI', models: [{ name: 'GPT-6', cost: '$0.07', speed: 3, context: '1M' }, { name: 'GPT-6 mini', cost: '$0.02', speed: 5, context: '400K' }] },
    { name: 'Gemini', logo: 'Gemini', models: [{ name: 'Gemini 3 Pro', cost: '$0.05', speed: 3, context: '2M' }, { name: 'Gemini 3 Flash', cost: '$0.01', speed: 5, context: '1M' }] },
    { name: 'Mistral', logo: 'Mistral', models: [{ name: 'Mistral Large 3', cost: '$0.03', speed: 4, context: '256K' }, { name: 'Mistral Small 4', cost: '$0.004', speed: 5, context: '128K', open: true }] },
    { name: 'Llama', logo: 'Meta', open: true, models: [{ name: 'Llama 5 70B', cost: '$0.003', speed: 4, context: '256K', open: true }, { name: 'Llama 5 405B', cost: '$0.02', speed: 2, context: '256K', open: true }] },
    { name: 'DeepSeek', logo: 'DeepSeek', open: true, models: [{ name: 'DeepSeek V4', cost: '$0.006', speed: 3, context: '256K', open: true }] },
    { name: 'Qwen', logo: 'Qwen', open: true, models: [{ name: 'Qwen 4 72B', cost: '$0.004', speed: 4, context: '256K', open: true }, { name: 'Qwen 4 32B', cost: '$0.002', speed: 5, context: '128K', open: true }] },
    { name: 'Self-hosted', logo: 'Ollama', open: true, via: ['Ollama', 'vLLM', 'Hugging Face'], models: [
      { name: 'Any open model', cost: '$0.002', speed: 4, context: 'yours', open: true, note: 'Ollama, vLLM or Hugging Face' },
    ] },
  ] as { name: string; logo: string; open?: boolean; via?: string[]; models: { name: string; cost: string; speed: number; context: string; open?: boolean; note?: string }[] }[],
  /** The turn loop that drives the model. */
  harnesses: [
    { name: 'Built-in loop', tag: '', logo: '', what: 'Runs in the app itself; the default for most assistants' },
    { name: 'Pi', tag: 'open source', logo: 'Pi', what: 'A lean open harness; any provider through the gateway' },
    { name: 'Claude Code', tag: 'Anthropic', logo: 'Claude Code', what: 'For long, tool-heavy turns that read and write files' },
  ],
  /** Per app, each operation: on at the start; approvers: the role-gated chip; approval: needs a yes when on. */
  apps: [
    { app: 'Refunds', logo: 'Refunds', ops: [
      { name: 'listRefunds', kind: 'Refund', on: true, does: 'lists refunds' },
      { name: 'getCustomer', kind: 'Customer', on: true, does: 'reads customers' },
      { name: 'getRisk', kind: 'Customer', on: true, does: 'checks risk' },
      { name: 'requestRefund', kind: 'Refund', write: true, on: true, does: 'requests refunds' },
      { name: 'approveRefund', kind: 'Refund', write: true, on: true, approvers: false, does: 'approves refunds' },
      { name: 'declineRefund', kind: 'Refund', write: true, on: false, does: 'declines refunds' },
    ] },
    { app: 'Stripe', logo: 'Stripe', ops: [
      { name: 'list_charges', kind: 'Charge', on: true, does: 'reads charges' },
      { name: 'create_refund', kind: 'Refund', write: true, on: false, approval: true, does: 'refunds in Stripe' },
    ] },
    { app: 'Linear', logo: 'Linear', ops: [
      { name: 'search_issues', kind: 'Issue', on: false, does: 'searches issues' },
      { name: 'create_issue', kind: 'Issue', write: true, on: false, does: 'files issues' },
    ] },
    { app: 'Sentry', logo: 'Sentry', ops: [{ name: 'list_issues', kind: 'Issue', on: false, does: 'reads errors' }] },
  ] as { app: string; logo: string; ops: { name: string; kind: string; write?: boolean; on: boolean; approvers?: boolean; approval?: boolean; does: string }[] }[],
  limits: [10, 25, 50, 100],
  limit: 25,
  spent: 6.4,
  teams: [
    { name: 'Finance', detail: `Team · ${meridian.people.approver.name}, ${meridian.people.analyst.name}` },
    { name: 'Support', detail: 'Team · 2 members' },
    { name: 'Engineering', detail: 'Team · 2 members' },
  ],
  test: {
    as: meridian.people.approver.name,
    ask: `Refund ${acme.name}'s duplicate $480 charge`,
    steps: [['Refunds', 'getRisk', 'low · fraud score 12'], ['Stripe', 'list_charges', 'ch_3Pq1Ln · $480.00, charged twice']] as [string, string, string][],
    reply: `${acme.name} was charged twice for order #48213. Risk is low. I'd refund $480.00 through Stripe; it's over $250, so it waits for your yes.`,
    propose: `Refund $480.00 to ${acme.name}`,
    call: '{ charge: "ch_3Pq1Ln", amount: 480.00 }',
  },
}

// Install anywhere (beat "Install"): Refunds v15 exported from Meridian, offered on its store, installed
// into Northwind Freight. contents: what the export carries; steps: what install does, in order.
export const install = {
  app: 'refunds', title: 'Refunds', version: 15, hash: '7f3c2a1', file: 'refunds-v15.tar',
  contents: [['Kinds', 2, 'Refund, Customer'], ['Operations', 14, 'openapi.yaml'], ['Workflows', 1, 'refund approval'], ['Pages', 3, 'queue, refund, policies'], ['Access rules', 4, 'approver, requester, editor, viewer'], ['Bindings', 1, 'Stripe']] as [string, number, string][],
  files: ['schema.sql', 'migrations/0001–0003.sql', 'openapi.yaml', 'access.fga', 'workflows/refund.yaml', 'pages/queue.tsx', 'api/connections/stripe.yaml'],
  steps: [
    ['Schema migrated', '3 migrations · refunds.refund, refunds.customer'],
    ['Operations generated', '14 operations from openapi.yaml'],
    ['Access applied', 'approver and requester, held by your teams'],
    ['Connections to bind', 'stripe · 4 operations'],
    ['Published', 'v15 is in effect'],
  ] as [string, string][],
  store: 'Meridian Apps',
  shelf: [
    { name: 'refunds', title: 'Refunds', version: 15, size: '2 kinds · 14 operations · 3 pages', installs: 'new' },
    { name: 'incidents', title: 'Incidents', version: 9, size: '3 kinds · 11 operations · 4 pages', installs: '38 orgs' },
    { name: 'dunning', title: 'Dunning', version: 6, size: '2 kinds · 7 operations · 2 pages', installs: '21 orgs' },
    { name: 'hiring', title: 'Hiring', version: 4, size: '4 kinds · 12 operations · 3 pages', installs: '17 orgs' },
  ],
}

// Social (beat "Social"): Meridian's inbox across its channels, its week of posts, a post from a brief.
// inbox[0] is the held one, the duplicate charge of order 8KQ2 (mcp's).
export const social: SocialData = {
  context: [['Customer', 'Acme Corp · since 2019'], ['Order 8KQ2', '$480.00 charged twice · 12 Oct'], ['Refunds', 'No case open yet']],
  inbox: [
    { id: 'g1', channel: 'Google', who: 'Ellen Ward', kind: 'Review', stars: 1, tone: 'urgent', ago: '2m',
      text: 'Charged twice, still no refund. Order 8KQ2 was billed $480 two times and nobody has called me back in a week.',
      draft: 'Ellen, you are right, and we are sorry. The second $480 charge on 8KQ2 is a duplicate; we have opened a refund and Dana from our billing team will call you today with the confirmation.',
      why: 'Names the order and the amount; promises a call, not a date the team has not agreed.', state: 'held' },
    { id: 'i1', channel: 'Instagram', who: '@harbor.goods', kind: 'Comment', tone: 'praise', ago: '6m',
      text: 'Pallets arrived at 7am sharp again. You lot never miss 🙌', draft: 'Seven sharp is the plan every time. Thank you for building your mornings around us!',
      why: 'Routine thanks; within autonomy.', state: 'auto' },
    { id: 'l1', channel: 'LinkedIn', who: 'Priya Natarajan · Ops lead, Globex', kind: 'Comment', tone: 'question', ago: '11m',
      text: 'Does the Riverside depot do same-day for orders placed after noon?', draft: 'It does, up to 3pm for in-stock lines. After that, first van out next morning.',
      why: 'From the brand facts: Riverside cut-off 3pm.', state: 'draft' },
    { id: 'g2', channel: 'Google', who: 'Tom Becker', kind: 'Review', stars: 5, tone: 'praise', ago: '18m',
      text: 'Five stars. Returned a damaged case at the desk and walked out with a replacement in ten minutes.', draft: 'Ten minutes is our kind of return. Thanks, Tom, for taking the time to say so.',
      why: '5★ thanks; auto-approved per policy.', state: 'auto' },
    { id: 'm1', channel: 'Messenger', who: 'Initech Facilities', kind: 'Message', tone: 'question', ago: '24m',
      text: 'Can we move Thursday’s delivery to the north gate?', draft: 'Done: Thursday’s drop goes to the north gate. The driver will call 15 minutes out.',
      why: 'Changes a delivery: needs a person under your rules.', state: 'draft' },
    { id: 'f1', channel: 'Facebook', who: 'Northside Café', kind: 'Comment', tone: 'praise', ago: '31m',
      text: 'Best supplier we’ve had. The new reusable crates are 👌', draft: 'The crates come back to us and go out again; glad they are working for you!',
      why: 'Routine thanks; within autonomy.', state: 'auto' },
    { id: 'i2', channel: 'Instagram', who: '@umbrella.kitchens', kind: 'Message', tone: 'question', ago: '40m',
      text: 'Do you deliver to the new Eastgate units yet?', draft: 'From 2 November, Monday to Friday. Want us to put you on the first run?',
      why: 'From the brand facts: Eastgate opens 2 Nov.', state: 'draft' },
    { id: 'g3', channel: 'Google', who: 'Ana Ruiz', kind: 'Review', stars: 4, tone: 'praise', ago: '52m',
      text: 'Reliable and friendly. Parking at Riverside is tight at 8am though.', draft: 'Thank you, Ana. Bays 6 to 9 are kept for trade pick-ups until 9; ask at the gate.',
      why: '4★ with a gripe: answers it from the depot facts.', state: 'auto' },
  ],
  held: 'Negative reviews are always held for a person',
  auto: 'Routine 4–5★ thanks go out within autonomy',
  rules: ['Never quote a refund date we have not agreed', 'Never mention another customer', 'Sign billing replies with a name'],
  week: 'Week of 19 Oct',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  posts: [
    { day: 0, time: '08:00', channels: ['LinkedIn'], title: 'Q3 on-time rate: 99.2%', photo: 'van' },
    { day: 0, time: '12:30', channels: ['Instagram', 'Facebook'], title: 'Meet the Riverside crew', photo: 'crew' },
    { day: 1, time: '09:00', channels: ['Instagram'], title: 'Reusable crates, week 6', photo: 'parcel' },
    { day: 1, time: '16:00', channels: ['LinkedIn'], title: 'Why we moved to electric vans', photo: 'van' },
    { day: 2, time: '08:30', channels: ['LinkedIn', 'Facebook'], title: 'Same-day cut-off moves to 3pm', photo: 'depot' },
    { day: 2, time: '17:00', channels: ['Instagram'], title: 'Copper fittings are back', photo: 'shelves', paused: 'Out of stock' },
    { day: 3, time: '10:00', channels: ['Facebook'], title: 'Returns desk, now open till 7', photo: 'desk' },
    { day: 3, time: '13:00', channels: ['Instagram'], title: 'Ten-minute returns, explained', photo: 'desk' },
    { day: 3, time: '18:00', channels: ['LinkedIn'], title: 'Hiring: two drivers, Riverside', photo: 'crew' },
    { day: 4, time: '08:00', channels: ['LinkedIn'], title: 'How we pack a pallet', photo: 'parcel' },
    { day: 4, time: '15:00', channels: ['Instagram', 'Facebook'], title: 'Friday at the depot', photo: 'depot' },
    { day: 5, time: '11:00', channels: ['Instagram'], title: 'Weekend orders, Monday doors', photo: 'van' },
    { day: 6, time: '10:00', channels: ['Facebook', 'Instagram'], title: 'The week in one minute', photo: 'shelves' },
  ],
  brief: 'Announce faster refunds',
  concepts: [
    { title: 'Refunds in 48 hours', angle: 'The number, plainly: from 9 days to 2.', grounded: 'Refunds app · median 46h this month', photo: 'desk' },
    { title: 'Behind the returns desk', angle: 'The people who now close a refund the same day.', grounded: 'Library · 12 photos of the desk', photo: 'crew' },
    { title: 'You asked, we fixed it', angle: 'Answer last quarter’s reviews about slow refunds.', grounded: 'Inbox · 23 reviews mention refunds', photo: 'parcel' },
  ],
  linkedin: {
    headline: 'Refunds, in 48 hours.',
    body: 'Last quarter a refund took us nine days. Our customers told us, loudly. Today the median is 46 hours, approved by a person, paid back through the card it came from.',
    cta: 'How we fixed it →',
  },
  instagram: { overlay: 'Refunds in 48h', caption: 'Nine days → two. Same desk, same faces, faster money back.', tags: '#meridian #supplydelivered' },
}

// Combine anything (beat "Combine anything"): Dana's one request, wiring Social, Refunds and Devices into Review Recovery.
export const recovery: RecoveryData = {
  ask: 'When someone leaves a 1-star review mentioning a refund, open a refund case, show it on the returns-desk screen, and draft a reply for approval.',
  title: 'Review Recovery',
  parts: [
    { app: 'social', title: 'Social', does: 'Reviews, replies', ops: ['onReview', 'draftReply', 'sendReply'], alias: 'social' },
    { app: 'refunds', title: 'Refunds', does: 'Cases, approvals', ops: ['openCase', 'requestApproval'], alias: 'refunds' },
    { app: 'devices', title: 'Devices', does: 'Returns-desk screen', ops: ['showOnScreen'], alias: 'devices' },
  ],
  kinds: [['RecoveryCase', 'review, refund case, screen, reply, state'], ['Policy', 'stars ≤ 1 · mentions refund']],
  operations: ['matchReview', 'openRecovery', 'listRecoveries', 'approveReply', 'closeRecovery'],
  workflow: [['Review arrives', 'social.onReview'], ['Open refund case', 'refunds.openCase'], ['Show at the desk', 'devices.showOnScreen'], ['Reply waits for approval', 'social.draftReply']],
  review: { who: 'Ellen Ward', channel: 'Google', stars: 1, text: 'Charged twice, still no refund. Order 8KQ2 was billed $480 two times.', ago: 'just now' },
  refund: { id: 'RC-1042', customer: 'Acme Corp', order: '8KQ2', amount: '$480.00', reason: 'Duplicate charge', risk: 'Low' },
  screen: { place: 'Riverside depot', desk: 'Returns desk 2', line: 'Ellen Ward · Acme Corp' },
  reply: 'Ellen, you are right, and we are sorry. Your duplicate $480 charge is being refunded now; case RC-1042. Dana will call you today.',
  log: [
    ['09:41:02.114', 'social.onReview', 'Google review by Ellen Ward · 1★ · mentions “refund” · policy matched'],
    ['09:41:02.380', 'refunds.openCase', 'RC-1042 · Acme Corp · order 8KQ2 · $480.00 duplicate charge · approver: Dana Okafor'],
    ['09:41:02.611', 'devices.showOnScreen', 'returns-desk-2 · Riverside depot · RC-1042 on screen'],
    ['09:41:03.902', 'social.draftReply', 'public reply drafted · held for approval by a person'],
  ],
}

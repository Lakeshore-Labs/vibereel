// The Refunds app's source, as plain strings: what Builder shows and what the checkout carries.
// Org-specific parts (domain, name, look) come from the brand kit passed in.
import type { Org, SourceItem } from './types'

export function source(o: Org, look: { primary: string; accent: string; font: string }) {
  const host = `git.${o.domain}`
const go = `package operations

import (
	"context"
	"fmt"

	"git.${o.domain}/${o.slug}/refunds/api"
)

// ApproveRefund records the approver's decision and
// issues the refund through the stripe binding.
func (s *Server) ApproveRefund(ctx context.Context, req api.ApproveRefundRequest) (*api.Refund, error) {
	r, err := s.db.GetRefund(ctx, req.ID)
	if err != nil {
		return nil, err
	}
	if r.Status != "requested" {
		return nil, fmt.Errorf("refund %s is %s", r.ID, r.Status)
	}
	if r.Amount > 50000 && req.Note == "" {
		return nil, api.Refuse("over $500 needs a note")
	}
	// stripe.refunds.create, through the connection
	if _, err := s.IssueRefund(ctx, api.IssueRefundRequest{Charge: r.Charge, Amount: r.Amount}); err != nil {
		return nil, err
	}
	return s.db.SetRefundStatus(ctx, r.ID, "approved", req.Note)
}`

const sql = `-- declineRefund: a SQL function, called as an operation
create function decline_refund(id uuid, reason text)
returns refunds
language sql as $$
  update refunds
     set status = 'declined',
         reason = decline_refund.reason,
         decided_at = now()
   where refunds.id = decline_refund.id
     and status = 'requested'
  returning *;
$$;`

const openapiList = `# generated: read from schema.sql, nothing written by hand
/refunds:
  get:
    operationId: listRefunds
    x-kind: Refund
    parameters:
      - { name: status, in: query, schema: { $ref: '#/components/schemas/RefundStatus' } }
      - { name: customer, in: query, schema: { type: string } }
    responses:
      '200':
        content:
          application/json:
            schema: { type: array, items: { $ref: '#/components/schemas/Refund' } }`

const openapiRequest = `# generated: insert into refunds, status 'requested'
/refunds:
  post:
    operationId: requestRefund
    x-kind: Refund
    requestBody:
      content:
        application/json:
          schema:
            required: [order, amount, reason]
            properties:
              order:  { type: string }
              amount: { type: integer, description: cents }
              reason: { type: string }`

const prompt = `# operations/get_risk.prompt
model: default
input:  Customer
output: { score: integer 0-100, level: low | medium | high, why: string }
---
You assess refund risk for ${o.name}.
Read the customer's last 90 days: orders, refunds, disputes.
More than two refunds in 90 days is at least "medium".
Any open dispute is "high".
Answer with the score, the level and one sentence of why.`

const connectionOp = `# operations/issue_refund.yaml
operationId: issueRefund
x-kind: Refund
connection: stripe
operation: stripe.refunds.create
map:
  charge: $.charge
  amount: $.amount
  reason: requested_by_customer`

const schema = `create table customers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null unique,
  created_at timestamptz not null default now()
);

create type refund_status as enum ('requested', 'approved', 'declined');

create table refunds (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers,
  order_no    text not null,
  charge      text not null,
  amount      integer not null check (amount > 0),
  reason      text not null,
  status      refund_status not null default 'requested',
  decided_by  text,
  decided_at  timestamptz
);`

const fga = `model
  schema 1.1

type app
  relations
    define approver: [user, team]
    define requester: [user, team] or approver

type refund
  relations
    define app: [app]
    define can_list: requester from app
    define can_request: requester from app
    define can_approve: approver from app
    define can_decline: approver from app`

const pageList = `import { useOperation } from '@${o.slug}/sdk'
import { RefundStatus } from '../components/refund-status'
import { AmountCell } from '../components/amount-cell'

export default function Refunds() {
  const refunds = useOperation('listRefunds', { status: 'requested' })
  return (
    <Page title="Refunds" action={<New operation="requestRefund" />}>
      <Table rows={refunds.data} onOpen={(r) => open('Refund', r.id)}>
        <Column field="order_no" title="Order" />
        <Column field="customer" title="Customer" />
        <Column field="amount" cell={AmountCell} />
        <Column field="status" cell={RefundStatus} />
      </Table>
    </Page>
  )
}`

const pageOne = `import { useOperation } from '@${o.slug}/sdk'

export default function Refund({ id }: { id: string }) {
  const refund = useOperation('getRefund', { id })
  const risk = useOperation('getRisk', { customer: refund.data?.customer_id })
  return (
    <Page title={\`Refund \${refund.data?.order_no}\`}>
      <Fields of={refund.data} />
      <RiskCard risk={risk.data} />
      <Actions operations={['approveRefund', 'declineRefund']} />
    </Page>
  )
}`

const workflow = `# workflows/refund.yaml
name: refund
on: refunds.requested
steps:
  - id: risk
    call: getRisk
    with: { customer: $.customer_id }
  - id: small
    if: $.amount < 5000 && $risk.level == "low"
    call: approveRefund
    with: { id: $.id, note: "auto: small and low risk" }
  - id: finance
    else: true
    ask: team:Finance
    form: [approve, decline]
    timeout: 2d
  - id: decide
    call: $finance.answer == "approve" ? approveRefund : declineRefund
  - id: notify
    call: linear.issues.create
    with: { title: "Refund {{ $.order_no }} {{ $decide.status }}" }`

const appearance = `{
  "primary": "${look.primary}",
  "accent": "${look.accent}",
  "font": "${look.font}",
  "radius": "lg",
  "density": "comfortable"
}`

  const items: SourceItem[] = [
    { id: 'page-refunds', group: 'pages', label: 'Refunds', file: 'web/src/pages/refunds.tsx', code: pageList, note: '/refunds' },
    { id: 'page-refund', group: 'pages', label: 'Refund', file: 'web/src/pages/refund.tsx', code: pageOne, note: '/refunds/:id' },
    { id: 'kind-refund', group: 'kinds', label: 'Refund', file: 'schema.sql', code: schema, note: '9 fields' },
    { id: 'kind-customer', group: 'kinds', label: 'Customer', file: 'schema.sql', code: schema, note: '4 fields' },
    { id: 'op-list', group: 'operations', label: 'listRefunds', file: 'openapi.yaml', code: openapiList, impl: 'generated', kind: 'Refund' },
    { id: 'op-request', group: 'operations', label: 'requestRefund', file: 'openapi.yaml', code: openapiRequest, impl: 'generated', kind: 'Refund' },
    { id: 'op-approve', group: 'operations', label: 'approveRefund', file: 'operations/approve_refund.go', code: go, impl: 'Go', kind: 'Refund' },
    { id: 'op-decline', group: 'operations', label: 'declineRefund', file: 'schema.sql', code: sql, impl: 'SQL function', kind: 'Refund' },
    { id: 'op-risk', group: 'operations', label: 'getRisk', file: 'operations/get_risk.prompt', code: prompt, impl: 'prompt', kind: 'Customer' },
    { id: 'op-issue', group: 'operations', label: 'issueRefund', file: 'operations/issue_refund.yaml', code: connectionOp, impl: 'connection operation', kind: 'Refund' },
    { id: 'wf-refund', group: 'workflows', label: 'refund', file: 'workflows/refund.yaml', code: workflow, note: 'on refunds.requested' },
    { id: 'access', group: 'access', label: 'approver, requester', file: 'access.fga', code: fga, note: '6 rules' },
    { id: 'cmp-status', group: 'components', label: 'RefundStatus', file: 'web/src/components/refund-status.tsx', code: `export function RefundStatus({ value }: { value: string }) {\n  const tone = { requested: 'warning', approved: 'success', declined: 'destructive' }[value]\n  return <Badge variant={tone}>{value}</Badge>\n}` },
    { id: 'cmp-amount', group: 'components', label: 'AmountCell', file: 'web/src/components/amount-cell.tsx', code: `export function AmountCell({ value }: { value: number }) {\n  return <span className="tabular-nums">{format(value / 100, 'USD')}</span>\n}` },
    { id: 'look', group: 'appearance', label: 'Theme', file: 'web/appearance.json', code: appearance },
    { id: 'conn-stripe', group: 'connections', label: 'stripe', file: 'app.yaml', code: `bindings:\n  stripe:\n    operations: [stripe.refunds.create, stripe.radar.score]\n  linear:\n    operations: [linear.issues.create]` },
    { id: 'conn-linear', group: 'connections', label: 'linear', file: 'app.yaml', code: `bindings:\n  linear:\n    operations: [linear.issues.create]` },
  ]

  // the checkout: the export, with the scaffolding stamped around it
  const mod = `${host}/${o.slug}/refunds`
  const checkout: Record<string, string> = {
    'README.md': `# Refunds

Customer refunds for ${o.name}: requesters request them, approvers approve or decline them, and the refund workflow sends anything risky to Finance.

Published as **v14** from Builder. This repository is a checkout: the app's source, with what it takes to build it anywhere.

## Build

\`\`\`sh
go build ./...
pnpm -C web install
pnpm -C web dev
\`\`\`

\`task dev\` runs the API and the web together on \`localhost:5173\`.

## Layout

- \`api/openapi.yaml\`: the operations, generated from the schema plus four written by hand
- \`db/\`: the schema and its migrations
- \`operations/\`: the operations written in Go
- \`web/\`: the pages and components, built with Vite
- \`workflows/refund.yaml\`: the refund workflow
- \`access.fga\`: who can run what`,
    'go.mod': `module ${mod}

go 1.23

require (
	${host}/platform/sdk v1.8.0
	github.com/jackc/pgx/v5 v5.7.2
)

require (
	github.com/jackc/pgpassfile v1.0.0 // indirect
	golang.org/x/sync v0.10.0 // indirect
)`,
    'go.work': `go 1.23

use .`,
    'Taskfile.yml': `version: '3'

tasks:
  dev:
    deps: [api, web]
  api:
    cmd: go run ./cmd/refunds
  web:
    cmd: pnpm -C web dev
  build:
    cmds:
      - go build ./...
      - pnpm -C web build
  migrate:
    cmd: go run ./cmd/refunds migrate db/migrations`,
    '.gitignore': `/refunds
web/node_modules
web/dist
.env`,
    'access.fga': fga,
    'api/openapi.yaml': `openapi: 3.1.0
info:
  title: Refunds
  version: '14'
paths:
  /refunds:
    get:
      operationId: listRefunds
      x-kind: Refund
    post:
      operationId: requestRefund
      x-kind: Refund
  /refunds/{id}/approve:
    post:
      operationId: approveRefund
      x-kind: Refund
      x-impl: operations/approve_refund.go
  /refunds/{id}/decline:
    post:
      operationId: declineRefund
      x-kind: Refund
      x-impl: db/schema.sql#decline_refund
  /customers/{id}/risk:
    get:
      operationId: getRisk
      x-kind: Customer
      x-impl: operations/get_risk.go
components:
  schemas:
    RefundStatus:
      type: string
      enum: [requested, approved, declined]`,
    'cmd/refunds/main.go': `package main

import (
	"log"

	"${host}/platform/sdk/app"
	"${mod}/operations"
)

// main serves the operations, the pages and the workflow.
func main() {
	log.Fatal(app.Serve(operations.New()))
}`,
    'db/schema.sql': `${schema}

-- declineRefund: a SQL function, called as an operation
create function decline_refund(id uuid, reason text)
returns refunds
language sql as $$
  update refunds
     set status = 'declined', reason = decline_refund.reason, decided_at = now()
   where refunds.id = decline_refund.id and status = 'requested'
  returning *;
$$;`,
    'db/migrations/0001_refunds.sql': `-- 0001: customers and their refunds\n${schema}`,
    'db/migrations/0002_risk.sql': `-- 0002: the risk a refund was decided at
alter table refunds
  add column risk text not null default 'low'
  check (risk in ('low', 'medium', 'high'));

create index refunds_requested
  on refunds (customer_id, status)
  where status = 'requested';`,
    'operations/approve_refund.go': go
      .replace('if r.Amount > 50000 && req.Note == "" {', 'if r.Amount > 50000 && r.Risk != "low" && req.Note == "" {')
      .replace('"over $500 needs a note"', '"medium risk over $500 needs a note"'),
    'operations/decline_refund.go': `package operations

import (
	"context"

	"${mod}/api"
)

// DeclineRefund closes a requested refund with a reason.
// The work is the decline_refund function in db/schema.sql.
func (s *Server) DeclineRefund(ctx context.Context, req api.DeclineRefundRequest) (*api.Refund, error) {
	if req.Reason == "" {
		return nil, api.Refuse("a decline needs a reason")
	}
	return s.db.DeclineRefund(ctx, req.ID, req.Reason)
}`,
    'operations/get_risk.go': `package operations

import (
	"context"
	"time"

	"${mod}/api"
)

const window = 90 * 24 * time.Hour

// GetRisk scores a customer's last 90 days for the Refund page's risk card.
func (s *Server) GetRisk(ctx context.Context, req api.GetRiskRequest) (*api.Risk, error) {
	history, err := s.db.CustomerHistory(ctx, req.Customer, window)
	if err != nil {
		return nil, err
	}
	var risk api.Risk
	if err := s.model.Judge(ctx, riskPrompt, history, &risk); err != nil {
		return nil, err
	}
	if history.OpenDisputes > 0 {
		risk.Level = api.RiskHigh
	}
	return &risk, nil
}`,
    'operations/request_refund.go': `package operations

import (
	"context"

	"${mod}/api"
)

// RequestRefund opens a refund for an order, status requested,
// and starts the refund workflow.
func (s *Server) RequestRefund(ctx context.Context, req api.RequestRefundRequest) (*api.Refund, error) {
	if req.Amount <= 0 {
		return nil, api.Refuse("amount must be positive")
	}
	r, err := s.db.InsertRefund(ctx, req.Order, req.Amount, req.Reason)
	if err != nil {
		return nil, err
	}
	s.events.Emit(ctx, "refunds.requested", r)
	return r, nil
}`,
    'web/package.json': `{
  "name": "refunds-web",
  "version": "14.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build"
  },
  "dependencies": {
    "@${o.slug}/sdk": "^1.8.0",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.5.0",
    "typescript": "^5.8.3",
    "vite": "^6.3.5"
  }
}`,
    'web/vite.config.ts': `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
})`,
    'web/src/pages/refunds.tsx': pageList,
    'web/src/pages/refund.tsx': pageOne.replace("import { useOperation }", "import { RiskCard } from '../components/risk-card'\nimport { useOperation }"),
    'web/src/components/risk-card.tsx': `import { Badge, Card, Meter } from '@${o.slug}/sdk/ui'
import type { Risk } from '../api'

const tone = { low: 'success', medium: 'warning', high: 'destructive' } as const

// The customer's last 90 days, beside the approve button.
export function RiskCard({ risk }: { risk?: Risk }) {
  if (!risk) return <Card title="Risk" loading />
  return (
    <Card title="Risk">
      <Badge variant={tone[risk.level]}>{risk.level}</Badge>
      <Meter value={risk.score} max={100} />
      <p className="text-sm text-muted-foreground">{risk.why}</p>
    </Card>
  )
}`,
    'workflows/refund.yaml': workflow,
  }
  return { items, fga, checkout }
}

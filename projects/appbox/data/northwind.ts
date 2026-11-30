// Northwind Freight's data set: Meridian's, with its own people on northwindfreight.com, freight customers
// and freight-flavoured refunds.
import kit from '../brands/northwind.json'
import { cast, fleet, make, meridian } from './meridian'
import type { DataSet } from './types'

const own = make(
  kit,
  cast(kit.domain, { me: 'Ines Duarte', approver: 'Marcus Hale', analyst: 'Yuki Tanaka', agent: 'Omar Farouk', guest: 'Kofi Mensah', engineer: 'Sofia Lindqvist' }),
  [{ name: 'Harbor Logistics', slug: 'harbor-logistics' }, { name: 'Pacific Cold Chain', slug: 'pacific-cold-chain' }, { name: 'Summit Retail', slug: 'summit-retail' }, { name: 'Bluewater Imports', slug: 'bluewater-imports' }, { name: 'Granite Supply', slug: 'granite-supply' }],
  ['ravi.patel', 'elena.novak'],
)

// Everything that names the organization, its people or its customers is Northwind's own; the rest is shared.
export const northwind: DataSet = {
  ...meridian,
  org: own.org, people: own.people, customers: own.customers,
  organization: own.organization, applications: own.applications, share: own.share, checkout: own.checkout,
  builder: { ...own.builder, pageReason: 'Pallet damaged in transit', suggestions: ['Add a pallet count field', 'Notify the shipper by email', 'Over $500 needs two approvers'] },
  refunds: own.refunds, run: { ...own.run, steps: own.run.steps.map((s, i) => (i === 1 ? { ...s, note: 'Three damaged-freight claims in 90 days' } : s)) },
  issues: [['TypeError in shipment.tsx', '12 events', 'now'], ['Timeout calling getRisk', '4 events', '3m'], ['Carrier webhook signature failed', '2 events', '18m'], ['Slow query on refunds', '9 events', '1h']],
  connections: own.connections,
  assistants: own.assistants,
  tray: {
    ...own.tray,
    chats: own.tray.chats.map((c) => (c.id === 'digest' ? { ...c, reply: '42 refunds, $9,310 in total. Damaged in transit 46%, missed delivery window 29%, duplicate charge 17%, other 8%.' } : c)),
  },
  apps: own.apps,
  mcp: own.mcp,
  devices: fleet(['Stockton warehouse', 'Long Beach yard', 'Sacramento hub'], own.customers[0].name, own.people.approver.name),
}

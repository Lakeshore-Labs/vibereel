// Tidewell Energy's data set: a renewable utility and its business accounts, on tidewellenergy.com. Its own app,
// Outages, is built from one request to the Builder and lands on the desktop.
import kit from '../brands/tidewell.json'
import { cast, fleet, make } from './meridian'
import type { DataSet } from './types'

const people = cast(kit.domain, { me: 'Noah Achebe', approver: 'Freya Holm', analyst: 'Samir Haddad', agent: 'Julia Costa', guest: 'Ben Whitaker', engineer: 'Ravi Menon' })
const accounts = [{ name: 'Seaview Hotels', slug: 'seaview-hotels' }, { name: 'Kelp & Co', slug: 'kelp-co' }, { name: 'Portside Mills', slug: 'portside-mills' }, { name: 'Gullwing Marinas', slug: 'gullwing-marinas' }, { name: 'Ridgeway Schools', slug: 'ridgeway-schools' }]
const base = make(kit, people, accounts, ['ella.moreau', 'kai.lindberg'])

export const tidewell: DataSet = {
  ...base,
  own: { ...base.own, app: 'Outages', icon: 'Zap', color: kit.palette.primary, desk: [['Crews', 'HardHat'], ['Meters', 'Gauge'], ['Billing', 'CreditCard'], ['Hiring', 'UserPlus'], ['Assets', 'Package']], card: { count: 7, label: 'open outages' }, role: 'Approver on Outages' },
  refunds: [
    { order: 'o-118', customer: 'Harbor substation', amount: '1,240 homes', risk: 'high', status: 'requested' },
    { order: 'o-117', customer: 'Tidal array 2', amount: '310 homes', risk: 'medium', status: 'requested' },
    { order: 'o-115', customer: 'Portside Mills', amount: '1 site', risk: 'low', status: 'requested' },
  ],
  tray: {
    ...base.tray,
    chats: [
      { id: 'setup', title: 'Set up outage response', who: 'builder', when: 'now', group: 'Today' },
      { id: 'acme', title: 'Outage at Harbor substation', who: 'refunds-desk', when: '4m', group: 'Today' },
      { id: 'globex', title: 'Why did Kelp & Co lose power twice?', who: 'refunds-desk', when: '38m', group: 'Today', ask: 'Why did Kelp & Co lose power twice?', reply: 'Both on feeder 12, after the same breaker tripped. I opened a ticket for the crew.' },
      { id: 'digest', title: 'Weekly outages by cause', who: 'finance-digest', when: 'Mon', group: 'Yesterday', ask: 'Outages by cause last week?', reply: '14 outages: storms 6, equipment 5, planned 3.' },
    ],
    setupAsk: 'When a meter reports an outage, open it, page the on-call field crew, and text every affected customer until the power is back.',
    setupPlan: [
      { primary: 'Reading the request', secondary: 'meters, outages, field crews, customers' },
      { primary: `Checking ${kit.name}'s apps`, secondary: 'no Outages app yet' },
      { primary: 'Planning Outages', secondary: '3 kinds · 6 operations · a page · a workflow' },
    ],
  },
  devices: fleet(['Tidal array 2', 'Harbor substation', 'Control room'], accounts[0].name, people.approver.name),
}

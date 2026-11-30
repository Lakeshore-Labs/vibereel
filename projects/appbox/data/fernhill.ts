// Fernhill Provisions' data set: a food wholesaler and the restaurants it supplies, on fernhillprovisions.com. Its
// teams are Purchasing, Sales and Logistics; its own app is Orders.
import kit from '../brands/fernhill.json'
import { cast, fleet, make } from './meridian'
import type { DataSet } from './types'

const people = cast(kit.domain, { me: 'Rosa Lindgren', approver: 'Theo Marsh', analyst: 'Priya Nair', agent: 'Callum Byrne', guest: 'Ade Okoro', engineer: 'Mina Sato' })
const restaurants = [{ name: 'Olive & Ash Bistro', slug: 'olive-ash' }, { name: 'Copper Pot Cafe', slug: 'copper-pot' }, { name: 'Harvest Table', slug: 'harvest-table' }, { name: 'Saltgrass Kitchen', slug: 'saltgrass' }, { name: 'Linden Bakery', slug: 'linden-bakery' }]
const base = make(kit, people, restaurants, ['june.ward', 'felix.adler'])
// The story's teams, as Fernhill names them.
const team: Record<string, string> = { Finance: 'Purchasing', Support: 'Sales', Engineering: 'Logistics' }
const o = base.organization

export const fernhill: DataSet = {
  ...base,
  own: { ...base.own, app: 'Orders', icon: 'ShoppingBasket', color: kit.palette.primary, desk: [['Suppliers', 'Truck'], ['Routes', 'Map'], ['Invoices', 'ReceiptText'], ['Hiring', 'UserPlus'], ['Catalog', 'BookOpen']], card: { count: 26, label: 'orders for the morning run' }, role: 'Approver on Orders' },
  organization: {
    ...o,
    members: o.members.map((m) => ({ ...m, teams: m.teams.map((t) => team[t] ?? t) })),
    teams: [
      { ...o.teams[0], name: 'Purchasing', about: 'Buys from the farms, approves large orders' },
      { ...o.teams[1], name: 'Sales', about: 'Takes the restaurants’ orders' },
      { ...o.teams[2], name: 'Logistics', about: 'Routes the morning deliveries' },
    ],
    holders: o.holders.map((h) => ({ ...h, name: team[h.name] ?? h.name })),
    nested: { ...o.nested, parent: 'Purchasing', team: 'Buyers', about: 'Approve orders over $2,000', holds: 'approver on Orders' },
    matrices: [o.matrices[0], { on: 'Orders', app: true, roles: ['Buyer', 'Seller', 'Viewer'], kinds: [
      ['Order', [['approveOrder', 'Bu'], ['holdOrder', 'Bu'], ['placeOrder', 'Se'], ['listOrders', 'BuSeVi']]],
      ['Restaurant', [['getCredit', 'Bu'], ['getRestaurant', 'Se']]],
    ] }],
  },
  devices: fleet(['Valley cold store', 'Eastside depot', 'Market kitchen'], restaurants[0].name, people.approver.name),
}

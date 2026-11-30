// Larkspur Health's data set: a clinic network and its patients, on larkspurhealth.com. Its own app is Scheduling;
// its assistant, the Scheduling Desk, books visits and asks before an after-hours one.
import kit from '../brands/larkspur.json'
import { cast, fleet, make } from './meridian'
import type { DataSet } from './types'

const people = cast(kit.domain, { me: 'Amara Osei', approver: 'Hannah Brooks', analyst: 'Diego Ramos', agent: 'Lena Fischer', guest: 'Tomas Rivera', engineer: 'Aiko Mori' })
const patients = [{ name: 'Elena Park', slug: 'elena-park' }, { name: 'Marcus Webb', slug: 'marcus-webb' }, { name: 'Ines Calder', slug: 'ines-calder' }, { name: 'Owen Tate', slug: 'owen-tate' }, { name: 'Ruth Abara', slug: 'ruth-abara' }]
const base = make(kit, people, patients, ['nadia.haddad', 'owen.park'])
const [elena, marcus] = patients

export const larkspur: DataSet = {
  ...base,
  own: {
    app: 'Scheduling', icon: 'CalendarClock', color: kit.palette.primary, desk: [['Patients', 'Users'], ['Labs', 'FlaskConical'], ['Billing', 'CreditCard'], ['Staffing', 'UserPlus'], ['Formulary', 'BookOpen']], card: { count: 18, label: 'waiting for a slot' },
    approval: { op: 'Scheduling · bookVisit', value: 'Thu 18:40', pill: 'in network', done: ['Approved by you. bookVisit → ', 'vis_4471', ', Elena is texted the time.'] },
    ops: ['listVisits', 'find_slots', 'getCoverage', 'bookVisit'],
    role: 'Approver on Scheduling',
  },
  refunds: [
    { order: 'v-2210', customer: elena.name, amount: 'MRI · Harbor', risk: 'high', status: 'requested' },
    { order: 'v-2204', customer: marcus.name, amount: 'Follow-up · Elm St', risk: 'medium', status: 'requested' },
    { order: 'v-2198', customer: 'Ines Calder', amount: 'Physio · Central', risk: 'low', status: 'requested' },
  ],
  assistants: { ...base.assistants, list: base.assistants.list.map((a) => ({ ...a, name: ({ 'refunds-desk': 'Scheduling Desk', 'finance-digest': 'Clinic Digest' } as Record<string, string>)[a.id] ?? a.name })) },
  tray: {
    ...base.tray,
    chats: [
      { id: 'setup', title: 'Set up patient intake', who: 'builder', when: 'now', group: 'Today' },
      { id: 'acme', title: `MRI for ${elena.name}`, who: 'refunds-desk', when: '4m', group: 'Today' },
      { id: 'globex', title: `Why did ${marcus.name} miss his visit?`, who: 'refunds-desk', when: '38m', group: 'Today', ask: `Why did ${marcus.name} miss his visit?`, reply: 'The reminder went to an old number. I updated it from his intake form.' },
      { id: 'digest', title: 'Weekly no-shows by clinic', who: 'finance-digest', when: 'Mon', group: 'Yesterday', ask: 'No-shows by clinic last week?', reply: '23 no-shows: Harbor 9, Elm Street 8, Central 6.' },
    ],
    acmeAsk: `${elena.name} needs her follow-up MRI before Friday's surgery. Book it.`,
    acmeReply: `Thursday 18:40 at Harbor clinic is the only MRI slot before Friday. It is after hours and needs the on-call technician, so I need your approval before I book it.`,
    acmeTools: [
      { icon: 'read', label: 'listVisits', chip: `patient: ${elena.slug} → 0 upcoming`, detailMono: true, detail: [{ text: `GET /visits?patient=${elena.slug} · 140ms` }, { text: '[]' }] },
      { icon: 'run', label: 'Calendar · find_slots', chip: 'MRI before Fri → 1 slot, Thu 18:40', detailMono: true, detail: [{ text: 'Harbor clinic  MRI 2  Thu 18:40  after hours', tone: 'add' }] },
      { icon: 'think', label: 'getCoverage', chip: `${elena.slug} → in network`, detailMono: false, detail: [{ text: 'Prior authorization on file until Nov 30.' }] },
    ],
    acmeArgs: [['patient', `"${elena.slug}"`], ['visit', '"MRI follow-up"'], ['clinic', '"harbor"'], ['slot', '"Thu 18:40"'], ['staff', '"on-call technician"']],
  },
  devices: fleet(['Elm Street clinic', 'Harbor clinic', 'Central lab'], elena.name, people.approver.name),
}

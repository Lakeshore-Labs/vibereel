// The organization's own apps' data: Refunds' queue, Incidents' board, Dunning's failed payments, Hiring's
// pipeline, the Book Catalog and Expenses. People and the first customers come from the data set's cast.
import type { Part, Person, Risk } from './types'

export type QueueStatus = 'needs' | 'approved' | 'issued' | 'declined'
export type QueuedRefund = {
  id: string; customer: string; reason: string; amount: number; risk: Risk; by: string; age: string; status: QueueStatus
  radar: number; signal: string; since: string; ltv: string; refunds90: number; lines: [string, number, number][]; note?: string
}

export const incidentStages = ['Triggered', 'Acknowledged', 'Investigating', 'Identified', 'Monitoring', 'Resolved'] as const
export type IncidentStage = (typeof incidentStages)[number]
export type Sev = 1 | 2 | 3
export type IncidentEvent = { t: string; src: string; text: string; who?: string; quote?: string }
export type Incident = { id: string; sev: Sev; title: string; service: string; stage: IncidentStage; age: string; lead: string; responders: string[]; customers: number; errors: number[]; events: IncidentEvent[] }

export type DunningState = 'retrying' | 'recovered' | 'exhausted'
export type Attempt = 'fail' | 'ok' | 'next' | 'todo'
export type FailedPayment = { customer: string; contact: string; amount: number; card: 'VISA' | 'MC' | 'AMEX'; last4: string; code: string; attempts: Attempt[]; next: string; emails: number; state: DunningState; plan: string }

export const hiringStages = ['Applied', 'Screen', 'Interview', 'Offer', 'Hired'] as const
export type HiringStage = (typeof hiringStages)[number]
export type HiringRole = { id: string; title: string; team: string; where: string; lead: string; open: number }
export type Candidate = { name: string; now: string; source: string; score: number; days: number; stage: HiringStage; role: string; tags?: string[] }

export type CoverStyle = 'block' | 'circle' | 'stripe' | 'serif' | 'grid' | 'arch'
export type BookFormat = 'Hardcover' | 'Paperback' | 'Ebook' | 'Audio'
/** bg, fg, accent: the cover's own colours. */
export type Book = { title: string; author: string; genre: string; format: BookFormat; price: number; stock: [number, number, number]; bg: string; fg: string; accent: string; style: CoverStyle; isbn: string; pages: number; year: number; publisher: string; sold: number[] }

export type ReportStatus = 'pending' | 'approved' | 'rejected' | 'draft' | 'paid'
export type ExpenseCat = 'Flights' | 'Lodging' | 'Meals' | 'Ground' | 'Software' | 'Other'
export type ExpenseLine = { merchant: string; date: string; cat: ExpenseCat; amount: number; flag?: string; noReceipt?: boolean; paper?: string }
export type Report = { id: string; title: string; who: string; team: string; dates: string; status: ReportStatus; mine?: boolean; lines: ExpenseLine[] }

export function appsData(p: Record<Part, Person>, customers: { name: string }[]) {
  const { agent: { name: sam }, guest: { name: leo }, approver: { name: dana }, analyst: { name: grace }, engineer: { name: priya } } = p
  const [acme, globex, initech] = customers.map((c) => c.name)

  // refunds
  const refundQueue: QueuedRefund[] = [
    { id: '48213', customer: acme, reason: 'Damaged in transit', amount: 480, risk: 'medium', by: sam, age: '7m', status: 'needs', radar: 12, signal: 'Three refunds in 90 days', since: '2019', ltv: '$84,200', refunds90: 3, lines: [['Pallet wrap, 20-pack', 4, 60], ['Corner guards, heavy', 6, 30], ['Strapping kit', 1, 60]], note: 'Box arrived crushed, photos attached. Customer wants a refund, not a replacement.' },
    { id: '48207', customer: globex, reason: 'Duplicate charge', amount: 1240, risk: 'high', by: leo, age: '26m', status: 'needs', radar: 71, signal: 'Card changed twice this week', since: '2024', ltv: '$6,950', refunds90: 1, lines: [['Cold-chain sensor', 8, 155]] },
    { id: '48199', customer: initech, reason: 'Late delivery', amount: 95, risk: 'low', by: sam, age: '1h', status: 'needs', radar: 4, signal: 'No refunds in 12 months', since: '2017', ltv: '$212,400', refunds90: 0, lines: [['Express surcharge', 1, 95]] },
    { id: '48188', customer: 'Umbrella Corp', reason: 'Order not received', amount: 2180, risk: 'high', by: leo, age: '2h', status: 'needs', radar: 58, signal: 'Shipping address changed after order', since: '2025', ltv: '$4,180', refunds90: 2, lines: [['Freight crate, XL', 2, 890], ['Liftgate delivery', 1, 400]] },
    { id: '48176', customer: 'Hooli', reason: 'Wrong item shipped', amount: 310, risk: 'medium', by: 'Maya Chen', age: '3h', status: 'needs', radar: 22, signal: 'Two refunds in 90 days', since: '2021', ltv: '$38,900', refunds90: 2, lines: [['Label printer roll', 10, 31]] },
    { id: '48170', customer: 'Stark Industries', reason: 'Cancelled within 24h', amount: 640, risk: 'low', by: sam, age: '5h', status: 'needs', radar: 9, signal: 'Cancelled before dispatch', since: '2018', ltv: '$156,000', refunds90: 0, lines: [['Dock bumper set', 2, 320]] },
    { id: '48166', customer: 'Wayne Enterprises', reason: 'Price adjustment', amount: 1050, risk: 'medium', by: 'Maya Chen', age: '6h', status: 'needs', radar: 18, signal: 'Contract price not applied', since: '2016', ltv: '$498,300', refunds90: 1, lines: [['Quarterly contract true-up', 1, 1050]] },
    { id: '48161', customer: 'Soylent', reason: 'Damaged in transit', amount: 168, risk: 'low', by: leo, age: '8h', status: 'needs', radar: 6, signal: 'First refund', since: '2022', ltv: '$12,640', refunds90: 0, lines: [['Shrink film, 6-pack', 4, 42]] },
    { id: '48158', customer: 'Cyberdyne', reason: 'Service outage credit', amount: 415, risk: 'low', by: sam, age: '1d', status: 'needs', radar: 3, signal: 'SLA credit owed', since: '2020', ltv: '$71,050', refunds90: 0, lines: [['Tracking API, October', 1, 415]] },
    { id: '48151', customer: 'Wonka Industries', reason: 'Wrong item shipped', amount: 260, risk: 'low', by: 'Maya Chen', age: '1d', status: 'approved', radar: 7, signal: 'First refund', since: '2023', ltv: '$9,800', refunds90: 0, lines: [['Thermal labels', 13, 20]] },
    { id: '48143', customer: 'Massive Dynamic', reason: 'Late delivery', amount: 188, risk: 'low', by: leo, age: '1d', status: 'issued', radar: 5, signal: 'No refunds in 12 months', since: '2019', ltv: '$66,300', refunds90: 0, lines: [['Express surcharge', 2, 94]] },
    { id: '48139', customer: 'Tyrell Corp', reason: 'Order not received', amount: 2900, risk: 'high', by: sam, age: '2d', status: 'declined', radar: 84, signal: 'Delivered, signed for at dock 4', since: '2025', ltv: '$3,100', refunds90: 4, lines: [['Freight crate, XL', 3, 890], ['White-glove handling', 1, 230]] },
    { id: '48132', customer: 'Vandelay Industries', reason: 'Duplicate charge', amount: 135, risk: 'low', by: 'Maya Chen', age: '2d', status: 'issued', radar: 2, signal: 'Charged twice by retry', since: '2018', ltv: '$44,700', refunds90: 0, lines: [['Pallet wrap, 20-pack', 1, 135]] },
    { id: '48127', customer: 'Pied Piper', reason: 'Cancelled within 24h', amount: 890, risk: 'medium', by: leo, age: '3d', status: 'issued', radar: 19, signal: 'Two refunds in 90 days', since: '2022', ltv: '$21,560', refunds90: 2, lines: [['Freight crate, XL', 1, 890]] },
    { id: '48118', customer: 'Dunder Mifflin', reason: 'Price adjustment', amount: 72, risk: 'low', by: sam, age: '3d', status: 'issued', radar: 1, signal: 'Contract price not applied', since: '2015', ltv: '$301,900', refunds90: 0, lines: [['Paper stock, carton', 3, 24]] },
    { id: '48104', customer: 'Oscorp', reason: 'Wrong item shipped', amount: 540, risk: 'high', by: 'Maya Chen', age: '4d', status: 'declined', radar: 66, signal: 'Item returned opened and used', since: '2024', ltv: '$5,420', refunds90: 3, lines: [['Dock bumper set', 1, 320], ['Install kit', 1, 220]] },
  ]
  const refundFaces: Record<string, string> = { [sam]: 'bg-violet-600', [leo]: 'bg-sky-700', 'Maya Chen': 'bg-teal-700', [dana]: 'bg-primary' }
  // incidents
  const wave = (base: number, spike: number, at: number) => Array.from({ length: 48 }, (_, i) => +(base + Math.sin(i * 1.7) * base * 0.25 + (i >= at ? spike * Math.min(1, (i - at + 1) / 3) * (i > 40 ? 0.75 : 1) : 0)).toFixed(2))
  const incidentList: Incident[] = [
    { id: 'INC-2291', sev: 1, title: 'Checkout API p99 latency over 4s', service: 'payments-api', stage: 'Investigating', age: '18m', lead: priya, responders: [priya, sam, 'Jonas Berg', 'Ade Bello'], customers: 1284, errors: wave(0.4, 6.2, 30),
      events: [
        { t: '14:02', src: 'Grafana', text: 'Alert firing: checkout p99 > 4,000ms for 3m', quote: 'payments-api · eu-west-1 · 4,812ms' },
        { t: '14:02', src: 'PagerDuty', text: `Paged ${priya}, primary on call` },
        { t: '14:03', src: 'Sentry', text: 'New issue: TimeoutError in charges.create · 2,140 events', quote: 'stripe.charges.create exceeded 3000ms' },
        { t: '14:04', src: 'PagerDuty', text: `Acknowledged by ${priya}`, who: priya },
        { t: '14:05', src: 'Slack', text: 'Channel #inc-2291-checkout opened, 4 responders joined' },
        { t: '14:09', src: 'GitHub', text: 'Deploy payments-api v412 at 13:58 flagged as suspect', quote: 'feat: retry charges on 5xx (#3381)' },
        { t: '14:14', src: 'note', text: 'Retry loop doubles calls to Stripe on slow responses. Rolling back v412.', who: sam },
      ] },
    { id: 'INC-2290', sev: 2, title: 'Tracking webhooks delayed for EU carriers', service: 'tracking-hooks', stage: 'Identified', age: '47m', lead: 'Jonas Berg', responders: ['Jonas Berg', 'Maya Chen'], customers: 312, errors: wave(0.3, 2.4, 18), events: [] },
    { id: 'INC-2288', sev: 2, title: 'Label printing failing at Rotterdam dock 4', service: 'labels', stage: 'Investigating', age: '1h 12m', lead: 'Ade Bello', responders: ['Ade Bello', leo, grace], customers: 46, errors: wave(0.2, 1.8, 12), events: [] },
    { id: 'INC-2287', sev: 3, title: 'Elevated 5xx on /v2/quotes', service: 'quotes', stage: 'Monitoring', age: '2h 05m', lead: 'Maya Chen', responders: ['Maya Chen'], customers: 18, errors: wave(0.5, 1.1, 8), events: [] },
    { id: 'INC-2285', sev: 3, title: 'Stripe webhook retries above baseline', service: 'billing-hooks', stage: 'Monitoring', age: '3h 20m', lead: sam, responders: [sam], customers: 0, errors: wave(0.3, 0.9, 6), events: [] },
    { id: 'INC-2284', sev: 3, title: 'Search index lagging six minutes', service: 'search', stage: 'Acknowledged', age: '3h 41m', lead: leo, responders: [leo], customers: 0, errors: wave(0.2, 0.6, 4), events: [] },
    { id: 'INC-2282', sev: 2, title: 'Driver app sign-in loop on Android 15', service: 'auth', stage: 'Resolved', age: '5h', lead: priya, responders: [priya, 'Jonas Berg'], customers: 220, errors: wave(0.2, 1.2, 10), events: [] },
  ]
  const rotation: [string, string][] = [['Mon', priya], ['Tue', priya], ['Wed', 'Jonas Berg'], ['Thu', 'Jonas Berg'], ['Fri', 'Ade Bello'], ['Sat', 'Ade Bello'], ['Sun', 'Maya Chen']]
  const services: [string, string, number[]][] = [
    ['payments-api', 'down', [2, 2, 3, 2, 2, 3, 2, 9, 10, 9]], ['tracking-hooks', 'degraded', [2, 3, 2, 5, 6, 6, 5, 6, 5, 5]], ['labels', 'degraded', [1, 2, 2, 2, 4, 5, 4, 4, 5, 4]],
    ['quotes', 'ok', [3, 2, 4, 3, 2, 3, 2, 3, 2, 2]], ['driver-app', 'ok', [2, 2, 2, 3, 2, 2, 3, 2, 2, 2]], ['search', 'ok', [1, 2, 1, 2, 2, 1, 2, 1, 2, 1]],
  ]
  const incidentFaces: Record<string, string> = { [priya]: 'bg-teal-700', [sam]: 'bg-violet-600', 'Jonas Berg': 'bg-sky-700', 'Ade Bello': 'bg-amber-700', 'Maya Chen': 'bg-emerald-700', [leo]: 'bg-indigo-700', [grace]: 'bg-rose-700' }
  // dunning
  const failures: FailedPayment[] = [
    { customer: 'Acme Corp', contact: 'ap@acme.com', amount: 4800, card: 'VISA', last4: '4242', code: 'insufficient_funds', attempts: ['fail', 'fail', 'next', 'todo'], next: 'Today 16:00', emails: 2, state: 'retrying', plan: 'Enterprise · annual' },
    { customer: 'Globex', contact: 'finance@globex.com', amount: 2350, card: 'MC', last4: '5100', code: 'expired_card', attempts: ['fail', 'next', 'todo', 'todo'], next: 'Today 18:30', emails: 1, state: 'retrying', plan: 'Business · monthly' },
    { customer: 'Umbrella Corp', contact: 'billing@umbrella.co', amount: 12400, card: 'AMEX', last4: '0005', code: 'do_not_honor', attempts: ['fail', 'fail', 'fail', 'next'], next: 'Tomorrow 09:00', emails: 3, state: 'retrying', plan: 'Enterprise · annual' },
    { customer: 'Hooli', contact: 'payables@hooli.com', amount: 980, card: 'VISA', last4: '1881', code: 'card_declined', attempts: ['fail', 'next', 'todo', 'todo'], next: 'Tomorrow 11:15', emails: 1, state: 'retrying', plan: 'Business · monthly' },
    { customer: 'Soylent', contact: 'ops@soylent.com', amount: 640, card: 'MC', last4: '4444', code: 'authentication_required', attempts: ['fail', 'fail', 'next', 'todo'], next: 'Oct 15 09:00', emails: 2, state: 'retrying', plan: 'Starter · monthly' },
    { customer: 'Initech', contact: 'tps@initech.com', amount: 7200, card: 'VISA', last4: '0341', code: 'insufficient_funds', attempts: ['fail', 'next', 'todo', 'todo'], next: 'Oct 15 14:00', emails: 1, state: 'retrying', plan: 'Enterprise · quarterly' },
    { customer: 'Cyberdyne', contact: 'ar@cyberdyne.io', amount: 3150, card: 'AMEX', last4: '8431', code: 'processing_error', attempts: ['fail', 'fail', 'next', 'todo'], next: 'Oct 15 16:30', emails: 2, state: 'retrying', plan: 'Business · annual' },
    { customer: 'Wonka Industries', contact: 'accounts@wonka.com', amount: 1460, card: 'VISA', last4: '9995', code: 'expired_card', attempts: ['fail', 'fail', 'fail', 'next'], next: 'Oct 16 09:00', emails: 4, state: 'retrying', plan: 'Business · monthly' },
    { customer: 'Pied Piper', contact: 'jared@piedpiper.com', amount: 590, card: 'MC', last4: '2223', code: 'card_declined', attempts: ['fail', 'next', 'todo', 'todo'], next: 'Oct 16 10:00', emails: 1, state: 'retrying', plan: 'Starter · monthly' },
    { customer: 'Massive Dynamic', contact: 'billing@massive.com', amount: 15350, card: 'VISA', last4: '7710', code: 'insufficient_funds', attempts: ['fail', 'fail', 'next', 'todo'], next: 'Oct 16 12:00', emails: 2, state: 'retrying', plan: 'Enterprise · annual' },
    { customer: 'Stark Industries', contact: 'ap@stark.com', amount: 8800, card: 'AMEX', last4: '1007', code: 'insufficient_funds', attempts: ['fail', 'ok', 'todo', 'todo'], next: '—', emails: 1, state: 'recovered', plan: 'Enterprise · annual' },
    { customer: 'Wayne Enterprises', contact: 'finance@wayne.com', amount: 21900, card: 'VISA', last4: '3009', code: 'do_not_honor', attempts: ['fail', 'fail', 'ok', 'todo'], next: '—', emails: 2, state: 'recovered', plan: 'Enterprise · annual' },
    { customer: 'Vandelay Industries', contact: 'art@vandelay.com', amount: 760, card: 'MC', last4: '6011', code: 'expired_card', attempts: ['ok', 'todo', 'todo', 'todo'], next: '—', emails: 0, state: 'recovered', plan: 'Business · monthly' },
    { customer: 'Tyrell Corp', contact: 'ap@tyrell.com', amount: 2640, card: 'VISA', last4: '5556', code: 'card_declined', attempts: ['fail', 'fail', 'fail', 'fail'], next: 'Cancelled', emails: 4, state: 'exhausted', plan: 'Business · annual' },
    { customer: 'Oscorp', contact: 'billing@oscorp.com', amount: 570, card: 'MC', last4: '8210', code: 'do_not_honor', attempts: ['fail', 'fail', 'fail', 'fail'], next: 'Final notice', emails: 4, state: 'exhausted', plan: 'Starter · monthly' },
  ]
  // Recovered per day this month, and what was failing per day.
  const recovered = [2.1, 3.4, 4.2, 1.8, 5.6, 6.1, 3.3, 2.8, 7.4, 4.9, 3.6, 5.2, 8.1]
  const failed = [3.0, 4.1, 5.5, 2.9, 6.2, 7.8, 4.4, 4.0, 8.9, 6.1, 5.0, 6.4, 9.6]
  const codes: [string, number][] = [['insufficient_funds', 44], ['expired_card', 21], ['do_not_honor', 16], ['card_declined', 11], ['authentication_required', 5], ['processing_error', 3]]
  // hiring
  const hiringRoles: HiringRole[] = [
    { id: 'be', title: 'Senior Backend Engineer', team: 'Engineering', where: 'Remote, EU', lead: priya, open: 2 },
    { id: 'ops', title: 'Warehouse Operations Lead', team: 'Operations', where: 'Rotterdam', lead: 'Ade Bello', open: 1 },
    { id: 'fin', title: 'Finance Analyst', team: 'Finance', where: 'London', lead: dana, open: 1 },
    { id: 'des', title: 'Product Designer', team: 'Design', where: 'Remote', lead: grace, open: 1 },
    { id: 'sup', title: 'Customer Support Specialist', team: 'Support', where: 'Lisbon', lead: sam, open: 3 },
    { id: 'sre', title: 'Site Reliability Engineer', team: 'Engineering', where: 'Berlin', lead: 'Jonas Berg', open: 1 },
  ]
  const candidates: Candidate[] = [
    { name: 'Amara Nwosu', now: 'Backend, Monzo', source: 'Referral', score: 4.6, days: 2, stage: 'Interview', role: 'be', tags: ['Go', 'Postgres'] },
    { name: 'Lucas Ferreira', now: 'Staff Eng, Glovo', source: 'LinkedIn', score: 4.2, days: 4, stage: 'Interview', role: 'be', tags: ['Kotlin'] },
    { name: 'Hana Sato', now: 'SWE II, Mercari', source: 'Careers page', score: 3.9, days: 1, stage: 'Interview', role: 'be' },
    { name: 'Tomás Rivera', now: 'Senior Eng, Flexport', source: 'Referral', score: 4.8, days: 3, stage: 'Offer', role: 'be', tags: ['Logistics'] },
    { name: 'Ingrid Olsen', now: 'Backend, Klarna', source: 'Agency', score: 4.4, days: 6, stage: 'Offer', role: 'be' },
    { name: 'Kwame Mensah', now: 'Platform, Bolt', source: 'LinkedIn', score: 4.0, days: 9, stage: 'Hired', role: 'be' },
    { name: 'Zoe Adler', now: 'SWE, Zalando', source: 'LinkedIn', score: 3.6, days: 1, stage: 'Screen', role: 'be' },
    { name: 'Ravi Menon', now: 'Senior SWE, Razorpay', source: 'Careers page', score: 3.8, days: 2, stage: 'Screen', role: 'be', tags: ['Payments'] },
    { name: 'Elena Petrova', now: 'Backend, Wise', source: 'Referral', score: 4.1, days: 3, stage: 'Screen', role: 'be' },
    { name: 'Noah Becker', now: 'Engineer, N26', source: 'Agency', score: 3.4, days: 5, stage: 'Screen', role: 'be' },
    { name: 'Chloé Martin', now: 'Developer, Doctolib', source: 'Careers page', score: 0, days: 0, stage: 'Applied', role: 'be' },
    { name: 'Diego Alvarez', now: 'SWE, Cabify', source: 'LinkedIn', score: 0, days: 1, stage: 'Applied', role: 'be' },
    { name: 'Mei Lin', now: 'Backend, Shopee', source: 'Careers page', score: 0, days: 1, stage: 'Applied', role: 'be' },
    { name: 'Oskar Nilsson', now: 'Engineer, Spotify', source: 'LinkedIn', score: 0, days: 2, stage: 'Applied', role: 'be' },
    { name: 'Fatima Zahra', now: 'SWE, Careem', source: 'Referral', score: 0, days: 3, stage: 'Applied', role: 'be' },
  ]
  // catalog
  const B = (title: string, author: string, genre: string, format: BookFormat, price: number, stock: [number, number, number], bg: string, fg: string, accent: string, style: CoverStyle, n: number): Book => ({
    title, author, genre, format, price, stock, bg, fg, accent, style, isbn: `978-1-${(4021 + n * 37) % 9000 + 1000}-${(n * 7919) % 9000 + 1000}-${n % 10}`, pages: 180 + ((n * 53) % 320), year: 2019 + (n % 7),
    publisher: ['Harbour & Pike', 'Northlight Press', 'Folio Fields', 'Kestrel Books'][n % 4], sold: Array.from({ length: 12 }, (_, i) => 20 + ((n * 13 + i * 29) % 60) + i * 3),
  })
  const books: Book[] = [
    B('The Long Haul', 'Mara Ellison', 'Fiction', 'Hardcover', 26, [142, 38, 61], '#e84e1b', '#fff', '#14181b', 'block', 1),
    B('Salt & Signal', 'Ruth Okonkwo', 'Poetry', 'Paperback', 16, [12, 0, 4], '#14181b', '#f7f5f0', '#e84e1b', 'circle', 2),
    B('Ninety Ports', 'Henrik Vos', 'History', 'Hardcover', 34, [88, 41, 17], '#2f4f46', '#f1e9d8', '#d9b26a', 'serif', 3),
    B('Small Engines', 'Ada Pryce', 'Science', 'Paperback', 19, [210, 96, 75], '#f1e9d8', '#14181b', '#1f5fa8', 'grid', 4),
    B("The Cartographer's Daughter", 'Lena Moraes', 'Fiction', 'Paperback', 18, [6, 2, 0], '#1f3a5f', '#f7f5f0', '#f2b134', 'arch', 5),
    B('Quiet Systems', 'J. T. Arden', 'Business', 'Hardcover', 30, [64, 22, 30], '#d8d3c8', '#14181b', '#14181b', 'stripe', 6),
    B('Field Notes on Weather', 'Iris Calder', 'Science', 'Hardcover', 28, [33, 15, 0], '#7a8b6f', '#fff', '#14181b', 'circle', 7),
    B('A House of Lanterns', 'Yuki Tanabe', 'Fiction', 'Ebook', 12, [999, 999, 999], '#5c1f2e', '#f6d8a8', '#f6d8a8', 'serif', 8),
    B('Margin', 'Coleman Reyes', 'Business', 'Paperback', 22, [0, 0, 0], '#f7f5f0', '#14181b', '#e84e1b', 'block', 9),
    B('The Orchard Year', 'Sofia Lund', 'Nature', 'Hardcover', 32, [51, 27, 12], '#c9d6a3', '#2a3a1a', '#2a3a1a', 'arch', 10),
    B('Night Freight', 'Dev Malhotra', 'Mystery', 'Paperback', 17, [175, 80, 66], '#0b1d2e', '#e6edf3', '#0a7ea4', 'stripe', 11),
    B('Paper Moons', 'Clara Hesse', "Children's", 'Hardcover', 15, [96, 48, 40], '#f2b134', '#14181b', '#fff', 'circle', 12),
    B('Ledger', 'Tom Achebe', 'Business', 'Audio', 21, [999, 999, 999], '#14181b', '#fff', '#7a8b6f', 'grid', 13),
    B('The Glass Coast', 'Nina Albescu', 'Mystery', 'Hardcover', 27, [9, 3, 1], '#9fb8c8', '#0b1d2e', '#fff', 'serif', 14),
    B('Twelve Rivers', 'Owen Marsh', 'History', 'Paperback', 20, [44, 19, 23], '#8a3b2e', '#f7f5f0', '#f7f5f0', 'stripe', 15),
    B('Bright Hollow', 'Pia Lindqvist', 'Fiction', 'Paperback', 17, [120, 54, 39], '#f4c7b8', '#5c1f2e', '#5c1f2e', 'block', 16),
    B('Cold Storage', 'Mira Patel', 'Mystery', 'Ebook', 11, [999, 999, 999], '#e6edf3', '#14181b', '#e84e1b', 'arch', 17),
    B('How Bridges Stand', 'E. Kowalski', 'Science', 'Hardcover', 36, [27, 11, 8], '#3a4045', '#f7f5f0', '#f2b134', 'grid', 18),
  ]
  const genres = ['Fiction', 'Mystery', 'Science', 'Business', 'History', 'Nature', 'Poetry', "Children's"]
  const formats: BookFormat[] = ['Hardcover', 'Paperback', 'Ebook', 'Audio']
  const warehouses = ['Rotterdam', 'Leeds', 'Newark']
  // expenses
  const reports: Report[] = [
    { id: 'EXP-3318', title: 'Rotterdam carrier summit', who: 'Jonas Berg', team: 'Engineering', dates: 'Oct 6 – Oct 9', status: 'pending', lines: [
      { merchant: 'KLM Royal Dutch Airlines', date: 'Oct 6', cat: 'Flights', amount: 684.4 },
      { merchant: 'Hotel New York Rotterdam', date: 'Oct 6', cat: 'Lodging', amount: 912.0, flag: 'Over $250/night cap by $54' },
      { merchant: 'Fenix Food Factory', date: 'Oct 7', cat: 'Meals', amount: 48.6 },
      { merchant: 'Uber', date: 'Oct 7', cat: 'Ground', amount: 23.15 },
      { merchant: 'Restaurant De Matroos', date: 'Oct 7', cat: 'Meals', amount: 312.8, flag: 'Team dinner, 6 guests: list attendees' },
      { merchant: 'RET Metro', date: 'Oct 8', cat: 'Ground', amount: 9.6 },
      { merchant: 'Taxi Rotterdam', date: 'Oct 8', cat: 'Ground', amount: 42.0, noReceipt: true, flag: 'Missing receipt' },
      { merchant: 'Starbucks Centraal', date: 'Oct 9', cat: 'Meals', amount: 11.4 },
      { merchant: 'Schiphol Parking P3', date: 'Oct 9', cat: 'Ground', amount: 96.0 },
      { merchant: 'WeTransfer Pro', date: 'Oct 9', cat: 'Software', amount: 23.0 },
    ] },
    { id: 'EXP-3317', title: 'Q4 customer visits, Leeds', who: grace, team: 'Finance', dates: 'Oct 1 – Oct 3', status: 'pending', lines: [
      { merchant: 'LNER', date: 'Oct 1', cat: 'Ground', amount: 186.5 }, { merchant: 'Malmaison Leeds', date: 'Oct 1', cat: 'Lodging', amount: 398.0 }, { merchant: 'The Ivy Leeds', date: 'Oct 2', cat: 'Meals', amount: 142.3 }, { merchant: 'Pret A Manger', date: 'Oct 3', cat: 'Meals', amount: 14.2 },
    ] },
    { id: 'EXP-3315', title: 'Support offsite, Lisbon', who: sam, team: 'Support', dates: 'Sep 29 – Oct 1', status: 'pending', lines: [
      { merchant: 'TAP Air Portugal', date: 'Sep 29', cat: 'Flights', amount: 412.0 }, { merchant: 'Memmo Alfama', date: 'Sep 29', cat: 'Lodging', amount: 540.0 }, { merchant: 'Time Out Market', date: 'Sep 30', cat: 'Meals', amount: 236.9, flag: 'Alcohol over 30% of bill' }, { merchant: 'Bolt', date: 'Oct 1', cat: 'Ground', amount: 18.7 },
    ] },
    { id: 'EXP-3312', title: 'Figma and Linear seats', who: priya, team: 'Engineering', dates: 'Oct', status: 'pending', lines: [
      { merchant: 'Figma', date: 'Oct 1', cat: 'Software', amount: 450.0 }, { merchant: 'Linear', date: 'Oct 1', cat: 'Software', amount: 320.0 },
    ] },
    { id: 'EXP-3309', title: 'Warehouse safety training', who: 'Ade Bello', team: 'Operations', dates: 'Sep 24', status: 'pending', lines: [
      { merchant: 'Red Cross Training NL', date: 'Sep 24', cat: 'Other', amount: 780.0 }, { merchant: 'Albert Heijn', date: 'Sep 24', cat: 'Meals', amount: 64.3 },
    ] },
    { id: 'EXP-3301', title: 'Freight expo, Munich', who: leo, team: 'Support', dates: 'Sep 16 – Sep 18', status: 'approved', lines: [
      { merchant: 'Lufthansa', date: 'Sep 16', cat: 'Flights', amount: 356.0 }, { merchant: 'Motel One', date: 'Sep 16', cat: 'Lodging', amount: 268.0 }, { merchant: 'Augustiner', date: 'Sep 17', cat: 'Meals', amount: 58.0 },
    ] },
    { id: 'EXP-3320', title: 'Board meeting, London', who: dana, team: 'Finance', dates: 'Oct 10', status: 'draft', mine: true, lines: [
      { merchant: 'Eurostar', date: 'Oct 10', cat: 'Ground', amount: 238.0 }, { merchant: 'Dishoom', date: 'Oct 10', cat: 'Meals', amount: 72.4 },
    ] },
    { id: 'EXP-3296', title: 'Audit prep, Amsterdam', who: dana, team: 'Finance', dates: 'Sep 12', status: 'paid', mine: true, lines: [
      { merchant: 'NS International', date: 'Sep 12', cat: 'Ground', amount: 64.0 }, { merchant: 'Café de Jaren', date: 'Sep 12', cat: 'Meals', amount: 31.5 },
    ] },
    { id: 'EXP-3271', title: 'Stripe Sessions', who: dana, team: 'Finance', dates: 'Aug 26 – Aug 28', status: 'paid', mine: true, lines: [
      { merchant: 'United Airlines', date: 'Aug 26', cat: 'Flights', amount: 1240.0 }, { merchant: 'Hotel Zetta', date: 'Aug 26', cat: 'Lodging', amount: 690.0 },
    ] },
  ]

  return {
    refunds: { queue: refundQueue, faces: refundFaces },
    incidents: { list: incidentList, rotation, services, faces: incidentFaces, onCall: priya },
    dunning: { failures, recovered, failed, codes },
    hiring: { roles: hiringRoles, candidates },
    catalog: { books, genres, formats, warehouses },
    expenses: { reports },
  }
}
export type AppsData = ReturnType<typeof appsData>

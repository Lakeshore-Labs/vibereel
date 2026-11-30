// Juniper Ridge Schools' data set: a school district, its staff on juniperridge.org and its schools.
import kit from '../brands/juniper.json'
import { cast, fleet, make } from './meridian'
import type { DataSet } from './types'

const people = cast(kit.domain, { me: 'Maya Lund', approver: 'Grace Okonkwo', analyst: 'Luis Ortega', agent: 'Hana Ito', guest: 'Sam Doyle', engineer: 'Kiran Rao' })
const schools = [{ name: 'Cedar Elementary', slug: 'cedar' }, { name: 'Ridge Middle', slug: 'ridge-middle' }, { name: 'Juniper High', slug: 'juniper-high' }, { name: 'Pinecrest Elementary', slug: 'pinecrest' }, { name: 'Valley Academy', slug: 'valley' }]
const base = make(kit, people, schools, ['ava.reyes', 'noel.brandt'])

export const juniper: DataSet = { ...base, own: { ...base.own, desk: [['Students', 'GraduationCap'], ['Attendance', 'CalendarCheck'], ['Transport', 'Bus'], ['Hiring', 'UserPlus'], ['Library', 'BookOpen']] }, devices: fleet(['Cedar Elementary', 'Ridge Middle', 'District office'], schools[0].name, people.approver.name) }

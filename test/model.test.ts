import test from 'node:test'
import assert from 'node:assert/strict'
import * as m from '../src/model.ts'

const at = (d: string, more = {}) => ({ ...m.blank(), company: 'X', log: [{ at: d, text: '' }], ...more })

test('depth follows days of silence', () => {
  const z = (d: string) => m.zoneOf(at(d), '2026-03-31')
  assert.deepEqual(['2026-03-31', '2026-03-25', '2026-03-24', '2026-03-17', '2026-03-01', '2026-04-05'].map(z), [0, 0, 1, 2, 3, 0])
})
test('an upcoming date holds it up, a missed one does not', () => {
  assert.equal(m.zoneOf(at('2026-01-01', { nextDate: '2026-03-31' }), '2026-03-31'), 0)
  assert.equal(m.zoneOf(at('2026-01-01', { nextDate: '2026-03-30' }), '2026-03-31'), 3)
})
test('date maths crosses month, leap and DST boundaries', () => {
  assert.equal(m.addDays('2028-02-28', 1), '2028-02-29')
  assert.equal(m.daysBetween('2026-03-01', '2026-04-01'), 31)
})
test('employer guess', () => {
  const g = m.companyFromUrl
  assert.equal(g('https://boards.greenhouse.io/acme-labs/jobs/1'), 'Acme Labs')
  assert.equal(g('jobs.lever.co/figment/123'), 'Figment')
  assert.equal(g('https://careers.monzo.co.uk/x'), 'Monzo')
  assert.equal(g('https://acme.wd5.myworkdayjobs.com/en'), 'Acme')
  assert.equal(g('https://www.linkedin.com/jobs/view/1'), '')
  assert.equal(g('not a url'), '')
})
test('script links never survive', () => {
  assert.equal(m.safeUrl('javascript:alert(1)'), '')
  assert.equal(m.parseApps([{ company: 'A', url: 'javascript:alert(1)' }])[0].url, '')
})
test('import drops junk, repairs ids, rejects other files', () => {
  const r = m.parseApps({ applications: [null, 3, {}, { company: 'A', id: 'a1', stage: 'nope', log: [{ at: '2026-02-31' }] }, { company: 'B', id: 'a1' }] })
  assert.equal(r.length, 2)
  assert.notEqual(r[0].id, r[1].id)
  assert.equal(r[0].stage, 'applied')
  assert.equal(r[0].log[0].at, m.today())
  assert.throws(() => m.parseApps({ hello: 1 }))
})
test('transfer link round trips', async () => {
  const s = m.samples().map((a) => ({ ...a, notes: 'naïve 🛟' }))
  const code = await m.pack(s)
  assert.match(code, /^[\w-]+$/)
  assert.deepEqual(await m.unpack(code), JSON.parse(JSON.stringify(s)))
})
test('merge keeps the newest copy', () => {
  const a = at('2026-01-01', { id: 'a1', updated: 1 })
  assert.equal(m.merge([a], [{ ...a, role: 'new', updated: 2 }])[0].role, 'new')
  assert.equal(m.merge([{ ...a, updated: 3 }], [{ ...a, role: 'old', updated: 2 }])[0].role, '')
})
test('csv escapes quotes and formulas', () => {
  const c = m.toCsv([at('2026-01-01', { company: '=1+1', role: 'a "b"' })])
  assert.match(c, /"'=1\+1","a ""b"""/)
})

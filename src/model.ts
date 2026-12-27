export const STAGES = ['saved', 'applied', 'interview', 'offer'] as const
export type Stage = (typeof STAGES)[number]
export const OUTCOMES = ['accepted', 'rejected', 'withdrew', 'silent'] as const
export type Outcome = (typeof OUTCOMES)[number]

export const STAGE_NAME: Record<Stage, string> = {
  saved: 'To apply', applied: 'Applied', interview: 'Interviewing', offer: 'Offer',
}
export const OUTCOME_NAME: Record<Outcome, string> = {
  accepted: 'Took the job', rejected: 'Turned down', withdrew: 'I withdrew', silent: 'Never replied',
}

/** `to` marks an entry that records reaching a stage. Dates are local YYYY-MM-DD. */
export type LogEntry = { at: string; text: string; to?: Stage }
export type Application = {
  id: string
  company: string
  role: string
  url: string
  place: string
  pay: string
  contact: string
  notes: string
  stage: Stage
  outcome?: Outcome
  nextDate: string
  nextText: string
  log: LogEntry[]
  updated: number
  sample?: boolean
}

export const ZONES = [
  { from: 0, name: 'Fresh', note: 'Under a week' },
  { from: 7, name: 'Going quiet', note: '1 to 2 weeks' },
  { from: 14, name: 'Sinking', note: '2 to 4 weeks' },
  { from: 30, name: 'Deep', note: 'A month or more' },
] as const

const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => iso(new Date())
const isDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
export const addDays = (s: string, n: number) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10)
export const showDate = (s: string) =>
  new Date(s + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(Math.abs(daysBetween(today(), s)) > 300 && { year: 'numeric' }) })

export const lastTouch = (a: Application) => a.log.reduce((m, l) => (l.at > m ? l.at : m), '')

/** Days since anything happened. */
export const quietDays = (a: Application, now = today()) => Math.max(0, daysBetween(lastTouch(a) || now, now))

/** A date still ahead (say, an interview) holds an application at the surface. */
export const isHeld = (a: Application, now = today()) => !!a.nextDate && a.nextDate >= now

export const zoneOf = (a: Application, now = today()) => {
  if (isHeld(a, now)) return 0
  const d = quietDays(a, now)
  return ZONES.reduce((z, zone, i) => (d >= zone.from ? i : z), 0)
}

export const touch = (a: Application, text: string, to?: Stage, at = today()): Application => ({
  ...a, ...(to && { stage: to }), log: [...a.log, { at, text, ...(to && { to }) }],
})

export const reached = (a: Application, s: Stage) =>
  STAGES.indexOf(a.stage) >= STAGES.indexOf(s) || a.log.some((l) => l.to && STAGES.indexOf(l.to) >= STAGES.indexOf(s))

export const newId = () => 'a' + crypto.randomUUID().replaceAll('-', '').slice(0, 14)

export const blank = (): Application => ({
  id: newId(), company: '', role: '', url: '', place: '', pay: '', contact: '', notes: '',
  stage: 'applied', nextDate: '', nextText: '', log: [], updated: 0,
})

export const safeUrl = (u: string) => {
  const t = u.trim()
  if (!t) return ''
  try {
    const p = new URL(/^[a-z][a-z\d+.-]*:/i.test(t) ? t : 'https://' + t)
    return p.protocol === 'https:' || p.protocol === 'http:' ? p.href : ''
  } catch {
    return ''
  }
}

const HOSTED = ['greenhouse.io', 'lever.co', 'ashbyhq.com', 'workable.com', 'smartrecruiters.com']
const BOARDS = ['linkedin', 'indeed', 'glassdoor', 'google', 'ziprecruiter', 'wellfound', 'monster', 'jobstreet', 'kalibrr', 'ycombinator', 'dice']

/** Best guess at an employer from a job link. Empty when the link is a general job board. */
export const companyFromUrl = (u: string) => {
  const safe = safeUrl(u)
  if (!safe) return ''
  const { hostname, pathname } = new URL(safe)
  const host = hostname.replace(/^www\./, '')
  let slug = ''
  if (HOSTED.some((h) => host.endsWith(h))) slug = pathname.split('/')[1] ?? ''
  else if (host.endsWith('myworkdayjobs.com')) slug = host.split('.')[0]
  else {
    const parts = host.split('.')
    if (parts.length < 2) return ''
    const compound = parts.length > 2 && parts.at(-1)!.length === 2 && /^(co|com|org|net|ac)$/.test(parts.at(-2)!)
    slug = parts.at(compound ? -3 : -2) ?? ''
    if (BOARDS.includes(slug)) return ''
  }
  if (/^(jobs?|embed|j)$/.test(slug)) return ''
  try { slug = decodeURIComponent(slug) } catch { /* keep as is */ }
  return slug.replace(/[-_]+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Accepts anything (a backup, a transfer link, old storage) and keeps only valid applications. */
export const parseApps = (raw: unknown): Application[] => {
  const list = Array.isArray(raw) ? raw : (raw as { applications?: unknown } | null)?.applications
  if (!Array.isArray(list)) throw new Error('not a backup')
  const str = (v: unknown) => (typeof v === 'string' ? v.slice(0, 20000) : '')
  const seen = new Set<string>()
  const out: Application[] = []
  for (const x of list) {
    if (!x || typeof x !== 'object' || !str(x.company).trim()) continue
    const stage: Stage = STAGES.includes(x.stage) ? x.stage : 'applied'
    let id = /^a[a-z0-9]{1,40}$/i.test(x.id) ? x.id : newId()
    if (seen.has(id)) id = newId()
    seen.add(id)
    const log: LogEntry[] = (Array.isArray(x.log) ? x.log : [])
      .filter((l: LogEntry) => l && isDate(l.at))
      .map((l: LogEntry) => ({ at: l.at, text: str(l.text), ...(STAGES.includes(l.to as Stage) && { to: l.to }) }))
    out.push({
      id, stage, company: str(x.company), role: str(x.role), url: safeUrl(str(x.url)), place: str(x.place), pay: str(x.pay),
      contact: str(x.contact), notes: str(x.notes), nextText: str(x.nextText), nextDate: isDate(x.nextDate) ? x.nextDate : '',
      log: log.length ? log : [{ at: today(), text: 'Added', to: stage }],
      updated: Number.isFinite(x.updated) ? x.updated : 0,
      ...(OUTCOMES.includes(x.outcome) && { outcome: x.outcome }),
      ...(x.sample === true && { sample: true }),
    })
  }
  return out
}

/** Union by id; whichever copy was edited last wins. */
export const merge = (mine: Application[], theirs: Application[]) => {
  const m = new Map(mine.map((a) => [a.id, a]))
  for (const t of theirs) if (!m.has(t.id) || m.get(t.id)!.updated < t.updated) m.set(t.id, t)
  return [...m.values()]
}

export const toCsv = (apps: Application[]) => {
  // A leading = + - @ would run as a formula when opened in a spreadsheet.
  const q = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""')}"`
  const rows = apps.map((a) => [
    a.company, a.role, a.outcome ? OUTCOME_NAME[a.outcome] : STAGE_NAME[a.stage],
    a.log.find((l) => l.to && l.to !== 'saved')?.at ?? '', lastTouch(a), a.nextDate, a.nextText, a.place, a.pay, a.contact, a.url, a.notes,
  ])
  return [['Company', 'Role', 'Status', 'Applied', 'Last activity', 'Next date', 'Next step', 'Location', 'Pay', 'Contact', 'Link', 'Notes'], ...rows]
    .map((r) => r.map(q).join(',')).join('\r\n')
}

const pipe = async (data: Uint8Array<ArrayBuffer>, t: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(t)).arrayBuffer())

export const pack = async (apps: Application[]) => {
  const z = await pipe(new TextEncoder().encode(JSON.stringify(apps)), new CompressionStream('deflate-raw'))
  let s = ''
  for (const b of z) s += String.fromCharCode(b)
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}
export const unpack = async (code: string) => {
  const bin = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
  const z = await pipe(Uint8Array.from(bin, (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))
  return parseApps(JSON.parse(new TextDecoder().decode(z)))
}

export const samples = (): Application[] => {
  const t = today()
  const mk = (company: string, role: string, stage: Stage, quiet: number, more: Partial<Application> = {}): Application => {
    const log: LogEntry[] = []
    STAGES.slice(stage === 'saved' ? 0 : 1, STAGES.indexOf(stage) + 1).forEach((s, i, all) =>
      log.push({ at: addDays(t, -quiet - (all.length - 1 - i) * 9), text: s === 'saved' ? 'Saved' : s === 'applied' ? 'Applied' : `Moved to ${STAGE_NAME[s]}`, to: s }))
    return { ...blank(), company, role, stage, log, sample: true, updated: Date.now(), ...more }
  }
  return [
    mk('Marlow & Finch', 'Product designer', 'saved', 2, { place: 'Remote', nextDate: addDays(t, 4), nextText: 'Applications close' }),
    mk('Tidepool Press', 'Editorial developer', 'saved', 9, { place: 'Lisbon' }),
    mk('Kestrel Maps', 'Frontend engineer', 'applied', 1, { place: 'Remote', pay: '$92k to $110k' }),
    mk('Oatfield Studio', 'Design engineer', 'applied', 8, { contact: 'Priya, recruiting' }),
    mk('Harbour Health', 'UX engineer', 'applied', 19, { place: 'Glasgow' }),
    mk('Quarry Labs', 'Web developer', 'applied', 41),
    mk('Lantern Transit', 'Senior frontend engineer', 'interview', 3, { nextDate: addDays(t, 2), nextText: 'Portfolio review with the team' }),
    mk('Bramble Audio', 'Interface developer', 'interview', 11, { contact: 'Jonas, hiring manager' }),
    mk('Northwind Kites', 'Creative technologist', 'offer', 1, { pay: '$104k', nextDate: addDays(t, 5), nextText: 'Reply to the offer' }),
    mk('Copperline', 'UI developer', 'applied', 22, { outcome: 'rejected' }),
  ]
}

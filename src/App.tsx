import { useEffect, useMemo, useState, type CSSProperties, type DragEvent } from 'react'
import { Boat, Buoy, Fish, Seabed, Sky, Waves } from './Art.tsx'
import { DataSheet } from './DataSheet.tsx'
import { Editor } from './Editor.tsx'
import {
  blank, daysBetween, isHeld, lastTouch, merge, OUTCOME_NAME, quietDays, reached, samples, showDate, STAGE_NAME, STAGES, today, touch, unpack, zoneOf, ZONES,
  type Application, type Stage,
} from './model.ts'
import { useApps } from './useApps.ts'

type Filter = 'open' | 'closed' | 'all'
const NARROW = '(max-width: 820px)'
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const word = (n: number) => WORDS[n] ?? String(n)
const days = (n: number) => (n === 1 ? '1 day' : `${n} days`)

const nextLabel = (a: Application) => {
  const n = daysBetween(today(), a.nextDate)
  const when = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 0 ? `Was ${showDate(a.nextDate)}` : n < 7 ? `In ${days(n)}` : showDate(a.nextDate)
  return a.nextText ? `${when}: ${a.nextText}` : when
}
const quietLabel = (a: Application) => {
  const q = quietDays(a)
  if (a.stage === 'saved') return q === 0 ? 'Saved today' : `Saved ${days(q)} ago`
  return q === 0 ? 'Active today' : `${days(q)} quiet`
}

export function App() {
  const { apps, commit, toast, setToast, say, backup, markBackup } = useApps()
  const [view, setView] = useState<'sea' | 'list'>('sea')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('open')
  const [edit, setEdit] = useState<Application | null>(null)
  const [data, setData] = useState(false)
  const [lane, setLane] = useState<Stage | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<Stage | null>(null)
  const [narrow, setNarrow] = useState(() => matchMedia(NARROW).matches)
  const [, tick] = useState('')

  useEffect(() => {
    const m = matchMedia(NARROW)
    const f = () => setNarrow(m.matches)
    m.addEventListener('change', f)
    // Coming back the next morning, everything has sunk by a day.
    const wake = () => tick(today())
    document.addEventListener('visibilitychange', wake)
    return () => { m.removeEventListener('change', f); document.removeEventListener('visibilitychange', wake) }
  }, [])

  useEffect(() => {
    const load = async () => {
      if (!location.hash.startsWith('#load=')) return
      const code = location.hash.slice(6)
      history.replaceState(null, '', location.pathname)
      try {
        const found = await unpack(code)
        if (found.length && confirm(`This link holds ${found.length} application${found.length === 1 ? '' : 's'}. Add to this browser?`)) {
          commit((a) => merge(a, found), 'Applications added')
        }
      } catch {
        say('That link is incomplete. Copy it again from your other device.')
      }
    }
    void load()
    addEventListener('hashchange', load)
    return () => removeEventListener('hashchange', load)
  }, [commit, say])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if ((e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key === 'n') { e.preventDefault(); setEdit(blank()) }
      if (e.key === '/') { e.preventDefault(); document.getElementById('search')?.focus() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  const open = useMemo(() => apps.filter((a) => !a.outcome), [apps])
  const q = query.trim().toLowerCase()
  const hit = (a: Application) => !q || [a.company, a.role, a.place, a.contact, a.notes, a.nextText].some((s) => s.toLowerCase().includes(q))
  const shown = open.filter(hit)
  const quiet = open.filter((a) => a.stage !== 'saved' && zoneOf(a) > 0).length
  const hasSamples = apps.some((a) => a.sample)

  const put = (a: Application, message: string) => {
    const saved = { ...a, updated: Date.now(), sample: undefined }
    commit((all) => (all.some((x) => x.id === a.id) ? all.map((x) => (x.id === a.id ? saved : x)) : [...all, saved]), message)
  }
  const move = (a: Application, s: Stage) => {
    if (a.stage !== s) put(touch(a, s === 'applied' ? 'Applied' : `Moved to ${STAGE_NAME[s]}`, s), `${a.company} moved to ${STAGE_NAME[s]}`)
  }

  const headline = !open.length ? (apps.length ? 'All clear on the water' : 'Keep your job search afloat')
    : quiet ? `${word(quiet)} ${quiet === 1 ? 'is' : 'are'} going under` : 'Everything is afloat'
  const sub = !open.length ? (apps.length ? 'Nothing open right now. Add the next one when you send it.' : 'Every application floats here. The longer you hear nothing, the deeper it sinks.')
    : quiet ? 'No word for a week or more. Follow up and it rises back to the surface.' : 'Nothing you sent has been quiet for a week.'

  const card = (a: Application) => {
    const z = zoneOf(a)
    const late = !!a.nextDate && !isHeld(a)
    return (
      <article
        key={a.id} className={`tag ${a.stage}${drag === a.id ? ' dragging' : ''}`} style={{ viewTransitionName: a.id } as CSSProperties}
        draggable={!narrow}
        onDragStart={(e) => { e.dataTransfer.setData('text/plain', a.company); e.dataTransfer.effectAllowed = 'move'; setDrag(a.id) }}
        onDragEnd={() => { setDrag(null); setOver(null) }}
      >
        <button className="open" onClick={() => setEdit(a)}>
          <strong>{a.company}</strong>
          {a.role && <span>{a.role}</span>}
        </button>
        {a.nextDate && <p className={late ? 'flag late' : 'flag'}>{nextLabel(a)}</p>}
        <p className="meta">{narrow && <b>{STAGE_NAME[a.stage]}</b>}<span>{quietLabel(a)}</span></p>
        {a.stage === 'saved'
          ? <button className="lift" onClick={() => move(a, 'applied')}>I applied</button>
          : z > 0 && <button className="lift" onClick={() => put(touch(a, 'Followed up'), `${a.company} is back at the surface`)}>I followed up</button>}
      </article>
    )
  }

  const drop = (s: Stage) => ({
    onDragOver: (e: DragEvent) => { if (drag) { e.preventDefault(); if (over !== s) setOver(s) } },
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      const a = apps.find((x) => x.id === drag)
      setDrag(null); setOver(null)
      if (a) move(a, s)
    },
  })

  const sea = (
    <main className="sea">
      <div className="surface">
        <div className="lanes">
          {STAGES.map((s) => {
            const n = shown.filter((a) => a.stage === s).length
            const inner = <><Buoy stage={s} /><span className="name">{STAGE_NAME[s]}</span><span className="n">{n}</span></>
            return narrow
              ? <button key={s} className={`lane ${s}`} aria-pressed={lane === s} onClick={() => setLane(lane === s ? null : s)}>{inner}</button>
              : <h2 key={s} className={`lane ${s}`} {...drop(s)}>{inner}</h2>
          })}
        </div>
      </div>
      <Waves />
      {ZONES.map((z, i) => {
        const here = shown.filter((a) => zoneOf(a) === i).sort((a, b) => (isHeld(a) ? a.nextDate : '9999').localeCompare(isHeld(b) ? b.nextDate : '9999') || quietDays(a) - quietDays(b) || a.company.localeCompare(b.company))
        const inLane = lane && narrow ? here.filter((a) => a.stage === lane) : here
        return (
          <section key={z.name} className={`zone z${i}${inLane.length ? '' : ' none'}`} aria-label={`${z.name}, ${z.note.toLowerCase()}`}>
            <div className="depth"><b>{z.name}</b><span>{z.note}</span></div>
            {narrow
              ? <div className="cell">{inLane.map(card)}</div>
              : STAGES.map((s) => <div key={s} className={over === s ? 'cell over' : 'cell'} {...drop(s)}>{here.filter((a) => a.stage === s).map(card)}</div>)}
            {i > 0 && <Fish n={i} />}
          </section>
        )
      })}
    </main>
  )

  const rows = apps.filter((a) => hit(a) && (filter === 'all' || (filter === 'open') === !a.outcome))
    .sort((a, b) => Number(!!a.outcome) - Number(!!b.outcome) || lastTouch(b).localeCompare(lastTouch(a)))
  const sent = apps.filter((a) => reached(a, 'applied'))
  const count = (s: Stage) => sent.filter((a) => reached(a, s)).length
  const list = (
    <main className="list">
      {sent.length > 0 && (
        <dl className="tally">
          {([['Sent', sent.length], ['Got an interview', count('interview')], ['Got an offer', count('offer')]] as const).map(([k, n]) => (
            <div key={k}><dt>{k}</dt><dd>{n}</dd><i style={{ width: `${(n / sent.length) * 100}%` }} /></div>
          ))}
        </dl>
      )}
      <div className="pick" role="group" aria-label="Show">
        {(['open', 'closed', 'all'] as const).map((f) => (
          <label key={f}><input type="radio" name="filter" checked={filter === f} onChange={() => setFilter(f)} /><span>{{ open: 'Open', closed: 'Closed', all: 'All' }[f]} {f === 'all' ? apps.length : f === 'open' ? open.length : apps.length - open.length}</span></label>
        ))}
      </div>
      {rows.length === 0 ? <p className="nothing">{q ? `Nothing matches "${query.trim()}".` : 'Nothing here yet.'}</p> : (
        <ul className="rows">
          {rows.map((a) => (
            <li key={a.id}>
              <button onClick={() => setEdit(a)}>
                <span className="who"><strong>{a.company}</strong><span>{a.role}</span></span>
                <span className={`chip ${a.outcome ? 'closed' : a.stage}`}>{a.outcome ? OUTCOME_NAME[a.outcome] : STAGE_NAME[a.stage]}</span>
                <span className="when">{a.outcome ? `Closed ${showDate(lastTouch(a))}` : quietLabel(a)}</span>
                <span className="then">{!a.outcome && a.nextDate ? nextLabel(a) : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )

  const stale = apps.filter((a) => !a.sample).length >= 5 && (!backup || daysBetween(backup, today()) > 14)

  return (
    <div className={apps.length ? 'app' : 'app first'}>
      <header className="sky">
        <Sky />
        <nav aria-label="Main">
          <span className="brand">Afloat</span>
          {apps.length > 0 && (
            <>
              <div className="switch" role="group" aria-label="View">
                <button aria-pressed={view === 'sea'} onClick={() => setView('sea')}>Sea</button>
                <button aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
              </div>
              <input id="search" type="search" placeholder="Search" aria-label="Search applications" value={query} onChange={(e) => setQuery(e.target.value)} />
            </>
          )}
          <button className="plain" onClick={() => setData(true)}>Your data{stale && <em>Back up</em>}</button>
          {apps.length > 0 && <button className="main" aria-label="Add application" onClick={() => setEdit(blank())}>Add<span className="long"> application</span></button>}
        </nav>
        <div className="hero">
          <div>
            <h1>{headline}</h1>
            <p>{sub}</p>
            {!apps.length && (
              <div className="start">
                <button className="main big" onClick={() => setEdit(blank())}>Add your first application</button>
                <button className="plain big" onClick={() => commit(() => samples())}>Look around with examples</button>
              </div>
            )}
            {hasSamples && (
              <p className="sample">Some of these are made-up examples. <button onClick={() => commit((a) => a.filter((x) => !x.sample), 'Examples cleared')}>Clear examples</button></p>
            )}
          </div>
          <Boat />
        </div>
      </header>

      {!apps.length ? (
        <main className="sea intro">
          <Waves />
          {[
            ['Add it when you send it', 'Paste the job link. A company name is enough to start.'],
            ['Silence makes it sink', 'After a week it drifts down. After a month it is in the deep.'],
            ['Follow up and it rises', 'Tap "I followed up" and it comes back to the surface.'],
          ].map(([h, p], i) => <section key={h} className={`zone z${i}`}><div><h2>{h}</h2><p>{p}</p></div><Fish n={i + 1} /></section>)}
        </main>
      ) : view === 'sea' ? (
        <>
          {q && !shown.length && <p className="nomatch" role="status">Nothing open matches "{query.trim()}". Closed ones are in the list.</p>}
          {sea}
        </>
      ) : list}

      <footer className={view === 'list' && apps.length ? 'floor flat' : 'floor'}>
        <Seabed />
        <p>Saved only in this browser. No account, no server, no tracking. <button onClick={() => setData(true)}>Back up or move your data</button></p>
      </footer>

      {edit && (
        <Editor
          key={edit.id} app={edit} isNew={!apps.some((a) => a.id === edit.id)} onClose={() => setEdit(null)}
          onSave={(a) => { const fresh = !apps.some((x) => x.id === a.id); setEdit(null); put(a, `${a.company} ${fresh ? 'added' : 'saved'}`) }}
          onDelete={() => { setEdit(null); commit((all) => all.filter((x) => x.id !== edit.id), `${edit.company} deleted`) }}
        />
      )}
      {data && (
        <DataSheet
          apps={apps} backup={backup} onBackup={markBackup} onClose={() => setData(false)}
          onImport={(found) => { setData(false); commit((a) => merge(a, found), `Restored ${found.length} application${found.length === 1 ? '' : 's'}`) }}
          onErase={() => { setData(false); commit(() => [], 'Everything erased') }}
        />
      )}
      <div className="toasts" role="status">
        {toast && (
          <div key={toast.id} className="toast"><span>{toast.text}</span>
            {toast.undo && <button onClick={toast.undo}>Undo</button>}
            <button onClick={() => setToast(null)}>Dismiss</button>
          </div>
        )}
      </div>
    </div>
  )
}

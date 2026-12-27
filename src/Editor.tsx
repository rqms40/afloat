import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  companyFromUrl, lastTouch, OUTCOME_NAME, OUTCOMES, safeUrl, showDate, STAGE_NAME, STAGES, today, touch, type Application, type Outcome, type Stage,
} from './model.ts'
import { Icon } from './Icons.tsx'

type Props = {
  app: Application
  isNew: boolean
  onSave: (a: Application) => void
  onDelete: () => void
  onClose: () => void
}

export function Editor({ app, isNew, onSave, onDelete, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [d, setD] = useState(app)
  const [when, setWhen] = useState(today())
  const [note, setNote] = useState('')
  const [noteAt, setNoteAt] = useState(today())
  const [urlBad, setUrlBad] = useState(false)
  const guessed = useRef('')
  const set = (p: Partial<Application>) => setD((x) => ({ ...x, ...p }))

  useEffect(() => { ref.current?.showModal() }, [])

  const dirty = note.trim() !== '' || JSON.stringify(d) !== JSON.stringify(app)
  const leave = () => { if (!dirty || confirm('Leave without saving your changes?')) onClose() }

  const setUrl = (url: string) => {
    setUrlBad(false)
    const guess = companyFromUrl(url)
    setD((x) => {
      if (!guess || (x.company && x.company !== guessed.current)) return { ...x, url }
      guessed.current = guess
      return { ...x, url, company: guess }
    })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const url = safeUrl(d.url)
    if (d.url.trim() && !url) {
      setUrlBad(true)
      document.getElementById('f-url')?.focus()
      return
    }
    let next: Application = { ...d, url, company: d.company.trim(), role: d.role.trim() }
    const at = today()
    if (isNew) next = { ...next, log: [{ at: when || at, text: d.stage === 'saved' ? 'Saved' : d.stage === 'applied' ? 'Applied' : `Added at ${STAGE_NAME[d.stage]}`, to: d.stage }] }
    else if (d.stage !== app.stage) next = touch(next, d.stage === 'applied' ? 'Applied' : `Moved to ${STAGE_NAME[d.stage]}`, d.stage)
    if (note.trim()) next = touch(next, note.trim(), undefined, noteAt || at)
    if (d.outcome !== app.outcome) next = touch(next, d.outcome ? OUTCOME_NAME[d.outcome] : 'Reopened')
    onSave(next)
  }

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => { e.preventDefault(); leave() }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) leave() }}
    >
      <form onSubmit={submit}>
        <header>
          <h2 id="sheet-title">{isNew ? 'Add an application' : app.company}</h2>
          <button type="button" className="x" aria-label="Close" onClick={leave}><Icon name="close" /></button>
        </header>

        <div className="body">
          <label htmlFor="f-url">Job link
            <input id="f-url" inputMode="url" autoComplete="off" autoFocus={isNew} value={d.url} placeholder="Paste it and we'll guess the company"
              aria-invalid={urlBad} aria-describedby={urlBad ? 'f-url-e' : undefined} onChange={(e) => setUrl(e.target.value)} />
            {urlBad && <span id="f-url-e" className="error">That doesn't look like a web link. Fix it or clear it to save.</span>}
          </label>
          <div className="two">
            <label htmlFor="f-company">Company
              <input id="f-company" required pattern=".*\S.*" title="Enter a company name" autoComplete="off" value={d.company} onChange={(e) => set({ company: e.target.value })} />
            </label>
            <label htmlFor="f-role">Role
              <input id="f-role" autoComplete="off" value={d.role} onChange={(e) => set({ role: e.target.value })} />
            </label>
          </div>

          <fieldset>
            <legend>Stage</legend>
            <div className="pick">
              {STAGES.map((s: Stage) => (
                <label key={s}><input type="radio" name="stage" checked={!d.outcome && d.stage === s} onChange={() => set({ stage: s, outcome: undefined })} /><span>{STAGE_NAME[s]}</span></label>
              ))}
              {!isNew && <label><input type="radio" name="stage" checked={!!d.outcome} onChange={() => set({ stage: app.stage, outcome: app.outcome ?? 'rejected' })} /><span>Closed</span></label>}
            </div>
            {d.outcome && (
              <div className="pick small" role="group" aria-label="How did it end?">
                {OUTCOMES.map((o: Outcome) => (
                  <label key={o}><input type="radio" name="outcome" checked={d.outcome === o} onChange={() => set({ outcome: o })} /><span>{OUTCOME_NAME[o]}</span></label>
                ))}
              </div>
            )}
          </fieldset>

          {isNew && (
            <label htmlFor="f-when" className="short">{d.stage === 'saved' ? 'Saved on' : d.stage === 'applied' ? 'Applied on' : 'Last heard from them'}
              <input id="f-when" type="date" max={today()} value={when} onChange={(e) => setWhen(e.target.value)} />
            </label>
          )}

          <div className="two next">
            <label htmlFor="f-next">Next date
              <input id="f-next" type="date" value={d.nextDate} onChange={(e) => set({ nextDate: e.target.value })} />
            </label>
            <label htmlFor="f-nexttext">Next step
              <input id="f-nexttext" autoComplete="off" placeholder="Phone screen, deadline…" value={d.nextText} onChange={(e) => set({ nextText: e.target.value })} />
            </label>
          </div>

          <details open={!isNew && !!(d.place || d.pay || d.contact || d.notes)}>
            <summary>Location, pay, contact and notes</summary>
            <div className="two">
              <label htmlFor="f-place">Location<input id="f-place" autoComplete="off" value={d.place} onChange={(e) => set({ place: e.target.value })} /></label>
              <label htmlFor="f-pay">Pay<input id="f-pay" autoComplete="off" value={d.pay} onChange={(e) => set({ pay: e.target.value })} /></label>
            </div>
            <label htmlFor="f-contact">Contact<input id="f-contact" autoComplete="off" value={d.contact} onChange={(e) => set({ contact: e.target.value })} /></label>
            <label htmlFor="f-notes">Notes<textarea id="f-notes" rows={4} value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
          </details>

          {!isNew && (
            <section className="history">
              <h3>History</h3>
              <div className="two log-add">
                <label htmlFor="f-log">Log an update
                  <input id="f-log" autoComplete="off" placeholder="Emailed Sam, they replied…" value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
                <label htmlFor="f-logat">On
                  <input id="f-logat" type="date" max={today()} value={noteAt} onChange={(e) => setNoteAt(e.target.value)} />
                </label>
              </div>
              <ol>
                {d.log.map((l, i) => ({ l, i })).sort((a, b) => b.l.at.localeCompare(a.l.at) || b.i - a.i).map(({ l, i }) => (
                  <li key={i}>
                    <time dateTime={l.at}>{showDate(l.at)}</time><span>{l.text}</span>
                    {d.log.length > 1 && <button type="button" className="quiet" aria-label={`Remove "${l.text}", ${showDate(l.at)}`} onClick={() => set({ log: d.log.filter((_, j) => j !== i) })}>Remove</button>}
                  </li>
                ))}
              </ol>
              <p className="hint">Depth is counted from the latest of these, {showDate(lastTouch(d))}.</p>
            </section>
          )}
        </div>

        <footer>
          {!isNew && <button type="button" className="quiet danger" onClick={onDelete}>Delete</button>}
          {!isNew && safeUrl(d.url) && <a className="quiet" href={safeUrl(d.url)} target="_blank" rel="noreferrer">Open job link</a>}
          <button type="submit" className="main">{isNew ? 'Add application' : 'Save changes'}</button>
        </footer>
      </form>
    </dialog>
  )
}

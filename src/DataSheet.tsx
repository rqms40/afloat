import { useEffect, useRef, useState } from 'react'
import { daysBetween, pack, parseApps, showDate, toCsv, today, type Application } from './model.ts'
import { Icon } from './Icons.tsx'

type Props = {
  apps: Application[]
  backup: string
  onBackup: (d: string) => void
  onImport: (a: Application[]) => void
  onErase: () => void
  onClose: () => void
}

const download = (name: string, type: string, text: string) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

export function DataSheet({ apps, backup, onBackup, onImport, onErase, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [link, setLink] = useState('')
  useEffect(() => { ref.current?.showModal() }, [])

  const restore = async (f?: File) => {
    if (!f) return
    try {
      const found = parseApps(JSON.parse(await f.text()))
      if (found.length) onImport(found)
      else setMsg('That backup has no applications in it.')
    } catch {
      setMsg("That file isn't an Afloat backup. Look for one named afloat-backup, ending in .json.")
    }
  }
  const copy = async () => {
    const url = `${location.origin}${location.pathname}#load=${await pack(apps)}`
    setLink(url)
    try {
      await navigator.clipboard.writeText(url)
      setMsg('Link copied. Open it on your other device.')
    } catch {
      setMsg('Copy the link below and open it on your other device.')
    }
  }
  const age = backup ? daysBetween(backup, today()) : -1

  return (
    <dialog ref={ref} className="sheet" aria-labelledby="data-title" onClose={onClose} onMouseDown={(e) => { if (e.target === e.currentTarget) ref.current?.close() }}>
      <header>
        <h2 id="data-title">Your data</h2>
        <button className="x" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="close" /></button>
      </header>
      <div className="body">
        <p>Your applications are saved in this browser on this device, and nowhere else. Clearing your browsing data erases them, and Safari may clear them after a week without a visit, so keep a backup.</p>
        <div className="act">
          <div><h3>Back up</h3><p>{age < 0 ? "You haven't made a backup here yet." : `Last backup: ${age === 0 ? 'today' : showDate(backup)}.`}</p></div>
          <button className="main" disabled={!apps.length} onClick={() => {
            download(`afloat-backup-${today()}.json`, 'application/json', JSON.stringify({ app: 'afloat', version: 1, applications: apps }, null, 2))
            onBackup(today())
            setMsg('Backup downloaded.')
          }}>Download backup</button>
        </div>
        <div className="act">
          <div><h3>Restore</h3><p>Adds a backup to what's here. If both have the same application, the latest edit is kept.</p></div>
          <button className="plain" onClick={() => file.current?.click()}>Choose file</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = '' }} />
        </div>
        <div className="act">
          <div><h3>Move to another device</h3><p>Makes a link that contains your applications, notes included. Only send it to yourself.</p></div>
          <button className="plain" disabled={!apps.length} onClick={() => void copy()}>Copy link</button>
        </div>
        {link && <input className="link" readOnly value={link} aria-label="Transfer link" onFocus={(e) => e.target.select()} />}
        <div className="act">
          <div><h3>Spreadsheet</h3><p>A CSV for Excel, Numbers or Google Sheets.</p></div>
          <button className="plain" disabled={!apps.length} onClick={() => download(`afloat-${today()}.csv`, 'text/csv', '\ufeff' + toCsv(apps))}>Download CSV</button>
        </div>
        <div className="act">
          <div><h3>Start over</h3><p>Removes everything from this browser.</p></div>
          <button className="quiet danger" disabled={!apps.length} onClick={() => { if (confirm(`Erase all ${apps.length} applications from this browser?`)) onErase() }}>Erase all</button>
        </div>
        <p role="status" className="status">{msg}</p>
      </div>
    </dialog>
  )
}

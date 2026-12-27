import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { parseApps, type Application } from './model.ts'

const KEY = 'afloat.applications'
const BACKUP = 'afloat.lastBackup'

const read = (): Application[] => {
  const raw = localStorage.getItem(KEY)
  if (!raw) return []
  try {
    return parseApps(JSON.parse(raw))
  } catch {
    // Never overwrite data we couldn't read: set it aside first.
    localStorage.setItem(`${KEY}.unreadable.${Date.now()}`, raw)
    return []
  }
}

export type Toast = { id: number; text: string; undo?: () => void }

export function useApps() {
  const [apps, setApps] = useState<Application[]>(() => {
    try { return read() } catch { return [] }
  })
  const [toast, setToast] = useState<Toast | null>(null)
  const [backup, setBackup] = useState(() => {
    try { return localStorage.getItem(BACKUP) ?? '' } catch { return '' }
  })
  const now = useRef(apps)

  const say = useCallback((text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo }), [])

  const show = useCallback((next: Application[]) => {
    now.current = next
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || calm || document.hidden || next.length > 80) return setApps(next)
    // Tags glide to their new depth.
    const t = document.startViewTransition(() => flushSync(() => setApps(next)))
    t.ready.catch(() => {})
    t.finished.catch(() => {})
  }, [])

  const commit = useCallback((change: (a: Application[]) => Application[], message?: string) => {
    const before = now.current
    const write = (next: Application[]) => {
      let saved = true
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { saved = false }
      show(next)
      return saved
    }
    if (!write(change(before))) {
      say("Your browser wouldn't save that. Download a backup before you close this tab.")
    } else if (message) {
      say(message, () => { write(before); setToast(null) })
    }
    navigator.storage?.persist?.().catch(() => {})
  }, [say, show])

  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return
      try { show(read()) } catch { /* storage blocked */ }
      setToast(null) // an undo from before the other tab's change would erase it
    }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [show])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 9000)
    return () => clearTimeout(t)
  }, [toast])

  const markBackup = (d: string) => {
    setBackup(d)
    try { localStorage.setItem(BACKUP, d) } catch { /* storage blocked */ }
  }
  return { apps, commit, toast, setToast, say, backup, markBackup }
}

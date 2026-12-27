import { STAGE_NAME, STAGES, type Stage } from './model.ts'

const PATHS = {
  plus: 'M8 3v10M3 8h10',
  up: 'M8 13V3.500M4 7l4-4 4 4',
  check: 'M3 8.500l3.200 3.200L13 5',
  search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM10.700 10.700 14 14',
  close: 'M4 4l8 8M12 4l-8 8',
  date: 'M2.500 4h11v9.500h-11zM2.500 7h11M5.500 2v3M10.500 2v3',
}
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg className="icon" viewBox="0 0 16 16" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

export const Mark = () => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M2 12h20a10 10 0 0 1-20 0z" /></svg>
)

/** Stage name with how far along it is. */
export const StageTag = ({ stage }: { stage: Stage }) => (
  <span className="stage"><i aria-hidden="true">{STAGES.map((s, i) => <b key={s} className={i <= STAGES.indexOf(stage) ? 'on' : ''} />)}</i>{STAGE_NAME[stage]}</span>
)

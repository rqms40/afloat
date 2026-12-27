import type { Stage } from './model.ts'

/** Boat, sun and birds. Sits on the waterline; the sea is drawn in CSS below it. */
export const Boat = () => (
  <svg className="boat" viewBox="0 0 420 250" aria-hidden="true">
    <g className="bob">
      <path d="M206 24v150" stroke="var(--rope)" strokeWidth="7" strokeLinecap="round" />
      <path d="M216 30c62 26 96 72 104 124H216z" fill="#fff" />
      <path d="M216 30c30 34 44 78 40 124h-40z" fill="#dfe9f2" />
      <path d="M196 48c-46 26-72 62-80 106h80z" fill="#ffd23f" />
      <path d="M196 48c-22 30-32 66-28 106h28z" fill="#f2b21b" />
      <path d="M206 22c14-10 26 6 42-4v18c-16 10-28-6-42 4z" fill="#e5342b" />
      <path d="M70 172h284c-10 44-34 72-66 78H136c-34-6-56-34-66-78z" fill="#e5342b" />
      <path d="M82 206c12 26 30 41 54 44h152c25-5 45-23 57-50-74 20-180 22-263 6z" fill="#b3202a" />
      <path d="M64 164h296v16H64z" fill="#fff" />
      <g fill="#fff"><circle cx="146" cy="200" r="9" /><circle cx="186" cy="203" r="9" /><circle cx="226" cy="203" r="9" /></g>
      <g fill="none" strokeWidth="9"><circle cx="300" cy="200" r="17" stroke="#fff" /><circle cx="300" cy="200" r="17" stroke="#ffd23f" strokeDasharray="13.350" /></g>
    </g>
  </svg>
)

export const Sky = () => (
  <svg className="sky-art" viewBox="0 0 1200 360" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <circle cx="900" cy="250" r="190" fill="var(--sun)" />
    <g fill="var(--cloud)">
      <path d="M560 262c0-26 34-34 46-14 10-30 60-30 68 2 24-14 50 2 48 26H560z" />
      <path d="M1040 150c0-22 28-28 40-12 10-26 52-24 58 4 20-10 42 0 42 22h-140z" />
    </g>
    <g fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round">
      <path d="M590 176q14-16 26 0 12-16 26 0" /><path d="M664 144q10-12 19 0 9-12 19 0" />
    </g>
  </svg>
)

/** One full period per 240 units, so the strip can slide and loop. */
export const Waves = () => (
  <div className="waves" aria-hidden="true">
    {[0, 1].map((i) => (
      <svg key={i} viewBox="0 0 2880 40" preserveAspectRatio="none">
        <path d={'M0 20' + 'q60-30 120 0t120 0'.repeat(12) + 'V40H0z'} />
      </svg>
    ))}
  </div>
)

const TOPS: Record<Stage, [string, string]> = {
  saved: ['#fff', '#e5342b'], applied: ['#ffd23f', '#12323f'], interview: ['#ff7a4d', '#fff'], offer: ['#e5342b', '#ffd23f'],
}
export const Buoy = ({ stage }: { stage: Stage }) => {
  const [a, b] = TOPS[stage]
  return (
    <svg className="buoy" viewBox="0 0 64 84" aria-hidden="true">
      {stage === 'saved' && <path d="M32 26V4M32 5h20l-6 7 6 7H32" fill={b} stroke="var(--rope)" strokeWidth="4" strokeLinejoin="round" />}
      {stage === 'applied' && <path d="M32 26V16M20 4h24L32 18z" fill="var(--rope)" stroke="var(--rope)" strokeWidth="3" strokeLinejoin="round" />}
      {stage === 'interview' && <><path d="M32 26V16" stroke="var(--rope)" strokeWidth="4" /><circle cx="32" cy="10" r="8" fill={b} /></>}
      {stage === 'offer' && <path d="M32 0l4.500 9 10 1.500-7.200 7 1.700 10L32 22.800l-9 4.700 1.700-10-7.200-7 10-1.500z" fill={b} />}
      <path d="M22 26h20l12 40q-22 14-44 0z" fill={a} />
      <path d="M36 26h6l12 40q-6 4-13 5z" fill="#0002" />
      <path d="M17.500 41h29l4 13h-37z" fill={b} />
      <path d="M4 64h56q-3 16-28 18Q7 80 4 64z" fill="#12323f" />
    </svg>
  )
}

export const Seabed = () => (
  <svg className="seabed" viewBox="0 0 1200 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 96q180-50 390-14t420-8 390-4v100H0z" fill="var(--sand-far)" />
    <g fill="none" stroke="#e5342b" strokeWidth="9" strokeLinecap="round"><path d="M150 128V62M150 104q-24-4-24-32M150 94q26-2 26-34M1050 122V46M1050 94q-26-4-26-36M1050 78q24-2 24-30" /></g>
    <g transform="rotate(-14 800 100)"><path d="M730 82h150q-10 44-46 46h-66q-32-6-38-46z" fill="#5b3344" /><path d="M724 74h162v12H724z" fill="#7a4656" /><path d="M800 76V18l34 46" fill="none" stroke="#5b3344" strokeWidth="8" /></g>
    <path d="M0 128q220-34 460-8t420 0 320-6v56H0z" fill="var(--sand)" />
    <path d="M420 120l7 14 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#e5342b" />
  </svg>
)

export const Fish = ({ n }: { n: number }) => (
  <svg className={`fish fish${n}`} viewBox="0 0 90 40" aria-hidden="true">
    <path d="M6 20Q32-6 64 16L84 4q-6 16 0 32L64 24Q32 46 6 20z" fill="currentColor" />
    <circle cx="22" cy="17" r="3" fill="var(--z3)" />
  </svg>
)

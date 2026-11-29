import { useId } from 'react'

/** PELORUS emblem — inline twin of public/pelorus.svg (unique gradient ids per instance). */
export function Emblem({ size = 32 }: { readonly size?: number }) {
  const uid = useId().replace(/:/g, '')
  const bg = `pe-bg-${uid}`
  const brass = `pe-brass-${uid}`
  const steel = `pe-steel-${uid}`
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="PELORUS">
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16305a" />
          <stop offset="1" stopColor="#0a1426" />
        </linearGradient>
        <linearGradient id={brass} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6cf7a" />
          <stop offset="1" stopColor="#b9822b" />
        </linearGradient>
        <linearGradient id={steel} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9f1fb" />
          <stop offset="1" stopColor="#9fb4cf" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#${bg})`} />
      <circle cx="32" cy="32" r="27" fill="none" stroke={`url(#${brass})`} strokeWidth="2" />
      <circle
        cx="32"
        cy="32"
        r="23.6"
        fill="none"
        stroke="#9fb4cf"
        strokeOpacity=".55"
        strokeWidth="2.4"
        strokeDasharray="0.7 3.4189"
        transform="rotate(-90 32 32)"
      />
      <g stroke={`url(#${brass})`} strokeWidth="2.2" strokeLinecap="round">
        <path d="M32 6.5v5M57.5 32h-5M32 57.5v-5M6.5 32h5" />
      </g>
      <g transform="rotate(-38 32 32)">
        <rect x="9" y="30.9" width="46" height="2.2" rx="1.1" fill={`url(#${steel})`} opacity=".85" />
        <rect x="8" y="26.5" width="2.6" height="11" rx="1.1" fill={`url(#${brass})`} />
        <rect x="53.4" y="26.5" width="2.6" height="11" rx="1.1" fill={`url(#${brass})`} />
      </g>
      <path d="M32 14 35 29 32 32 29 29Z" fill={`url(#${brass})`} />
      <path d="M32 50 29 35 32 32 35 35Z" fill="#5d7598" />
      <path d="M50 32 35 35 32 32 35 29Z" fill={`url(#${steel})`} />
      <path d="M14 32 29 29 32 32 29 35Z" fill={`url(#${steel})`} />
      <circle cx="32" cy="32" r="2.6" fill="#0a1426" stroke={`url(#${brass})`} strokeWidth="1.4" />
    </svg>
  )
}

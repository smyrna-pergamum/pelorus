/** Dependency-free SVG charts. All colours come from CSS custom properties. */

function scale(values: readonly number[], w: number, h: number, pad = 4) {
  const max = Math.max(...values, 1)
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0
  return values.map((v, i) => [pad + i * step, h - pad - (v / max) * (h - pad * 2)] as const)
}

export function Sparkline({ values, height = 36, area = true }: { readonly values: readonly number[]; readonly height?: number; readonly area?: boolean }) {
  const w = 120
  const pts = scale(values, w, height)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <svg className="sparkline" viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      {area && last && <path d={`${line} L${last[0]} ${height} L4 ${height} Z`} className="spark-area" />}
      <path d={line} className="spark-line" />
    </svg>
  )
}

interface Series {
  readonly label: string
  readonly values: readonly number[]
  readonly className: string
}

export function AreaChart({ series, labels, height = 180 }: { readonly series: readonly Series[]; readonly labels: readonly string[]; readonly height?: number }) {
  const w = 600
  const all = series.flatMap((s) => s.values)
  const max = Math.max(...all, 1)
  const n = series[0]?.values.length ?? 0
  const x = (i: number) => (n > 1 ? (i / (n - 1)) * w : 0)
  const y = (v: number) => height - 8 - (v / max) * (height - 24)
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" role="img" aria-label={series.map((s) => s.label).join(', ')}>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2={w} y1={height * g} y2={height * g} className="grid-line" />
        ))}
        {series.map((s) => {
          const line = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
          return (
            <g key={s.label} className={s.className}>
              <path d={`${line} L${w} ${height} L0 ${height} Z`} className="area" />
              <path d={line} className="line" />
            </g>
          )
        })}
      </svg>
      <div className="chart-labels">
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </div>
  )
}

export function Gauge({ value, label }: { readonly value: number; readonly label: string }) {
  const pct = Math.max(0, Math.min(100, value)) / 100
  const r = 52
  const c = Math.PI * r
  return (
    <svg className="gauge" viewBox="0 0 128 76" role="img" aria-label={`${label}: ${value}`}>
      <path d="M12 68a52 52 0 0 1 104 0" className="gauge-track" />
      <path d="M12 68a52 52 0 0 1 104 0" className="gauge-fill" strokeDasharray={`${c * pct} ${c}`} />
      <text x="64" y="62" textAnchor="middle" className="gauge-value">
        {value}
      </text>
    </svg>
  )
}

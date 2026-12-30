// Project a continuous height field into a contour landscape. The paths are shared across renders.
const ridge = (x, t) => Math.exp((-x * x) / t)
const paths = Array.from({ length: 58 }, (_, i) => {
  const t = i / 57
  let path = ''
  for (let x = -10; x <= 810; x += 4) {
    const a = x + 125 * t
    const h = 53 * ridge(a - 280, 7000) + 136 * ridge(a - 505, 12500) + 70 * ridge(a - 775, 6600)
    const ripple =
      12 * Math.sin(a * 0.028 + 4 * t) +
      7 * Math.cos(a * 0.046 + 6 * t) +
      3 * Math.sin(a * 0.085 - 4 * t)
    const y = 185 + 95 * t - (h + ripple) * (1 - 0.67 * t) + 16 * Math.sin(x * 0.015 + t * 9)
    path += (path ? 'L' : 'M') + x + ' ' + y.toFixed(1)
  }
  return path
})
export default function Terrain() {
  return (
    <svg className="terrain" aria-hidden="true" viewBox="0 0 800 260" preserveAspectRatio="none">
      <defs>
        <linearGradient id="ink">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset=".42" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".6" />
        </linearGradient>
        <pattern id="grain" width="21" height="21" patternUnits="userSpaceOnUse">
          <circle r=".85" cx="2" cy="2" fill="currentColor" opacity=".26" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grain)" />
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="url(#ink)"
          strokeWidth=".95"
          opacity={0.85 - 0.011 * i}
          fill="none"
        />
      ))}
      {[
        [290, 70],
        [651, 98],
        [720, 34],
        [390, 140],
        [181, 130],
      ].map(([x, y]) => (
        <path
          key={x}
          d={'M' + (x - 4) + ' ' + y + 'h8m-4 -4v8'}
          stroke="currentColor"
          opacity=".65"
        />
      ))}
    </svg>
  )
}

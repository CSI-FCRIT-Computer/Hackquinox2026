// Coastal road-trip route on the Leonida map, in image pixels (2619 × 3649).
// Ambrosia → south on Route 35 → Hamlet → Route 1A to the Keys → east-coast causeways → Vice City.

export const MAP_IMAGE = {
  width: 2619,
  height: 3649,
  ocean: '#32ADBC',
  // Resting view: the island and all its outlying keys, trimming only the poster's empty outer ocean.
  home: { x: 110, y: 180, w: 2380, h: 3250 },
  low: { avif: '/map/leonida-1400.avif', webp: '/map/leonida-1400.webp', jpg: '/map/leonida-1400.jpg', width: 1400 },
  high: { avif: '/map/leonida-2619.avif', webp: '/map/leonida-2619.webp', width: 2619 },
}

const WAYPOINTS = [
  [1463, 1328], // Ambrosia
  [1444, 1571],
  [1437, 1852],
  [1609, 2170],
  [1635, 2432],
  [1601, 2694],
  [1534, 3086], // Leonida Keys (Key Lento)
  [1702, 2881],
  [1814, 2619],
  [1927, 2357],
  [1871, 2095],
  [1758, 1908], // Vice City
]

// Waypoint index where each timeline region sits on the route.
export const STOP_INDEX = { ambrosia: 0, 'leonida-keys': 6, 'vice-city': 11 }

// Catmull-Rom → cubic Bézier for a smooth road line through every waypoint.
function smoothPath(points) {
  let d = `M ${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`
  }
  return d
}

const cumulative = WAYPOINTS.reduce((acc, p, i) => {
  if (i === 0) return [0]
  const q = WAYPOINTS[i - 1]
  return [...acc, acc[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])]
}, [])
const total = cumulative[cumulative.length - 1]

export const ROUTE_PATH = smoothPath(WAYPOINTS)

// 0..1 progress along the route for a region id.
export function routeRatio(regionId) {
  const idx = STOP_INDEX[regionId]
  return idx === undefined ? 0 : cumulative[idx] / total
}

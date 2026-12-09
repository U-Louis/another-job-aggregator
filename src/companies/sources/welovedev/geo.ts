type Box = {
  latMin: number
  latMax: number
  lngMin: number
  lngMax: number
}

const NORMANDY: Box = {
  latMin: 48.3,
  latMax: 49.95,
  lngMin: -1.95,
  lngMax: 1.45,
}

/** Metropolitan France split so Belgium and Britain fall outside the rectangles. */
const FRANCE: Box[] = [
  { latMin: 42.3, latMax: 51.1, lngMin: -5.5, lngMax: 3.4 },
  { latMin: 42.3, latMax: 49.6, lngMin: 2.2, lngMax: 8.3 },
  { latMin: 41.3, latMax: 43.1, lngMin: 8.5, lngMax: 9.6 },
]

function inBox(lat: number, lng: number, box: Box): boolean {
  return (
    lat >= box.latMin &&
    lat <= box.latMax &&
    lng >= box.lngMin &&
    lng <= box.lngMax
  )
}

export function welovedevLocation(
  points: { lat: number; lng: number }[],
): string {
  if (points.some((point) => inBox(point.lat, point.lng, NORMANDY))) {
    return "Normandie, France"
  }
  if (points.some((point) => FRANCE.some((box) => inBox(point.lat, point.lng, box)))) {
    return "France"
  }
  if (points.length > 0) {
    return "other"
  }
  return ""
}

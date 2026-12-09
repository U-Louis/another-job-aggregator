import { foldPlace, hasPhrase } from "./place.ts"
import type { Interest, Lane, Sighting } from "./types.ts"

function hasDepartmentCode(location: string, codes: string[]): boolean {
  return codes.some((code) => {
    if (new RegExp(`\\(${code}\\)`).test(location)) {
      return true
    }
    return new RegExp(
      `(?<![\\p{L}\\p{N}])${code}(?![\\p{L}\\p{N}])`,
      "u",
    ).test(location)
  })
}

function mentionsEure(location: string): boolean {
  const folded = foldPlace(location).replace(/eure et loir\w*/g, " ")
  return hasPhrase(folded, "eure")
}

export function isNormandy(location: string, interest: Interest): boolean {
  if (hasDepartmentCode(location, interest.departments)) {
    return true
  }
  if (
    hasPhrase(location, "normandie") ||
    hasPhrase(location, "normandy")
  ) {
    return true
  }
  for (const name of interest.departmentNames) {
    if (foldPlace(name) === "eure") {
      if (mentionsEure(location)) {
        return true
      }
      continue
    }
    if (hasPhrase(location, name)) {
      return true
    }
  }
  return interest.cities.some((city) => hasPhrase(location, city))
}

export function isFrance(location: string): boolean {
  if (hasPhrase(location, "france") || hasPhrase(location, "french")) {
    return true
  }
  return hasPhrase(location, "fr")
}

export function remoteIncludesFrance(remote: string): boolean {
  return hasPhrase(remote, "france") || hasPhrase(remote, "french")
}

export function sightingLane(sighting: Sighting, interest: Interest): Lane {
  if (isNormandy(sighting.location, interest)) {
    return "normandy"
  }
  if (isFrance(sighting.location) || remoteIncludesFrance(sighting.remote)) {
    return "remote-fr"
  }
  return "out"
}

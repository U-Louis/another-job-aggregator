/** Lowercase, strip accents, turn punctuation into spaces. */
export function foldPlace(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ")
}

export function hasPhrase(haystack: string, phrase: string): boolean {
  const foldedPhrase = foldPlace(phrase)
  if (foldedPhrase.length === 0) {
    return false
  }
  return ` ${foldPlace(haystack)} `.includes(` ${foldedPhrase} `)
}

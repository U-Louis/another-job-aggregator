const MULTI_LABEL_SUFFIXES = new Set([
  "ac.uk",
  "asso.fr",
  "co.jp",
  "co.nz",
  "co.uk",
  "co.za",
  "com.ar",
  "com.au",
  "com.br",
  "com.fr",
  "com.mx",
  "com.tr",
  "github.io",
  "gouv.fr",
  "gov.uk",
  "me.uk",
  "ne.jp",
  "net.au",
  "nom.fr",
  "or.jp",
  "org.au",
  "org.nz",
  "org.uk",
])

function hostnameOf(input: string): string | undefined {
  const trimmed = input.trim().toLowerCase()
  if (trimmed.length === 0 || /\s/.test(trimmed)) {
    return undefined
  }

  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
    const hostname = new URL(withScheme).hostname
    return hostname.length > 0 ? hostname : undefined
  } catch {
    return undefined
  }
}

/** Registrable domain: lowercase, no www, no path. `jobs.acme.fr` → `acme.fr`. */
export function registrableDomain(input: string): string | undefined {
  const hostname = hostnameOf(input)
  if (hostname === undefined) {
    return undefined
  }

  let host = hostname.replace(/\.$/, "")
  if (host.startsWith("www.")) {
    host = host.slice(4)
  }

  if (!host.includes(".") || host.includes(" ")) {
    return undefined
  }

  const labels = host.split(".").filter((label) => label.length > 0)
  if (labels.length < 2) {
    return undefined
  }

  const suffix = labels.slice(-2).join(".")
  if (MULTI_LABEL_SUFFIXES.has(suffix)) {
    if (labels.length < 3) {
      return undefined
    }
    return labels.slice(-3).join(".")
  }

  return labels.slice(-2).join(".")
}

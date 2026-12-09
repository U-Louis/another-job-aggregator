const TECH_ALIASES: Record<string, string> = {
  js: "javascript",
  javascript: "javascript",
  nextjs: "next",
  nodejs: "node",
  nuxtjs: "nuxt",
  php8: "php",
  reactjs: "react",
  ts: "typescript",
  typescript: "typescript",
  vuejs: "vue",
  vue3: "vue",
}

export function normalizeTech(raw: string): string {
  const compact = raw.trim().toLowerCase().replace(/\s+/g, " ")
  if (compact.length === 0) {
    return ""
  }
  const alias = TECH_ALIASES[compact] ?? TECH_ALIASES[compact.replace(/\./g, "")]
  return alias ?? compact
}

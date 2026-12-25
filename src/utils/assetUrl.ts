/**
 * Resolves a public/ asset path safely under both localhost dev (`/`)
 * and GitHub Pages subpaths (`/typingmaster/`).
 */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path
  return `${normalizedBase}${normalizedPath}`
}

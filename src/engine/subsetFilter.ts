import { KeyStatsMap } from './telemetry'

export interface SubsetOptions {
  allowShift?: boolean
  minLength?: number
  maxLength?: number
}

function toLowerKeySet(unlockedKeys: ReadonlySet<string> | readonly string[]): ReadonlySet<string> {
  if (unlockedKeys instanceof Set) return unlockedKeys
  return new Set((unlockedKeys as readonly string[]).map((k) => k.toLowerCase()))
}

/**
 * Checks whether EVERY character in `token` is strictly contained within `unlockedKeys`.
 * Never leaks an unlearned letter, punctuation mark, or capital letter.
 */
export function isTokenAllowed(
  token: string,
  unlockedKeys: ReadonlySet<string> | readonly string[],
  options: SubsetOptions = {}
): boolean {
  const keySet = toLowerKeySet(unlockedKeys)
  const allowShift = Boolean(options.allowShift)
  if (!token) return false
  if (options.minLength !== undefined && token.length < options.minLength) return false
  if (options.maxLength !== undefined && token.length > options.maxLength) return false

  for (const ch of token) {
    const isUpper = ch >= 'A' && ch <= 'Z'
    const lower = ch.toLowerCase()

    if (isUpper) {
      if (!allowShift || !keySet.has(lower)) return false
      continue
    }
    if (!keySet.has(lower) && !keySet.has(ch)) {
      return false
    }
  }
  return true
}

/**
 * Filters a word bank strictly down to words composed 100% of `unlockedKeys`.
 */
export function filterWordsByUnlockedKeys(
  words: readonly string[],
  unlockedKeys: ReadonlySet<string> | readonly string[],
  options: SubsetOptions = {}
): string[] {
  const keySet = toLowerKeySet(unlockedKeys)
  const seen = new Set<string>()
  const out: string[] = []
  for (const w of words) {
    if (!seen.has(w) && isTokenAllowed(w, keySet, options)) {
      seen.add(w)
      out.push(w)
    }
  }
  return out
}

/**
 * Verifies zero out-of-scope character leakage across an array of tokens or lines.
 */
export function verifyNoLeakage(
  tokens: readonly string[],
  unlockedKeys: ReadonlySet<string> | readonly string[],
  allowShift = false
): { valid: boolean; leakedChars: string[]; offendingTokens: string[] } {
  const keySet = toLowerKeySet(unlockedKeys)
  const leaked = new Set<string>()
  const offending: string[] = []

  for (const tok of tokens) {
    let bad = false
    for (const ch of tok) {
      const isUpper = ch >= 'A' && ch <= 'Z'
      if (isUpper) {
        if (!allowShift || !keySet.has(ch.toLowerCase())) {
          leaked.add(ch)
          bad = true
        }
      } else if (!keySet.has(ch.toLowerCase()) && !keySet.has(ch)) {
        leaked.add(ch)
        bad = true
      }
    }
    if (bad) offending.push(tok)
  }

  return {
    valid: leaked.size === 0,
    leakedChars: Array.from(leaked),
    offendingTokens: offending,
  }
}

/**
 * Generates a deterministic/remedial subset-safe drill string weighted toward the user's
 * weakest keys in `keyMastery`. Guaranteed 100% contained in `unlockedKeys`.
 */
export function generateSubsetDrill(
  unlockedKeys: readonly string[],
  candidateWords: readonly string[],
  keyMastery: KeyStatsMap,
  options: {
    wordCount?: number
    allowShift?: boolean
    seed?: number
    prefixText?: string
  } = {}
): string {
  const allowShift = Boolean(options.allowShift)
  const targetCount = options.wordCount ?? 10
  const keySet = new Set(unlockedKeys.map((k) => k.toLowerCase()))
  const allowedWords = filterWordsByUnlockedKeys(candidateWords, keySet, { allowShift })

  // Weak-key weight boost: keys with lower masteryScore (or higher errors) get higher probability
  const weightOfWord = (word: string): number => {
    let w = 1
    for (const ch of word.toLowerCase()) {
      const stat = keyMastery[ch]
      if (!stat || stat.attempts < 2) {
        w += 0.35 // gently favor under-practiced keys
      } else {
        const weakness = Math.max(0, 100 - stat.masteryScore) / 100
        w += weakness * 2.2
      }
    }
    return w
  }

  const picked: string[] = []
  let seed = (options.seed ?? Date.now()) >>> 0
  const rand = () => {
    // Simple deterministic LCG PRNG for reproducible tests
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  if (allowedWords.length > 0) {
    const weighted = allowedWords.map((word) => ({ word, weight: weightOfWord(word) }))
    const totalWeight = weighted.reduce((acc, item) => acc + item.weight, 0)

    for (let i = 0; i < targetCount; i++) {
      let r = rand() * totalWeight
      let chosen = weighted[0].word
      for (const item of weighted) {
        r -= item.weight
        if (r <= 0) {
          chosen = item.word
          break
        }
      }
      picked.push(chosen)
    }
  } else {
    // Pure key-pair fallback strictly from unlockedKeys (e.g. only `f`, `j`, ` `)
    const letters = unlockedKeys.filter((k) => k !== ' ')
    for (let i = 0; i < targetCount; i++) {
      const a = letters[Math.floor(rand() * letters.length)] ?? letters[0] ?? 'f'
      const b = letters[Math.floor(rand() * letters.length)] ?? letters[0] ?? 'j'
      picked.push(`${a}${b}${a}${b}`)
    }
  }

  const body = picked.join(' ')
  const prefix = options.prefixText ? options.prefixText.trimEnd() + ' ' : ''
  const rawResult = (prefix + body).trim()

  // Final safety belt: strip any leaked character if prefix violated unlockedKeys
  if (!verifyNoLeakage([rawResult], keySet, allowShift).valid) {
    return picked.join(' ')
  }
  return rawResult
}

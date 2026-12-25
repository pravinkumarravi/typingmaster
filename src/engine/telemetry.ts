export interface KeyStat {
  key: string
  attempts: number
  errors: number
  totalLatencyMs: number
  avgLatencyMs: number
  masteryScore: number // 0..100
}

export type KeyStatsMap = Record<string, KeyStat>

/**
 * Updates per-key mastery telemetry with bounded latency (prevents AFK pauses skewing avg).
 */
export function recordKeyTelemetry(
  map: KeyStatsMap,
  rawKey: string,
  latencyMs: number,
  correct: boolean
): KeyStatsMap {
  const key = rawKey.toLowerCase()
  const prev: KeyStat = map[key] ?? {
    key,
    attempts: 0,
    errors: 0,
    totalLatencyMs: 0,
    avgLatencyMs: 0,
    masteryScore: 50,
  }

  const clampedLatency = Math.min(2000, Math.max(40, Math.round(latencyMs)))
  const attempts = prev.attempts + 1
  const errors = prev.errors + (correct ? 0 : 1)
  const totalLatencyMs = prev.totalLatencyMs + clampedLatency
  const avgLatencyMs = Math.round(totalLatencyMs / attempts)

  // Weighted mastery: 75% accuracy + 25% speed smoothness (<= 180ms = full speed credit)
  const accuracyRatio = (attempts - errors) / attempts
  const speedRatio = Math.max(0, Math.min(1, (680 - avgLatencyMs) / 500))
  const masteryScore = Math.round(Math.max(0, Math.min(100, (accuracyRatio * 0.75 + speedRatio * 0.25) * 100)))

  return {
    ...map,
    [key]: {
      key,
      attempts,
      errors,
      totalLatencyMs,
      avgLatencyMs,
      masteryScore,
    },
  }
}

export function computeWpmMetrics(
  totalKeystrokes: number,
  correctChars: number,
  mistakes: number,
  durationSec: number
): { rawWpm: number; netWpm: number; accuracy: number } {
  const minutes = Math.max(1 / 60, durationSec / 60)
  const rawWpm = Math.round((totalKeystrokes / 5) / minutes)
  const netWpm = Math.max(0, Math.round((correctChars / 5) / minutes))
  const accuracy =
    totalKeystrokes > 0
      ? Math.max(0, Math.round(((totalKeystrokes - mistakes) / totalKeystrokes) * 100))
      : 100
  return { rawWpm, netWpm, accuracy }
}

export function getWeakestKeys(
  map: KeyStatsMap,
  unlockedKeys: readonly string[],
  limit = 6
): KeyStat[] {
  const allowed = new Set(unlockedKeys.map((k) => k.toLowerCase()))
  return Object.values(map)
    .filter((s) => s.key !== ' ' && s.attempts > 0 && allowed.has(s.key))
    .sort((a, b) => a.masteryScore - b.masteryScore || b.errors - a.errors)
    .slice(0, limit)
}

export function getMasteryColor(stat: KeyStat | undefined, isDark: boolean): string {
  if (!stat || stat.attempts === 0) {
    return isDark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.12)'
  }
  if (stat.masteryScore >= 85) return '#10B981' // Strong emerald
  if (stat.masteryScore >= 68) return '#38BDF8' // Solid sky
  if (stat.masteryScore >= 48) return '#F59E0B' // Needs work amber
  return '#EF4444' // Weak rose/red
}

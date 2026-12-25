import React, { useMemo } from 'react'
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react'
import { CURRICULUM_STAGES, WORD_BANK } from '../curriculum'
import { filterWordsByUnlockedKeys, generateSubsetDrill, verifyNoLeakage } from '../engine/subsetFilter'
import { getMasteryColor, getWeakestKeys } from '../engine/telemetry'
import { KEYBOARD_ROWS } from '../data/keyboardMap'
import { useTypingStore } from '../store/useTypingStore'

export const KeyboardHeatmap: React.FC = () => {
  const theme = useTypingStore((s) => s.theme)
  const keyStats = useTypingStore((s) => s.keyStats)
  const activeLessonId = useTypingStore((s) => s.activeLessonId)
  const stage = useMemo(
    () => CURRICULUM_STAGES.find((s) => s.id === activeLessonId) ?? CURRICULUM_STAGES[0],
    [activeLessonId]
  )

  const weakest = useMemo(
    () => getWeakestKeys(keyStats, stage.unlockedKeys, 6),
    [keyStats, stage.unlockedKeys]
  )

  // Live automated proof verifying zero character leakage!
  const proofs = useMemo(() => {
    const s1Partial = ['f', 'j', ' ']
    const s1Home = CURRICULUM_STAGES[0].unlockedKeys
    const s2Partial = [...s1Home, 'e', 'i']
    const s3Partial = [...CURRICULUM_STAGES[1].unlockedKeys, 'c', 'v']

    const check = (label: string, keys: string[], pool: string[]) => {
      const sample = filterWordsByUnlockedKeys(pool, keys, { allowShift: false })
      const generated = generateSubsetDrill(keys, pool, keyStats, { wordCount: 14, seed: 42, allowShift: false })
      const v = verifyNoLeakage([...sample, generated], keys, false)
      return { label, valid: v.valid, leaked: v.leakedChars.length, allowedCount: sample.length }
    }

    return [
      check('S1 Partial (f, j)', s1Partial, WORD_BANK.homeRow),
      check('S1 Home Row', s1Home, WORD_BANK.homeRow),
      check('S2 Partial (Home + e,i)', s2Partial, WORD_BANK.general),
      check('S3 Partial (Top + c,v)', s3Partial, WORD_BANK.general),
    ]
  }, [keyStats])

  return (
    <div className="space-y-3">
      {/* Compact Visual Heatmap */}
      <div className="space-y-1">
        {KEYBOARD_ROWS.slice(1, 4).map((row, rIdx) => (
          <div key={rIdx} className="flex items-center justify-center gap-1">
            {row.map((k) => {
              const id = k.key.toLowerCase()
              const stat = keyStats[id]
              const bg = getMasteryColor(stat, theme === 'dark')
              const isLetter = k.label.length === 1
              return (
                <div
                  key={k.code}
                  title={
                    stat
                      ? `${k.label}: ${stat.masteryScore}% mastery · ${stat.attempts} tries · ${stat.errors} errs · ${stat.avgLatencyMs}ms avg`
                      : `${k.label}: no data yet`
                  }
                  style={{ backgroundColor: bg }}
                  className={`h-7 flex items-center justify-center rounded-md font-mono text-[10px] font-bold border border-white/10 transition ${
                    isLetter ? 'w-7' : 'px-1.5 text-[9px] opacity-40'
                  } ${stat && stat.attempts > 0 ? 'text-white' : 'text-[var(--text-muted)]'}`}
                >
                  {k.label}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Weakest Keys List */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-bold text-[var(--text-muted)]">Weakest keys:</span>
        {weakest.length === 0 ? (
          <span className="text-[var(--text-muted)]">Type a drill to build telemetry!</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {weakest.map((st) => (
              <span
                key={st.key}
                className="rounded-md bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 font-mono font-bold text-rose-500"
              >
                {st.key.toUpperCase()} {st.masteryScore}%
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Subset Filter Verification Proof */}
      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-2.5 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-500">
          <ShieldCheck className="h-3.5 w-3.5" />
          Strict Subset-Filter Verification (0 Leakage Proof)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {proofs.map((p) => (
            <div
              key={p.label}
              className="flex items-center justify-between gap-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1 text-[10px]"
            >
              <span className="font-semibold truncate">{p.label}</span>
              <span className={`inline-flex items-center gap-0.5 font-mono font-bold shrink-0 ${p.valid ? 'text-emerald-500' : 'text-rose-500'}`}>
                {p.valid ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                {p.valid ? `${p.allowedCount}w` : `${p.leaked} leak`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

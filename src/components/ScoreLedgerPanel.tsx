import React from 'react'
import { CheckCircle2, Compass, Lock, Sparkles, Trophy } from 'lucide-react'
import { LESSONS } from '../data/lessons'
import { useTypingStore } from '../store/useTypingStore'
import { KeyboardHeatmap } from './KeyboardHeatmap'

export const ScoreLedgerPanel: React.FC = () => {
  const totalPoints = useTypingStore((s) => s.totalPoints)
  const lessonProgress = useTypingStore((s) => s.lessonProgress)
  const unlockedLessonIds = useTypingStore((s) => s.unlockedLessonIds)
  const selectLesson = useTypingStore((s) => s.selectLesson)
  const unlockUpToStage = useTypingStore((s) => s.unlockUpToStage)

  const maxPossible = LESSONS.reduce(
    (acc, l) => acc + l.goal.theoryPoints + l.goal.goalPoints + l.goal.bonusPoints,
    0
  )
  const pct = Math.min(100, Math.round((totalPoints / maxPossible) * 100))

  return (
    <div className="h-full min-h-0 p-3 sm:p-4 grid lg:grid-cols-12 gap-3.5 overflow-hidden">
      {/* Left: Per-Key Mastery Heatmap + Zero-Leakage Proof */}
      <div className="lg:col-span-7 studio-card rounded-2xl p-4 flex flex-col justify-between gap-2 min-h-0">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold leading-tight">
                Per-Key Mastery Heatmap &amp; Subset Verification
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Green = mastered · Amber/Red = weak keys automatically boosted in drills
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-lg font-extrabold text-amber-500">
              {totalPoints} <span className="text-[10px] text-[var(--text-muted)]">/ {maxPossible} pts</span>
            </div>
          </div>
        </div>

        <div className="h-2 rounded-full bg-slate-500/15 overflow-hidden shrink-0">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-emerald-500 to-amber-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex-1 min-h-0 flex flex-col justify-center">
          <KeyboardHeatmap />
        </div>
      </div>

      {/* Right: 6 Curriculum Stages + Placement Jump */}
      <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
        <div className="studio-card rounded-2xl p-4 flex-1 min-h-0 flex flex-col">
          <h3 className="font-display text-sm font-bold mb-2 shrink-0">
            All 7 PDF Chapters (Complete All Steps @ 4★ to Unlock)
          </h3>
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-1.5">
            {LESSONS.map((l) => {
              const p = lessonProgress[l.id]
              const unlocked = unlockedLessonIds.includes(l.id)
              const mastered = (p?.bestStars ?? 0) >= 4
              const maxL = l.goal.theoryPoints + l.goal.goalPoints + l.goal.bonusPoints

              return (
                <button
                  key={l.id}
                  onClick={() => selectLesson(l.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs border transition ${
                    mastered
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : unlocked
                      ? 'border-[var(--border-subtle)] hover:border-sky-500/50 bg-[var(--bg-subtle)]'
                      : 'border-[var(--border-subtle)] opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {mastered ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                    ) : unlocked ? (
                      <span className="font-mono font-bold text-sky-500 w-3.5 text-center">{l.id}</span>
                    ) : (
                      <Lock className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
                    )}
                    <span className="font-bold truncate">{l.badge}</span>
                  </div>
                  <div className="flex items-center gap-2.5 font-mono text-[10px] shrink-0">
                    <span className="text-[var(--text-muted)]">
                      {l.unlockedKeys.length}k · {l.goal.minWpm}w/{l.goal.bonusAccuracy}%
                    </span>
                    <span className={p?.pointsEarned ? 'text-emerald-500 font-bold' : 'text-[var(--text-muted)]'}>
                      {p?.pointsEarned ?? 0}/{maxL}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Placement Unlock Shortcut for Experienced Typists */}
        <div className="studio-card rounded-2xl p-3.5 shrink-0 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Compass className="h-4 w-4 text-violet-500" />
            <span>Placement Shortcut (Skip Already Mastered Rows)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[2, 3, 4, 5, 6, 7].map((st) => (
              <button
                key={st}
                onClick={() => unlockUpToStage(st)}
                className="inline-flex items-center gap-1 rounded-lg studio-elevated hover:border-violet-500/60 px-2.5 py-1 text-[10px] font-bold transition"
              >
                <Sparkles className="h-2.5 w-2.5 text-violet-500" />
                Unlock S{st}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

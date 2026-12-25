import React from 'react'
import gsap from 'gsap'
import { Check, Lock, Play, Sparkles, Star, X } from 'lucide-react'
import { LESSONS } from '../data/lessons'
import { useTypingStore } from '../store/useTypingStore'

export const LessonSidebar: React.FC = () => {
  const activeLessonId = useTypingStore((s) => s.activeLessonId)
  const unlockedLessonIds = useTypingStore((s) => s.unlockedLessonIds)
  const lessonProgress = useTypingStore((s) => s.lessonProgress)
  const totalPoints = useTypingStore((s) => s.totalPoints)
  const lockNotice = useTypingStore((s) => s.lockNotice)
  const workspaceTab = useTypingStore((s) => s.workspaceTab)

  const selectLesson = useTypingStore((s) => s.selectLesson)
  const dismissLockNotice = useTypingStore((s) => s.dismissLockNotice)
  const setWorkspaceTab = useTypingStore((s) => s.setWorkspaceTab)

  const maxPoints = LESSONS.reduce(
    (acc, l) => acc + l.goal.theoryPoints + l.goal.goalPoints + l.goal.bonusPoints,
    0
  )

  const handleSelect = (lessonId: number, el: HTMLButtonElement | null) => {
    const ok = selectLesson(lessonId)
    if (!ok && el) {
      gsap.fromTo(
        el,
        { x: -5 },
        { x: 0, duration: 0.3, ease: 'elastic.out(2.2, 0.25)', overwrite: 'auto' }
      )
    }
  }

  return (
    <aside className="hidden lg:flex w-[228px] xl:w-[252px] shrink-0 flex-col justify-between bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] p-3 overflow-hidden">
      {/* Compact Vertical Duolingo Lesson Path (fits all 7 levels in 100vh!) */}
      <div className="flex flex-col min-h-0 flex-1">
        <div className="px-2 pb-2 flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            Learning Path
          </span>
          <span className="text-[10px] font-mono font-bold text-emerald-500">
            {unlockedLessonIds.length}/{LESSONS.length}
          </span>
        </div>

        <nav
          className="relative flex-1 flex flex-col justify-between py-1"
          aria-label="Lesson progression path"
        >
          {/* Vertical subtle connecting spine */}
          <div className="absolute left-[23px] top-4 bottom-4 w-[2px] bg-[var(--border-subtle)] pointer-events-none" />

          {LESSONS.map((lesson) => {
            const isUnlocked = unlockedLessonIds.includes(lesson.id)
            const isActive = lesson.id === activeLessonId && workspaceTab !== 'ledger'
            const prog = lessonProgress[lesson.id]
            const isDone = (prog?.bestStars ?? 0) >= 4
            const maxL = lesson.goal.theoryPoints + lesson.goal.goalPoints + lesson.goal.bonusPoints

            return (
              <button
                key={lesson.id}
                onClick={(e) => handleSelect(lesson.id, e.currentTarget)}
                className={`relative z-10 flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition ${
                  isActive
                    ? 'bg-sky-500/12 ring-1 ring-sky-500/40'
                    : isUnlocked
                    ? 'hover:bg-[var(--bg-elevated)]/70'
                    : 'opacity-55 hover:opacity-80'
                }`}
              >
                {/* Round Duolingo Path Node */}
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold border-2 transition ${
                    isDone
                      ? 'bg-emerald-500 border-emerald-400 text-white shadow-sm'
                      : isActive
                      ? 'bg-sky-500 border-sky-300 text-white shadow-sm ring-2 ring-sky-500/30'
                      : isUnlocked
                      ? 'bg-[var(--bg-elevated)] border-sky-500/50 text-sky-500'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-muted)]'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-4 w-4 stroke-[3]" />
                  ) : isUnlocked ? (
                    isActive ? (
                      <Play className="h-3 w-3 fill-current ml-0.5" />
                    ) : (
                      lesson.id
                    )
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold truncate text-[var(--text-primary)]">
                      {lesson.badge}
                    </span>
                    <span className={`font-mono text-[10px] shrink-0 ${prog?.pointsEarned ? 'text-emerald-500 font-bold' : 'text-[var(--text-muted)]'}`}>
                      {prog?.pointsEarned ?? 0}/{maxL}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                    <span className="truncate">
                      {lesson.goal.minWpm}+ WPM · {lesson.goal.minAccuracy}%
                    </span>
                    {prog?.bestStars ? (
                      <span className="inline-flex items-center shrink-0 ml-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-2.5 w-2.5 ${
                              s <= prog.bestStars ? 'text-amber-400 fill-amber-400' : 'text-slate-400/25'
                            }`}
                          />
                        ))}
                      </span>
                    ) : null}
                  </div>
                </div>
              </button>
            )
          })}
        </nav>

        {/* Inline Lock Notice (Zero Popups!) */}
        {lockNotice && (
          <div className="mt-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 text-[10px] leading-snug font-semibold text-amber-600 dark:text-amber-300 flex items-start gap-1.5">
            <Lock className="h-3 w-3 shrink-0 mt-0.5" />
            <span className="flex-1">{lockNotice}</span>
            <button onClick={dismissLockNotice} aria-label="Dismiss notice">
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Total Score Card */}
      <button
        onClick={() => setWorkspaceTab('ledger')}
        className={`mt-2 w-full rounded-xl p-2.5 text-left border transition shrink-0 ${
          workspaceTab === 'ledger'
            ? 'bg-amber-500/15 border-amber-500/50'
            : 'studio-elevated hover:border-[var(--border-strong)]'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-bold mb-1">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Total Score
          </span>
          <span className="font-mono text-amber-500">
            {totalPoints} pts
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-500/20 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 via-emerald-500 to-amber-500 transition-all duration-500"
            style={{ width: `${Math.min(100, Math.round((totalPoints / maxPoints) * 100))}%` }}
          />
        </div>
      </button>
    </aside>
  )
}

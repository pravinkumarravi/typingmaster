import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ArrowRight, CheckCircle2, RotateCcw, Star, Target } from 'lucide-react'
import { DrillResult, Lesson } from '../types/typing'
import { CheckmarkLottie } from './CheckmarkLottie'

interface CompletionOverlayProps {
  lesson: Lesson
  result: DrillResult
  nextActionLabel: string
  onProceed: () => void
  onRetry: () => void
}

export const CompletionOverlay: React.FC<CompletionOverlayProps> = ({
  lesson,
  result,
  nextActionLabel,
  onProceed,
  onRetry,
}) => {
  const screenRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (screenRef.current) {
      gsap.fromTo(
        screenRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.28, ease: 'power2.out' }
      )
    }
    if (contentRef.current) {
      gsap.fromTo(
        contentRef.current,
        { opacity: 0, scale: 0.92, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.44, ease: 'back.out(1.5)' }
      )
      const stars = contentRef.current.querySelectorAll('.overlay-star')
      gsap.fromTo(
        stars,
        { scale: 0, rotate: -30, opacity: 0 },
        {
          scale: 1,
          rotate: 0,
          opacity: 1,
          duration: 0.46,
          stagger: 0.08,
          delay: 0.2,
          ease: 'back.out(2.2)',
        }
      )
    }
  }, [])

  return (
    <div
      ref={screenRef}
      className="fixed inset-0 z-50 w-screen h-screen flex items-center justify-center bg-[var(--bg-page)] px-6 py-4 select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Lesson Complete"
    >
      {/* Subtle celebratory ambient glow */}
      <div
        className={`pointer-events-none absolute inset-0 ${
          result.stars >= 4
            ? 'bg-[radial-gradient(circle_at_50%_38%,rgba(16,185,129,0.20)_0%,transparent_58%)]'
            : 'bg-[radial-gradient(circle_at_50%_38%,rgba(56,189,248,0.16)_0%,transparent_58%)]'
        }`}
      />

      <div
        ref={contentRef}
        className="relative z-10 w-full max-w-2xl flex flex-col items-center text-center"
      >
        {/* Hero Full-Screen Checkmark Lottie Animation */}
        <div className="mb-1 flex items-center justify-center">
          <CheckmarkLottie size={156} />
        </div>

        {/* Animated 5-Star Rating */}
        <div className="flex items-center gap-2 mb-2.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`overlay-star h-8 w-8 sm:h-9 sm:w-9 ${
                n <= result.stars
                  ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]'
                  : 'text-slate-500/25'
              }`}
            />
          ))}
        </div>

        <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
          {result.newlyUnlockedLessonId
            ? `Level ${result.newlyUnlockedLessonId} Unlocked!`
            : result.stars >= 4
            ? 'Lesson Mastered!'
            : 'Nice Try!'}
        </h2>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2 max-w-md">
          {result.newlyUnlockedLessonId
            ? `Awesome 4★+ mastery! Stage ${result.newlyUnlockedLessonId} is now unlocked.`
            : result.stars >= 4
            ? `Great rhythm and focus on ${lesson.badge}. Keep that home-row form!`
            : `Reach ${lesson.goal.minWpm}+ WPM & ${lesson.goal.bonusAccuracy}%+ accuracy for 4★ to unlock the next stage.`}
        </p>

        {/* Clean Stats Strip */}
        <div className="mt-5 w-full max-w-xl grid grid-cols-3 gap-3">
          <div className="studio-card rounded-2xl py-3 px-3">
            <div className={`font-mono text-2xl sm:text-3xl font-extrabold ${result.wpm >= lesson.goal.minWpm ? 'text-emerald-500' : 'text-amber-500'}`}>
              {result.wpm}
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1 mt-0.5">
              {result.wpm >= lesson.goal.minWpm ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Target className="h-3.5 w-3.5 text-amber-500" />}
              WPM
            </div>
          </div>

          <div className="studio-card rounded-2xl py-3 px-3">
            <div className={`font-mono text-2xl sm:text-3xl font-extrabold ${result.accuracy >= lesson.goal.minAccuracy ? 'text-emerald-500' : 'text-amber-500'}`}>
              {result.accuracy}%
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1 mt-0.5">
              {result.accuracy >= lesson.goal.minAccuracy ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Target className="h-3.5 w-3.5 text-amber-500" />}
              Accuracy
            </div>
          </div>

          <div className="studio-card rounded-2xl py-3 px-3">
            <div className="font-mono text-2xl sm:text-3xl font-extrabold text-amber-500">
              {result.pointsAwarded.total > 0 ? `+${result.pointsAwarded.total}` : `${result.stars}★`}
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mt-0.5">
              {result.pointsAwarded.total > 0 ? 'Points' : 'Stars'}
            </div>
          </div>
        </div>

        {/* Hands-Free Primary Actions */}
        <div className="mt-6 w-full max-w-md flex flex-wrap items-center justify-center gap-3">
          {result.stars >= 4 && (
            <button
              onClick={onRetry}
              className="btn-3d inline-flex items-center gap-2 rounded-2xl studio-card px-6 py-3.5 text-sm font-bold text-[var(--text-primary)]"
            >
              <RotateCcw className="h-4 w-4" />
              Retry
              <kbd className="rounded bg-black/15 dark:bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">
                R
              </kbd>
            </button>
          )}

          <button
            onClick={onProceed}
            className={`btn-3d flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-sm sm:text-base font-extrabold text-white ${
              result.stars >= 4 ? 'bg-emerald-500' : 'bg-sky-500'
            }`}
          >
            {result.stars < 4 && <RotateCcw className="h-4 w-4" />}
            <span>{nextActionLabel}</span>
            <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
              SPACE
            </kbd>
            {result.stars >= 4 && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>

        <p className="mt-4 text-xs text-[var(--text-muted)]">
          Press <strong>Space</strong> or <strong>Enter</strong> to continue · <strong>R</strong> to retry
        </p>
      </div>
    </div>
  )
}

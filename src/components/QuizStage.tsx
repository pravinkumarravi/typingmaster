import React, { useEffect, useState } from 'react'
import { Sparkles, XCircle } from 'lucide-react'
import { useTypingStore } from '../store/useTypingStore'
import { Lesson } from '../types/typing'
import { playKeyClick, playSuccessChime } from '../utils/sound'
import { CheckmarkLottie } from './CheckmarkLottie'

interface QuizStageProps {
  lesson: Lesson
  onProceedNext?: () => void
}

export const QuizStage: React.FC<QuizStageProps> = ({ lesson, onProceedNext }) => {
  const theme = useTypingStore((s) => s.theme)
  const soundEnabled = useTypingStore((s) => s.soundEnabled)
  const progress = useTypingStore((s) => s.lessonProgress[lesson.id])
  const passTheoryQuiz = useTypingStore((s) => s.passTheoryQuiz)

  const [selectedOption, setSelectedOption] = useState<number | null>(
    progress?.theoryQuizPassed ? lesson.quiz.correctIndex : null
  )
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(
    progress?.theoryQuizPassed ? 'correct' : null
  )

  useEffect(() => {
    setSelectedOption(progress?.theoryQuizPassed ? lesson.quiz.correctIndex : null)
    setFeedback(progress?.theoryQuizPassed ? 'correct' : null)
  }, [lesson.id, lesson.quiz.correctIndex, progress?.theoryQuizPassed])

  const handleSelect = (idx: number) => {
    setSelectedOption(idx)
    if (idx === lesson.quiz.correctIndex) {
      setFeedback('correct')
      passTheoryQuiz(lesson.id)
      if (soundEnabled) playSuccessChime(false)
    } else {
      setFeedback('wrong')
      if (soundEnabled) playKeyClick(false)
    }
  }

  // Hands-free keyboard controls: 1-4 picks option, SPACE/ENTER proceeds once right!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (feedback === 'correct' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault()
        onProceedNext?.()
        return
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1
        if (idx < lesson.quiz.options.length) {
          e.preventDefault()
          handleSelect(idx)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback, lesson.id, lesson.quiz.options.length, onProceedNext])

  return (
    <div className="h-full min-h-0 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl studio-card rounded-3xl p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 text-violet-500 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
            Level {lesson.id} · Quick Theory Check
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-500 px-3 py-1 text-xs font-mono font-bold">
            <Sparkles className="h-3.5 w-3.5" />
            {progress?.theoryQuizPassed
              ? `Earned (+${lesson.goal.theoryPoints} pts)`
              : `+${lesson.goal.theoryPoints} pts`}
          </span>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-[var(--text-primary)]">
          {lesson.quiz.question}
        </h2>

        <div className="grid sm:grid-cols-2 gap-3">
          {lesson.quiz.options.map((opt, idx) => {
            const isSelected = selectedOption === idx
            const isCorrectOpt = idx === lesson.quiz.correctIndex
            const showGood = feedback === 'correct' && isCorrectOpt
            const showBad = feedback === 'wrong' && isSelected

            return (
              <button
                key={opt}
                onClick={() => handleSelect(idx)}
                className={`btn-3d rounded-2xl border-2 px-4 py-4 text-left font-bold text-sm sm:text-base flex items-center gap-3 transition ${
                  showGood
                    ? 'bg-emerald-500 border-emerald-400 text-white'
                    : showBad
                    ? 'bg-rose-500/15 border-rose-500 text-rose-500'
                    : theme === 'dark'
                    ? 'bg-white/5 border-white/10 hover:border-sky-400/60 text-slate-100'
                    : 'bg-white border-slate-200 hover:border-sky-500 text-slate-800'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-mono font-extrabold ${
                    showGood
                      ? 'bg-black/20 text-white'
                      : showBad
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-500/15 text-[var(--text-muted)]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="leading-tight">{opt}</span>
              </button>
            )
          })}
        </div>

        {/* Inline Feedback Strip */}
        <div
          className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold flex items-start gap-2.5 min-h-[52px] transition ${
            feedback === 'correct'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
              : feedback === 'wrong'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
          }`}
        >
          {feedback === 'correct' ? (
            <div className="flex flex-1 items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckmarkLottie size={48} />
                <span>
                  <strong>Correct!</strong> {lesson.quiz.explanation}
                </span>
              </div>
              {onProceedNext && (
                <button
                  onClick={onProceedNext}
                  className="btn-3d shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 text-white px-3.5 py-2 text-xs font-extrabold"
                >
                  Practice
                  <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[9px]">SPACE</kbd>
                </button>
              )}
            </div>
          ) : feedback === 'wrong' ? (
            <>
              <XCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-500" />
              <span>Not quite right—think back to the hand placement video and try again.</span>
            </>
          ) : (
            <span>Press keys <strong>1–4</strong> (or click) to answer—keep your hands on the keyboard!</span>
          )}
        </div>
      </div>
    </div>
  )
}

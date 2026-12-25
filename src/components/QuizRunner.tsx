import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, EyeOff, FileText, Flame, SearchCheck, Zap } from 'lucide-react'
import { getSpotMistakeItems, getStageById, WORD_BANK } from '../curriculum'
import { generateSubsetDrill } from '../engine/subsetFilter'
import { computeWpmMetrics } from '../engine/telemetry'
import { FINGER_META, findKeyForChar } from '../data/keyboardMap'
import { useTypingStore } from '../store/useTypingStore'
import { Lesson, QuizGateKind } from '../types/typing'
import { playKeyClick, playSuccessChime } from '../utils/sound'
import { CheckmarkLottie } from './CheckmarkLottie'

interface QuizRunnerProps {
  lesson: Lesson
  onProceedNext?: () => void
}

const GATES: { id: QuizGateKind; label: string; icon: typeof Zap }[] = [
  { id: 'sprint', label: '1. Accuracy Sprint', icon: Zap },
  { id: 'blind', label: '2. Blind Recall', icon: EyeOff },
  { id: 'spot', label: '3. Spot Mistake', icon: SearchCheck },
  { id: 'endurance', label: '4. Endurance', icon: FileText },
]

export const QuizRunner: React.FC<QuizRunnerProps> = ({ lesson, onProceedNext }) => {
  const soundEnabled = useTypingStore((s) => s.soundEnabled)
  const keyStats = useTypingStore((s) => s.keyStats)
  const progress = useTypingStore((s) => s.lessonProgress[lesson.id])
  const markQuizGatePassed = useTypingStore((s) => s.markQuizGatePassed)
  const recordKeyPress = useTypingStore((s) => s.recordKeyPress)

  const stage = useMemo(() => getStageById(lesson.id), [lesson.id])
  const spotItems = useMemo(() => getSpotMistakeItems(lesson.id), [lesson.id])

  const [activeGate, setActiveGate] = useState<QuizGateKind>('sprint')
  const [seed, setSeed] = useState(101)

  // Shared typing quiz state for sprint / blind / endurance
  const targetText = useMemo(() => {
    if (activeGate === 'sprint') {
      const pool =
        stage.id === 1
          ? WORD_BANK.homeRow
          : stage.id === 4
          ? [...WORD_BANK.general, ...WORD_BANK.tierB]
          : WORD_BANK.general
      return generateSubsetDrill(stage.unlockedKeys, pool, keyStats, {
        wordCount: stage.id === 1 ? 6 : 7,
        allowShift: stage.allowShift,
        seed,
      })
    }
    if (activeGate === 'blind') {
      return stage.blindPhrase
    }
    if (activeGate === 'endurance') {
      return stage.endurancePassage
    }
    return ''
  }, [activeGate, stage, keyStats, seed])

  const [typedIdx, setTypedIdx] = useState(0)
  const [errors, setErrors] = useState(0)
  const [totalKeys, setTotalKeys] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [startMs, setStartMs] = useState<number | null>(null)
  const [lastKeyMs, setLastKeyMs] = useState<number | null>(null)
  const [doneResult, setDoneResult] = useState<{
    passed: boolean
    rawWpm: number
    netWpm: number
    accuracy: number
    longestStreak: number
    message: string
  } | null>(null)
  const [hint, setHint] = useState<string | null>(null)

  // Spot-the-mistake state
  const [spotIdx, setSpotIdx] = useState(0)
  const [spotSelected, setSpotSelected] = useState<number | null>(null)
  const [spotFeedback, setSpotFeedback] = useState<'correct' | 'wrong' | null>(null)

  const completeAtRef = useRef(0)
  const gatesPassed = progress?.quizGates ?? {}
  const passedCount = GATES.filter((g) => gatesPassed[g.id]).length

  const resetTyping = () => {
    setTypedIdx(0)
    setErrors(0)
    setTotalKeys(0)
    setStreak(0)
    setBestStreak(0)
    setStartMs(null)
    setLastKeyMs(null)
    setDoneResult(null)
    setHint(null)
  }

  useEffect(() => {
    resetTyping()
    setSpotIdx(0)
    setSpotSelected(null)
    setSpotFeedback(null)
  }, [lesson.id, activeGate, seed])

  const advanceGate = () => {
    const idx = GATES.findIndex((g) => g.id === activeGate)
    if (idx < GATES.length - 1) {
      setActiveGate(GATES[idx + 1].id)
    } else {
      onProceedNext?.()
    }
  }

  const handleSpotPick = (idx: number) => {
    const cur = spotItems[spotIdx]
    setSpotSelected(idx)
    if (idx === cur.correctIndex) {
      setSpotFeedback('correct')
      if (soundEnabled) playSuccessChime(false)
      if (spotIdx >= spotItems.length - 1) {
        markQuizGatePassed(lesson.id, 'spot')
      }
    } else {
      setSpotFeedback('wrong')
      if (soundEnabled) playKeyClick(false)
    }
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Shift' || e.key === 'CapsLock' || e.key === 'Tab') return

      if (activeGate === 'spot') {
        if (spotFeedback === 'correct' && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault()
          if (spotIdx < spotItems.length - 1) {
            setSpotIdx((i) => i + 1)
            setSpotSelected(null)
            setSpotFeedback(null)
          } else {
            advanceGate()
          }
          return
        }
        if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault()
          handleSpotPick(Number(e.key) - 1)
        }
        return
      }

      if (doneResult) {
        if (Date.now() - completeAtRef.current < 350) return
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          if (doneResult.passed) {
            advanceGate()
          } else {
            setSeed((s) => s + 1)
            resetTyping()
          }
        }
        return
      }

      if (e.key.length === 1) {
        e.preventDefault()
        const expected = targetText[typedIdx]
        if (!expected) return

        const now = Date.now()
        const effStart = startMs ?? now
        if (!startMs) setStartMs(now)
        const latency = lastKeyMs ? now - lastKeyMs : 300
        setLastKeyMs(now)
        setTotalKeys((t) => t + 1)

        const ok = e.key === expected
        recordKeyPress(expected, latency, ok)

        if (ok) {
          const next = typedIdx + 1
          setTypedIdx(next)
          setStreak((s) => {
            const ns = s + 1
            setBestStreak((b) => Math.max(b, ns))
            return ns
          })
          setHint(null)
          if (soundEnabled) playKeyClick(true)

          if (next >= targetText.length) {
            const durSec = Math.max(1, (now - effStart) / 1000)
            const { rawWpm, netWpm, accuracy } = computeWpmMetrics(totalKeys + 1, next, errors, durSec)
            const minAcc = activeGate === 'sprint' ? 88 : activeGate === 'blind' ? 85 : 90
            const passed = accuracy >= minAcc && netWpm >= Math.max(8, stage.goal.minWpm - 4)
            if (passed) {
              markQuizGatePassed(lesson.id, activeGate)
              if (soundEnabled) playSuccessChime(false)
            }
            completeAtRef.current = now
            setDoneResult({
              passed,
              rawWpm,
              netWpm,
              accuracy,
              longestStreak: Math.max(bestStreak, streak + 1),
              message: passed
                ? `${activeGate.toUpperCase()} Gate Passed!`
                : `Need ${minAcc}%+ acc & ${Math.max(8, stage.goal.minWpm - 4)}+ net WPM`,
            })
          }
        } else {
          setErrors((er) => er + 1)
          setStreak(0)
          if (soundEnabled) playKeyClick(false)
          const info = findKeyForChar(expected)
          const finger = info.keyDef ? FINGER_META[info.keyDef.finger].label : 'home finger'
          setHint(`Wrong key! Use ${finger} for "${expected === ' ' ? 'SPACE' : expected}"`)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const curSpot = spotItems[spotIdx]

  return (
    <div className="h-full min-h-0 flex flex-col items-center justify-center p-3 sm:p-5 overflow-hidden">
      <div className="w-full max-w-4xl h-full max-h-[540px] studio-card rounded-3xl p-4 sm:p-6 flex flex-col justify-between gap-3">
        {/* Top Multi-Quiz Gate Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {GATES.map(({ id, label, icon: Icon }) => {
              const active = id === activeGate
              const cleared = Boolean(gatesPassed[id])
              return (
                <button
                  key={id}
                  onClick={() => setActiveGate(id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-sky-500 text-white shadow-sm'
                      : cleared
                      ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                      : 'studio-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cleared ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{label}</span>
                </button>
              )
            })}
          </div>

          <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${
            passedCount >= 3 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'
          }`}>
            {passedCount}/3 Gates Required
          </span>
        </div>

        {/* Quiz Stage Body */}
        {activeGate === 'spot' ? (
          <div className="flex-1 min-h-0 flex flex-col justify-center gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-violet-500 mb-1">
                Spot-the-Mistake ({spotIdx + 1}/{spotItems.length})
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold">{curSpot.prompt}</h2>
              <div className="mt-2 inline-block rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-1.5 font-mono text-base font-bold text-rose-500">
                {curSpot.shown}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {curSpot.options.map((opt, idx) => {
                const showGood = spotFeedback === 'correct' && idx === curSpot.correctIndex
                const showBad = spotFeedback === 'wrong' && idx === spotSelected
                return (
                  <button
                    key={opt}
                    onClick={() => handleSpotPick(idx)}
                    className={`btn-3d rounded-xl border-2 px-4 py-3 text-left text-sm font-bold flex items-center gap-3 transition ${
                      showGood
                        ? 'bg-emerald-500 border-emerald-400 text-white'
                        : showBad
                        ? 'bg-rose-500/15 border-rose-500 text-rose-500'
                        : 'studio-elevated border-[var(--border-subtle)] hover:border-sky-500/60'
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-black/15 font-mono text-xs">
                      {idx + 1}
                    </span>
                    <span className="font-mono">{opt}</span>
                  </button>
                )
              })}
            </div>

            <div className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-3 ${
              spotFeedback === 'correct'
                ? 'bg-emerald-500/10 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300'
                : spotFeedback === 'wrong'
                ? 'bg-rose-500/10 border border-rose-500/35 text-rose-500'
                : 'studio-elevated text-[var(--text-muted)]'
            }`}>
              <div className="flex items-center gap-2">
                {spotFeedback === 'correct' && <CheckmarkLottie size={42} />}
                <span>
                  {spotFeedback === 'correct'
                    ? curSpot.explanation
                    : spotFeedback === 'wrong'
                    ? 'Try another option—keys 1–4 pick hands-free!'
                    : 'Press 1–4 to choose the clean correction.'}
                </span>
              </div>
              {spotFeedback === 'correct' && (
                <button
                  onClick={() => {
                    if (spotIdx < spotItems.length - 1) {
                      setSpotIdx((i) => i + 1)
                      setSpotSelected(null)
                      setSpotFeedback(null)
                    } else {
                      advanceGate()
                    }
                  }}
                  className="btn-3d shrink-0 rounded-lg bg-emerald-500 text-white px-3 py-1.5 font-extrabold"
                >
                  Next <kbd className="ml-1 rounded bg-black/25 px-1 font-mono text-[9px]">SPACE</kbd>
                </button>
              )}
            </div>
          </div>
        ) : doneResult ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-3">
            {doneResult.passed && <CheckmarkLottie size={110} />}
            <h2 className="font-display text-2xl font-extrabold">{doneResult.message}</h2>
            <div className="grid grid-cols-4 gap-3 w-full max-w-lg">
              <div className="studio-elevated rounded-xl py-2.5">
                <div className="font-mono text-xl font-extrabold text-sky-500">{doneResult.rawWpm}</div>
                <div className="text-[10px] font-bold text-[var(--text-muted)]">RAW WPM</div>
              </div>
              <div className="studio-elevated rounded-xl py-2.5">
                <div className="font-mono text-xl font-extrabold text-emerald-500">{doneResult.netWpm}</div>
                <div className="text-[10px] font-bold text-[var(--text-muted)]">NET WPM</div>
              </div>
              <div className="studio-elevated rounded-xl py-2.5">
                <div className="font-mono text-xl font-extrabold text-amber-500">{doneResult.accuracy}%</div>
                <div className="text-[10px] font-bold text-[var(--text-muted)]">ACCURACY</div>
              </div>
              <div className="studio-elevated rounded-xl py-2.5">
                <div className="font-mono text-xl font-extrabold text-orange-500">{doneResult.longestStreak}</div>
                <div className="text-[10px] font-bold text-[var(--text-muted)]">STREAK</div>
              </div>
            </div>
            <button
              onClick={() => {
                if (doneResult.passed) advanceGate()
                else {
                  setSeed((s) => s + 1)
                  resetTyping()
                }
              }}
              className={`btn-3d mt-2 rounded-xl px-6 py-2.5 text-sm font-extrabold text-white ${
                doneResult.passed ? 'bg-emerald-500' : 'bg-sky-500'
              }`}
            >
              {doneResult.passed ? 'Next Gate' : 'Retry Gate'}{' '}
              <kbd className="ml-1.5 rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">SPACE</kbd>
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col justify-center gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {activeGate === 'blind' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 text-violet-500 px-2.5 py-0.5 font-bold">
                    <EyeOff className="h-3.5 w-3.5" /> Keyboard Masked (Blind Recall!)
                  </span>
                )}
                {activeGate === 'sprint' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 text-sky-500 px-2.5 py-0.5 font-bold">
                    Strictly unlocked keys only ({stage.unlockedKeys.length} keys)
                  </span>
                )}
                {activeGate === 'endurance' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-500 px-2.5 py-0.5 font-bold">
                    Full Passage · Tracks Raw/Net WPM &amp; Heatmap
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 font-mono font-bold">
                <span className="inline-flex items-center gap-1 text-orange-500">
                  <Flame className="h-3.5 w-3.5" /> {streak}
                </span>
                <span className="text-[var(--text-muted)]">
                  {typedIdx}/{targetText.length}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-5 sm:p-6 font-mono text-lg sm:text-xl leading-relaxed tracking-wide">
              {targetText.split('').map((ch, idx) => {
                const isDone = idx < typedIdx
                const isCur = idx === typedIdx
                return (
                  <span
                    key={idx}
                    className={`rounded-[3px] ${
                      isDone
                        ? 'text-emerald-500'
                        : isCur
                        ? 'bg-sky-500/25 text-[var(--text-primary)] font-bold ring-1 ring-sky-400'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {ch === ' ' && isCur ? '␣' : ch}
                  </span>
                )
              })}
            </div>

            <div className="min-h-[26px] flex items-center justify-between text-xs font-semibold">
              {hint ? (
                <span className="text-rose-500">{hint}</span>
              ) : (
                <span className="text-[var(--text-muted)]">
                  {activeGate === 'blind'
                    ? 'Trust muscle memory on F & J—no visual keyboard shown!'
                    : 'Type smoothly directly on your keyboard.'}
                </span>
              )}
              <button
                onClick={() => {
                  setSeed((s) => s + 1)
                  resetTyping()
                }}
                className="text-sky-500 hover:underline font-bold"
              >
                New Drill
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

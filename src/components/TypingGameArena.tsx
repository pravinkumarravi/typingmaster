import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Hand,
  Palette,
  RotateCcw,
  Star,
  Target,
  XCircle,
} from 'lucide-react'
import { FINGER_META, findKeyForChar } from '../data/keyboardMap'
import { getStageById, WORD_BANK } from '../curriculum'
import { generateSubsetDrill } from '../engine/subsetFilter'
import { useTypingStore } from '../store/useTypingStore'
import { KeyDefinition, Lesson } from '../types/typing'
import { playKeyClick, playSuccessChime } from '../utils/sound'
import { InteractiveKeyboard } from './InteractiveKeyboard'
import { CheckmarkLottie } from './CheckmarkLottie'
import { CompletionOverlay } from './CompletionOverlay'

interface TypingGameArenaProps {
  lesson: Lesson
  onAdvanceLesson: (nextLessonId: number) => void
}

export const TypingGameArena: React.FC<TypingGameArenaProps> = ({
  lesson,
  onAdvanceLesson,
}) => {
  const theme = useTypingStore((s) => s.theme)
  const soundEnabled = useTypingStore((s) => s.soundEnabled)
  const showHandsOverlay = useTypingStore((s) => s.showHandsOverlay)
  const showFingerColors = useTypingStore((s) => s.showFingerColors)
  const strictNoPeek = useTypingStore((s) => s.strictNoPeek)
  const keyStats = useTypingStore((s) => s.keyStats)
  const practiceMode = useTypingStore((s) => s.practiceMode)
  const lastDrillResult = useTypingStore((s) => s.lastDrillResult)
  const progress = useTypingStore((s) => s.lessonProgress[lesson.id])

  const setPracticeMode = useTypingStore((s) => s.setPracticeMode)
  const toggleHandsOverlay = useTypingStore((s) => s.toggleHandsOverlay)
  const toggleFingerColors = useTypingStore((s) => s.toggleFingerColors)
  const toggleStrictNoPeek = useTypingStore((s) => s.toggleStrictNoPeek)
  const recordKeyPress = useTypingStore((s) => s.recordKeyPress)
  const recordDrillResult = useTypingStore((s) => s.recordDrillResult)
  const clearDrillResult = useTypingStore((s) => s.clearDrillResult)
  const selectLesson = useTypingStore((s) => s.selectLesson)

  const [needsAnchorCheck, setNeedsAnchorCheck] = useState(lesson.id === 1 && (progress?.attempts ?? 0) === 0)
  const [anchorF, setAnchorF] = useState(false)
  const [anchorJ, setAnchorJ] = useState(false)

  // Curriculum Engine sub-stages (strict unlockedKeys gate + persisted completion!)
  const stage = useMemo(() => getStageById(lesson.id), [lesson.id])
  const totalGuidedStages = stage.subStages.length
  const persistedDoneIds = progress?.completedSubStages ?? []
  const [stageIdx, setStageIdx] = useState(0)
  const [drillSeed, setDrillSeed] = useState(11)
  const [mistakeIndices, setMistakeIndices] = useState<Set<number>>(() => new Set())
  const lastKeyTimeRef = useRef<number | null>(null)

  const completedStages = useMemo(
    () =>
      stage.subStages
        .map((sub, i) => (persistedDoneIds.includes(sub.id) ? i : -1))
        .filter((i) => i >= 0),
    [stage.subStages, persistedDoneIds]
  )

  const currentSubStage = stage.subStages[Math.min(stageIdx, stage.subStages.length - 1)]

  const targetText = useMemo(() => {
    if (practiceMode === 'arcade') {
      const pool = stage.id === 1 ? WORD_BANK.homeRow : WORD_BANK.general
      return generateSubsetDrill(stage.unlockedKeys, pool, keyStats, {
        wordCount: 8,
        allowShift: stage.allowShift,
        seed: drillSeed + stageIdx,
      })
    }
    if (currentSubStage.kind === 'word-gate') {
      const poolKey = currentSubStage.wordPool ?? 'general'
      const pool = WORD_BANK[poolKey]
      return generateSubsetDrill(currentSubStage.unlockedKeys, pool, keyStats, {
        wordCount: currentSubStage.wordCount ?? 10,
        allowShift: currentSubStage.allowShift ?? stage.allowShift,
        prefixText: currentSubStage.prefixText,
        seed: drillSeed + stageIdx,
      })
    }
    return currentSubStage.drillText ?? stage.endurancePassage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, currentSubStage, practiceMode, stageIdx, drillSeed])

  const [typedIndex, setTypedIndex] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [totalKeystrokes, setTotalKeystrokes] = useState(0)
  const [streak, setStreak] = useState(0)
  const [startTime, setStartTime] = useState<number | null>(null)
  const [nowTime, setNowTime] = useState<number>(Date.now())
  const [isComplete, setIsComplete] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)
  const [completeAt, setCompleteAt] = useState<number>(0)

  const [pressedCode, setPressedCode] = useState<string | null>(null)
  const [wrongCode, setWrongCode] = useState<string | null>(null)
  const [mistakeHint, setMistakeHint] = useState<string | null>(null)
  const [strikeTick, setStrikeTick] = useState(0)

  const promptRef = useRef<HTMLDivElement | null>(null)
  const resultRef = useRef<HTMLDivElement | null>(null)

  const resetRound = useCallback(
    (keepResult = false) => {
      setTypedIndex(0)
      setMistakes(0)
      setTotalKeystrokes(0)
      setStreak(0)
      setMistakeIndices(new Set())
      setStartTime(null)
      lastKeyTimeRef.current = null
      setIsComplete(false)
      setShowCelebration(false)
      setCompleteAt(0)
      setWrongCode(null)
      setMistakeHint(null)
      setDrillSeed((s) => s + 1)
      if (!keepResult) clearDrillResult()
    },
    [clearDrillResult]
  )

  useEffect(() => {
    setStageIdx(0)
    resetRound()
    setAnchorF(false)
    setAnchorJ(false)
    setNeedsAnchorCheck(lesson.id === 1 && (progress?.attempts ?? 0) === 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id, practiceMode])

  useEffect(() => {
    if (!startTime || isComplete) return
    const id = window.setInterval(() => setNowTime(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [startTime, isComplete])

  // GSAP star celebration entrance on completion screen
  useEffect(() => {
    if (isComplete && resultRef.current) {
      gsap.fromTo(
        resultRef.current,
        { opacity: 0, y: 12, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'power3.out' }
      )
      const stars = resultRef.current.querySelectorAll('.edclub-star')
      gsap.fromTo(
        stars,
        { scale: 0, rotate: -25 },
        {
          scale: 1,
          rotate: 0,
          duration: 0.42,
          stagger: 0.08,
          ease: 'back.out(2)',
        }
      )
    }
  }, [isComplete])

  const elapsedSec = startTime ? Math.max(0.5, (nowTime - startTime) / 1000) : 0
  const liveWpm = startTime && typedIndex > 0 ? Math.round((typedIndex / 5) / (elapsedSec / 60)) : 0
  const liveAccuracy =
    totalKeystrokes > 0
      ? Math.max(0, Math.round(((totalKeystrokes - mistakes) / totalKeystrokes) * 100))
      : 100
  const completionPct = Math.round((typedIndex / Math.max(1, targetText.length)) * 100)

  const currentChar = isComplete ? '' : targetText[typedIndex] ?? ''
  const targetInfo = useMemo(() => findKeyForChar(currentChar), [currentChar])
  const targetFingerMeta = targetInfo.keyDef ? FINGER_META[targetInfo.keyDef.finger] : null

  const hasMoreGuidedStages = practiceMode === 'guided' && stageIdx < totalGuidedStages - 1

  // Hands-free primary next action (triggered by SPACE or ENTER or click!)
  // Strict 4★ gate: less than 4 stars NEVER advances to next step OR next level!
  const meetsFourStars =
    Boolean(lastDrillResult) &&
    lastDrillResult!.lessonId === lesson.id &&
    lastDrillResult!.stars >= 4
  const canAdvanceToNextLevel = meetsFourStars && lesson.id < 7

  const handleProceedNext = useCallback(() => {
    if (!meetsFourStars) {
      resetRound()
      return
    }
    if (hasMoreGuidedStages) {
      setStageIdx((s) => Math.min(totalGuidedStages - 1, s + 1))
      resetRound()
      return
    }
    if (canAdvanceToNextLevel) {
      const nextId = lesson.id + 1
      if (selectLesson(nextId)) {
        onAdvanceLesson(nextId)
        return
      }
    }
    resetRound()
  }, [meetsFourStars, hasMoreGuidedStages, canAdvanceToNextLevel, lesson.id, totalGuidedStages, selectLesson, onAdvanceLesson, resetRound])

  const processInputChar = useCallback(
    (char: string, code: string) => {
      if (isComplete) return

      if (needsAnchorCheck) {
        const lower = char.toLowerCase()
        if (lower === 'f') {
          setAnchorF(true)
          if (soundEnabled) playKeyClick(true)
          setStrikeTick((t) => t + 1)
          setPressedCode('KeyF')
          window.setTimeout(() => setPressedCode(null), 130)
          if (anchorJ) window.setTimeout(() => setNeedsAnchorCheck(false), 260)
        } else if (lower === 'j') {
          setAnchorJ(true)
          if (soundEnabled) playKeyClick(true)
          setStrikeTick((t) => t + 1)
          setPressedCode('KeyJ')
          window.setTimeout(() => setPressedCode(null), 130)
          if (anchorF) window.setTimeout(() => setNeedsAnchorCheck(false), 260)
        } else {
          if (soundEnabled) playKeyClick(false)
          setWrongCode(code)
          window.setTimeout(() => setWrongCode(null), 240)
        }
        return
      }

      const expected = targetText[typedIndex]
      if (!expected) return

      const now = Date.now()
      const effStart = startTime ?? now
      if (!startTime) {
        setStartTime(now)
        setNowTime(now)
      }

      setTotalKeystrokes((k) => k + 1)
      setPressedCode(code)
      window.setTimeout(() => setPressedCode((cur) => (cur === code ? null : cur)), 110)

      const latencyMs = lastKeyTimeRef.current ? now - lastKeyTimeRef.current : 280
      lastKeyTimeRef.current = now
      recordKeyPress(expected, latencyMs, char === expected)

      if (char === expected) {
        const nextIndex = typedIndex + 1
        setTypedIndex(nextIndex)
        setStreak((s) => s + 1)
        setMistakeHint(null)
        setWrongCode(null)
        setStrikeTick((t) => t + 1)
        if (soundEnabled) playKeyClick(true)

        if (nextIndex >= targetText.length) {
          const duration = Math.max(1, (now - effStart) / 1000)
          const finalWpm = Math.round((nextIndex / 5) / (duration / 60))
          const finalTotal = totalKeystrokes + 1
          const finalAcc = Math.max(0, Math.round(((finalTotal - mistakes) / finalTotal) * 100))

          const res = recordDrillResult({
            lessonId: lesson.id,
            subStageId: currentSubStage.id,
            totalSubStages: totalGuidedStages,
            mode: practiceMode,
            wpm: finalWpm,
            accuracy: finalAcc,
            mistakes,
            charactersTyped: nextIndex,
            durationSec: Math.round(duration),
          })
          setIsComplete(true)
          setShowCelebration(true)
          setCompleteAt(now)
          if (soundEnabled && res.stars >= 4) playSuccessChime(Boolean(res.newlyUnlockedLessonId))
        }
      } else {
        setMistakes((m) => m + 1)
        setMistakeIndices((prev) => {
          const next = new Set(prev)
          next.add(typedIndex)
          return next
        })
        setStreak(0)
        setWrongCode(code)
        if (soundEnabled) playKeyClick(false)
        if (promptRef.current) {
          gsap.fromTo(
            promptRef.current,
            { x: -6 },
            { x: 0, duration: 0.25, ease: 'elastic.out(2, 0.25)', overwrite: 'auto' }
          )
        }
        const expectedInfo = findKeyForChar(expected)
        const expectedFinger = expectedInfo.keyDef
          ? FINGER_META[expectedInfo.keyDef.finger].label
          : 'home finger'
        const displayExp = expected === ' ' ? 'SPACE' : `"${expected}"`
        setMistakeHint(
          expectedInfo.needsShift
            ? `Hold ${expectedInfo.shiftSide === 'ShiftLeft' ? 'Left' : 'Right'} Shift + ${expectedFinger} for ${displayExp}`
            : `Use ${expectedFinger} for ${displayExp}`
        )
        window.setTimeout(() => setWrongCode((cur) => (cur === code ? null : cur)), 250)
      }
    },
    [isComplete, needsAnchorCheck, anchorF, anchorJ, soundEnabled, targetText, typedIndex, startTime, totalKeystrokes, mistakes, lesson.id, practiceMode, recordDrillResult, stageIdx]
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Shift' || e.key === 'CapsLock' || e.key === 'Tab') return

      // Hands-free completion controls: SPACE or ENTER proceeds next!
      // 380ms debounce prevents accidental trailing spacebar press from skipping stars.
      if (isComplete) {
        if (Date.now() - completeAt < 380) return
        if (e.key === 'Escape') {
          e.preventDefault()
          setShowCelebration(false)
          return
        }
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          handleProceedNext()
          return
        }
        if (e.key.toLowerCase() === 'r') {
          e.preventDefault()
          resetRound()
          return
        }
        return
      }

      // Skip anchor gate quickly if user presses Space? No—F/J keeps real posture!
      if (e.key.length === 1) {
        e.preventDefault()
        processInputChar(e.key, e.code)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isComplete, completeAt, handleProceedNext, resetRound, processInputChar])

  const handleVirtualKeyClick = (keyDef: KeyDefinition) => {
    const char = targetInfo.needsShift && keyDef.shiftKey ? keyDef.shiftKey : keyDef.key
    if (char.length === 1) processInputChar(char, keyDef.code)
  }

  const nextActionLabel =
    !meetsFourStars
      ? 'Retry for 4★'
      : !hasMoreGuidedStages && canAdvanceToNextLevel
      ? `Start Level ${lesson.id + 1}`
      : hasMoreGuidedStages
      ? `Next Step (${stageIdx + 2}/${totalGuidedStages})`
      : 'Practice Again'

  return (
    <div className="h-full min-h-0 flex flex-col justify-between gap-2.5 p-3 sm:p-4 overflow-hidden">
      {/* Top Calm EdClub Header HUD */}
      <div className="studio-card rounded-2xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Micro-Stage Progress Dots (EdClub style!) */}
        <div className="flex items-center gap-2">
          {practiceMode === 'guided' ? (
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalGuidedStages }).map((_, idx) => {
                const isDone = completedStages.includes(idx)
                const isCur = idx === stageIdx
                const isGoal = idx === totalGuidedStages - 1
                const isUnlockedStep = idx === 0 || completedStages.includes(idx - 1) || isDone || isCur
                return (
                  <button
                    key={idx}
                    disabled={!isUnlockedStep}
                    onClick={() => {
                      if (!isUnlockedStep) return
                      setStageIdx(idx)
                      resetRound()
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition flex items-center gap-1 ${
                      isCur
                        ? isGoal
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : 'bg-sky-500 text-white shadow-sm'
                        : isDone
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : isUnlockedStep
                        ? 'studio-elevated text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        : 'studio-elevated text-[var(--text-muted)] opacity-40 cursor-not-allowed'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="h-3 w-3" />}
                    {stage.subStages[idx]?.id ?? `${lesson.id}.${idx + 1}`}
                  </button>
                )
              })}
            </div>
          ) : (
            <span className="rounded-full bg-violet-500/15 text-violet-500 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider">
              Arcade Sprint
            </span>
          )}
        </div>

        {/* Minimal Calm Live Stats */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-baseline gap-1">
            <span className={`font-mono text-base sm:text-lg font-extrabold ${liveWpm >= lesson.goal.minWpm ? 'text-emerald-500' : ''}`}>
              {liveWpm}
            </span>
            <span className="text-[10px] font-bold text-[var(--text-muted)]">
              /{lesson.goal.minWpm} WPM
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className={`font-mono text-base sm:text-lg font-extrabold ${liveAccuracy >= lesson.goal.minAccuracy ? 'text-emerald-500' : 'text-amber-500'}`}>
              {liveAccuracy}%
            </span>
            <span className="text-[10px] font-bold text-[var(--text-muted)]">
              /{lesson.goal.minAccuracy}%
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1">
            <Flame className={`h-3.5 w-3.5 ${streak >= 8 ? 'text-orange-500 animate-pulse' : 'text-[var(--text-muted)]'}`} />
            <span className="font-mono text-sm font-extrabold">{streak}</span>
          </div>

          <div className="inline-flex rounded-lg p-0.5 studio-elevated text-[10px]">
            <button
              onClick={() => setPracticeMode('guided')}
              className={`px-2 py-0.5 rounded font-bold transition ${
                practiceMode === 'guided' ? 'bg-emerald-500 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Lesson
            </button>
            <button
              onClick={() => setPracticeMode('arcade')}
              className={`px-2 py-0.5 rounded font-bold transition ${
                practiceMode === 'arcade' ? 'bg-violet-500 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Sprint
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleStrictNoPeek}
              className={`inline-flex h-7 px-2 items-center justify-center rounded-lg border text-[10px] font-bold transition ${
                strictNoPeek ? 'border-amber-500/60 bg-amber-500/15 text-amber-500' : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
              title="Strict No-Peek Mode: hides keycap labels and flashes hints only on error"
            >
              {strictNoPeek ? 'No-Peek ON' : 'No-Peek'}
            </button>
            <button
              onClick={toggleHandsOverlay}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                showHandsOverlay ? 'border-sky-500/40 bg-sky-500/15 text-sky-500' : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
              title="Toggle hands"
            >
              {showHandsOverlay ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={toggleFingerColors}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                showFingerColors ? 'border-violet-500/40 bg-violet-500/15 text-violet-500' : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
              title="Toggle colors"
            >
              <Palette className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => {
                setNeedsAnchorCheck(true)
                setAnchorF(false)
                setAnchorJ(false)
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-sky-500 transition"
              title="F & J anchor check"
            >
              <Hand className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => resetRound()}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
              title="Retry round"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Calm EdClub Typing Canvas */}
      <div className="shrink-0 flex flex-col justify-center">
        {needsAnchorCheck ? (
          <div className="rounded-2xl border-2 border-dashed border-sky-500/40 bg-sky-500/5 px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-500 shrink-0">
                <Hand className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold leading-tight">
                  Rest your fingers on <span className="text-blue-500 font-mono">F</span> &amp; <span className="text-cyan-500 font-mono">J</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Feel the raised bumps and tap both keys to begin—no mouse needed.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className={`w-12 h-12 rounded-xl border-2 font-mono text-xl font-extrabold flex items-center justify-center transition ${anchorF ? 'bg-emerald-500 border-emerald-400 text-white' : 'border-blue-500/60 text-blue-500 animate-pulse'}`}>
                F
              </span>
              <span className={`w-12 h-12 rounded-xl border-2 font-mono text-xl font-extrabold flex items-center justify-center transition ${anchorJ ? 'bg-emerald-500 border-emerald-400 text-white' : 'border-cyan-500/60 text-cyan-500 animate-pulse'}`}>
                J
              </span>
              <button
                onClick={() => setNeedsAnchorCheck(false)}
                className="ml-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-4"
              >
                Skip
              </button>
            </div>
          </div>
        ) : isComplete && lastDrillResult && lastDrillResult.lessonId === lesson.id ? (
          /* EdClub Iconic Star Rating Completion Card (Inline, Hands-Free SPACE!) */
          <div
            ref={resultRef}
            className={`rounded-3xl border-2 px-6 py-4 flex flex-wrap items-center justify-between gap-4 ${
              lastDrillResult.stars >= 4
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'border-amber-500/45 bg-amber-500/10'
            }`}
          >
            <div className="flex items-center gap-3">
              {/* Lottie Checkmark Animation on 4★+ Task Complete */}
              {lastDrillResult.stars >= 4 && (
                <CheckmarkLottie size={68} />
              )}

              {/* 5-Star Rating */}
              <div className="flex flex-col items-center shrink-0">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`edclub-star h-6 w-6 ${
                        n <= lastDrillResult.stars
                          ? 'text-amber-400 fill-amber-400 drop-shadow-sm'
                          : 'text-slate-400/35'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mt-0.5">
                  {lastDrillResult.stars} / 5 Stars
                </span>
              </div>

              <div className="h-10 w-[1px] bg-[var(--border-subtle)] hidden sm:block" />

              <div>
                <h3 className="font-display text-base sm:text-lg font-bold leading-tight flex items-center gap-2">
                  {lastDrillResult.newlyUnlockedLessonId
                    ? `Chapter ${lastDrillResult.newlyUnlockedLessonId} Unlocked!`
                    : lastDrillResult.stars >= 4
                    ? '4★+ Mastery!'
                    : `Need 4★ to Unlock Chapter ${Math.min(7, lesson.id + 1)}`}
                  {lastDrillResult.pointsAwarded.total > 0 && (
                    <span className="rounded-full bg-emerald-500 text-white px-2.5 py-0.5 font-mono text-[11px]">
                      +{lastDrillResult.pointsAwarded.total} pts
                    </span>
                  )}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs font-bold mt-0.5">
                  <span className={`inline-flex items-center gap-1 ${lastDrillResult.wpm >= lesson.goal.minWpm ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {lastDrillResult.wpm >= lesson.goal.minWpm ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                    {lastDrillResult.wpm} WPM
                  </span>
                  <span className={`inline-flex items-center gap-1 ${lastDrillResult.accuracy >= lesson.goal.bonusAccuracy ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {lastDrillResult.accuracy >= lesson.goal.bonusAccuracy ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Target className="h-3.5 w-3.5" />}
                    {lastDrillResult.accuracy}% Acc (4★: {lesson.goal.bonusAccuracy}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => resetRound()}
                className="btn-3d inline-flex items-center gap-1.5 rounded-xl studio-elevated px-3.5 py-2.5 text-xs font-bold"
              >
                Retry
                <kbd className="rounded bg-black/15 dark:bg-white/15 px-1.5 py-0.5 font-mono text-[9px]">R</kbd>
              </button>
              <button
                onClick={handleProceedNext}
                className={`btn-3d inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white ${
                  lastDrillResult.stars >= 4 ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
              >
                <span>{nextActionLabel}</span>
                <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px] tracking-wider">
                  SPACE
                </kbd>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          /* EdClub Spacious Character-Tile Canvas */
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 min-h-[22px] px-1">
              <div className="flex items-center gap-2">
                {targetFingerMeta && currentChar && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm"
                    style={{ backgroundColor: targetFingerMeta.color }}
                  >
                    {targetInfo.needsShift
                      ? `${targetInfo.shiftSide === 'ShiftLeft' ? 'L' : 'R'} Shift + ${targetFingerMeta.label}`
                      : targetFingerMeta.label}{' '}
                    → <span className="font-mono bg-black/25 px-1 rounded">{currentChar === ' ' ? 'SPACE' : currentChar}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {mistakeHint && (
                  <span className="text-[11px] font-bold text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-full px-2.5 py-0.5">
                    {mistakeHint}
                  </span>
                )}
                <span className="text-[10px] font-mono font-bold text-[var(--text-muted)]">
                  {completionPct}%
                </span>
              </div>
            </div>

            <div
              ref={promptRef}
              className={`rounded-2xl border px-4 py-4 sm:px-6 sm:py-5 flex flex-wrap items-center justify-center gap-y-2 gap-x-1 font-mono text-xl sm:text-2xl lg:text-[27px] leading-none transition ${
                theme === 'dark' ? 'bg-[#0A0E16] border-white/10' : 'bg-[#FFFFFF] border-slate-300/75 shadow-sm'
              }`}
            >
              {targetText.split('').map((ch, idx) => {
                const isDone = idx < typedIndex
                const isCurrent = idx === typedIndex && !isComplete
                const hadMistake = mistakeIndices.has(idx)
                const isSpace = ch === ' '

                return (
                  <span
                    key={idx}
                    className={`relative inline-flex items-center justify-center rounded-lg h-10 sm:h-11 ${
                      isSpace ? 'w-4 sm:w-5' : 'min-w-[26px] sm:min-w-[30px] px-1'
                    } transition-all duration-100 ${
                      isDone
                        ? hadMistake
                          ? 'bg-amber-500/18 text-amber-500 font-semibold'
                          : 'bg-emerald-500/15 text-emerald-500 font-semibold'
                        : isCurrent
                        ? hadMistake
                          ? 'bg-rose-500/25 text-rose-500 font-bold ring-2 ring-rose-400 scale-105'
                          : 'bg-sky-500/22 text-[var(--text-primary)] font-bold ring-2 ring-sky-400 scale-105'
                        : 'text-[var(--text-muted)]/85'
                    }`}
                  >
                    {isSpace ? (
                      <span
                        className={`block w-2 h-1 rounded-full ${
                          isCurrent
                            ? 'bg-sky-400'
                            : isDone
                            ? 'bg-emerald-500/60'
                            : 'bg-slate-400/25'
                        }`}
                      />
                    ) : (
                      ch
                    )}
                    {isCurrent && (
                      <span className="cursor-blink absolute left-1.5 right-1.5 -bottom-1 h-[3px] rounded-full bg-sky-400" />
                    )}
                  </span>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Flex-Fitted Minimal EdClub Keyboard + Translucent Animated Hands */}
      <div className="flex-1 min-h-0 studio-card rounded-2xl px-3 py-2 flex flex-col justify-center overflow-hidden">
        <InteractiveKeyboard
          targetChar={needsAnchorCheck ? (anchorF ? 'j' : 'f') : currentChar}
          pressedCode={pressedCode}
          wrongCode={wrongCode}
          focusKeys={lesson.focusKeys}
          showHands={showHandsOverlay}
          showFingerColors={showFingerColors}
          noPeek={strictNoPeek}
          emphasizeAnchors={needsAnchorCheck || lesson.id === 1}
          demoStrikeTrigger={strikeTick}
          fitHeight={true}
          isDark={theme === 'dark'}
          onKeyClick={handleVirtualKeyClick}
        />
      </div>

      {/* Full-Screen Lottie Celebration Screen on Finish */}
      {isComplete && showCelebration && lastDrillResult && lastDrillResult.lessonId === lesson.id && (
        <CompletionOverlay
          lesson={lesson}
          result={lastDrillResult}
          nextActionLabel={nextActionLabel}
          onProceed={handleProceedNext}
          onRetry={() => resetRound()}
        />
      )}
    </div>
  )
}

import React, { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  Keyboard,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { LESSONS } from '../data/lessons'
import { useTypingStore } from '../store/useTypingStore'

export const Header: React.FC = () => {
  const theme = useTypingStore((s) => s.theme)
  const toggleTheme = useTypingStore((s) => s.toggleTheme)
  const soundEnabled = useTypingStore((s) => s.soundEnabled)
  const toggleSound = useTypingStore((s) => s.toggleSound)
  const totalPoints = useTypingStore((s) => s.totalPoints)
  const unlockedCount = useTypingStore((s) => s.unlockedLessonIds.length)
  const activeLessonId = useTypingStore((s) => s.activeLessonId)
  const workspaceTab = useTypingStore((s) => s.workspaceTab)
  const setWorkspaceTab = useTypingStore((s) => s.setWorkspaceTab)
  const progress = useTypingStore((s) => s.lessonProgress[activeLessonId])
  const lastPointBurst = useTypingStore((s) => s.lastPointBurst)
  const resetAllProgress = useTypingStore((s) => s.resetAllProgress)

  const [confirmReset, setConfirmReset] = useState(false)
  const scoreRef = useRef<HTMLButtonElement | null>(null)
  const burstRef = useRef<HTMLDivElement | null>(null)

  const lessonStepPct =
    (progress?.theoryWatched ? 33 : workspaceTab === 'video' ? 12 : 0) +
    (progress?.theoryQuizPassed ? 33 : workspaceTab === 'quiz' ? 12 : 0) +
    (progress?.goalAchieved ? 34 : workspaceTab === 'practice' ? 16 : 0)

  useEffect(() => {
    if (!lastPointBurst) return
    if (scoreRef.current) {
      gsap.fromTo(
        scoreRef.current,
        { scale: 1 },
        { scale: 1.15, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' }
      )
    }
    if (burstRef.current) {
      gsap.fromTo(
        burstRef.current,
        { opacity: 1, y: 0 },
        { opacity: 0, y: 18, duration: 1.4, ease: 'power2.out' }
      )
    }
  }, [lastPointBurst])

  return (
    <header className="h-14 shrink-0 z-30 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] transition-colors px-3 sm:px-5 flex items-center justify-between gap-3">
      {/* Brand */}
      <button
        onClick={() => setWorkspaceTab('video')}
        className="flex items-center gap-2.5 shrink-0 text-left"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-sky-500 text-white shadow-sm">
          <Keyboard className="h-4.5 w-4.5" />
        </div>
        <span className="font-display text-base font-bold tracking-tight">
          TypingMaster
        </span>
      </button>

      {/* Duolingo-style Lesson Progress Bar */}
      <div className="flex-1 max-w-md hidden sm:flex items-center gap-2.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
          L{activeLessonId}
        </span>
        <div className="h-3.5 flex-1 rounded-full bg-slate-500/15 overflow-hidden p-[2px]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500 relative"
            style={{ width: `${Math.min(100, Math.max(8, lessonStepPct))}%` }}
          >
            <span className="absolute inset-x-1.5 top-0.5 h-1 rounded-full bg-white/35" />
          </div>
        </div>
        <span className="text-[11px] font-mono font-bold text-emerald-500 w-8 text-right shrink-0">
          {Math.min(100, lessonStepPct)}%
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Clickable Live Points Pill (starts at 0!) */}
        <div className="relative">
          <button
            ref={scoreRef}
            onClick={() => setWorkspaceTab(workspaceTab === 'ledger' ? 'video' : 'ledger')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border transition ${
              workspaceTab === 'ledger'
                ? 'bg-amber-500 text-white border-amber-400'
                : 'studio-elevated hover:border-amber-500/50'
            }`}
            title="View Score Ledger & Goals"
          >
            <Sparkles className={`h-3.5 w-3.5 ${workspaceTab === 'ledger' ? 'text-white' : 'text-amber-500'}`} />
            <span className="font-mono">{totalPoints}</span>
            <span className={`text-[10px] ${workspaceTab === 'ledger' ? 'text-white/90' : 'text-[var(--text-muted)]'}`}>
              pts
            </span>
          </button>
          {lastPointBurst && (
            <div
              ref={burstRef}
              key={lastPointBurst.id}
              className="pointer-events-none absolute right-0 top-full mt-1.5 whitespace-nowrap rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-lg opacity-0 z-50"
            >
              +{lastPointBurst.amount} pts · {lastPointBurst.label}
            </div>
          )}
        </div>

        {/* Unlocked Levels */}
        <button
          onClick={() => setWorkspaceTab('ledger')}
          className="hidden md:inline-flex items-center gap-1.5 rounded-full studio-elevated px-2.5 py-1 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
          title="Unlocked Levels"
        >
          <Trophy className="h-3.5 w-3.5 text-emerald-500" />
          <span>
            {unlockedCount}/{LESSONS.length}
          </span>
        </button>

        {/* Sound Toggle */}
        <button
          onClick={toggleSound}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl studio-elevated hover:border-[var(--border-strong)] transition text-[var(--text-secondary)]"
          title={soundEnabled ? 'Sound ON' : 'Sound OFF'}
          aria-label="Toggle sound"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        {/* Dark / Light Toggle */}
        <button
          onClick={toggleTheme}
          className="inline-flex h-8 items-center gap-1 rounded-xl studio-elevated px-2.5 hover:border-[var(--border-strong)] transition text-xs font-bold text-[var(--text-secondary)]"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-500" />
          )}
        </button>

        {/* Inline Reset */}
        {confirmReset ? (
          <div className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-500/40 px-2 py-0.5 text-[10px] font-bold text-rose-500">
            <span>0 pts?</span>
            <button
              onClick={() => {
                resetAllProgress()
                setConfirmReset(false)
              }}
              className="rounded bg-rose-500 text-white px-1.5 py-0.5"
            >
              Yes
            </button>
            <button onClick={() => setConfirmReset(false)} className="px-1 text-[var(--text-secondary)]">
              No
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmReset(true)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl studio-elevated hover:text-rose-500 transition text-[var(--text-muted)]"
            title="Reset progress to 0 pts"
            aria-label="Reset progress"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </header>
  )
}

import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { ArrowLeft, ArrowRight, BookOpen, Gamepad2, HelpCircle, Lock, Trophy } from 'lucide-react'
import { Header } from './components/Header'
import { InlineVideoTheoryStudio } from './components/InlineVideoTheoryStudio'
import { LessonSidebar } from './components/LessonSidebar'
import { QuizRunner } from './components/QuizRunner'
import { ScoreLedgerPanel } from './components/ScoreLedgerPanel'
import { TypingGameArena } from './components/TypingGameArena'
import { LESSONS } from './data/lessons'
import { useTypingStore } from './store/useTypingStore'
import { WorkspaceTab } from './types/typing'

const STEPS: { id: WorkspaceTab; label: string; icon: typeof BookOpen }[] = [
  { id: 'video', label: '1. Video & Hands', icon: BookOpen },
  { id: 'quiz', label: '2. Multi-Quiz Gate', icon: HelpCircle },
  { id: 'practice', label: '3. Typing Drills', icon: Gamepad2 },
]

export function App() {
  const theme = useTypingStore((s) => s.theme)
  const activeLessonId = useTypingStore((s) => s.activeLessonId)
  const unlockedLessonIds = useTypingStore((s) => s.unlockedLessonIds)
  const workspaceTab = useTypingStore((s) => s.workspaceTab)
  const setWorkspaceTab = useTypingStore((s) => s.setWorkspaceTab)
  const selectLesson = useTypingStore((s) => s.selectLesson)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const activeLesson = useMemo(
    () => LESSONS.find((l) => l.id === activeLessonId) ?? LESSONS[0],
    [activeLessonId]
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    if (!stageRef.current) return
    gsap.fromTo(
      stageRef.current,
      { opacity: 0, x: 12 },
      { opacity: 1, x: 0, duration: 0.28, ease: 'power2.out', clearProps: 'transform' }
    )
  }, [activeLessonId, workspaceTab])

  const stepIndex = STEPS.findIndex((s) => s.id === workspaceTab)
  const canGoNextLesson = activeLesson.id < LESSONS.length && unlockedLessonIds.includes(activeLesson.id + 1)

  const handleBack = () => {
    if (workspaceTab === 'ledger') {
      setWorkspaceTab('video')
    } else if (stepIndex > 0) {
      setWorkspaceTab(STEPS[stepIndex - 1].id)
    }
  }

  const handleContinue = () => {
    if (workspaceTab === 'ledger') {
      setWorkspaceTab('video')
    } else if (stepIndex < STEPS.length - 1) {
      setWorkspaceTab(STEPS[stepIndex + 1].id)
    } else if (canGoNextLesson) {
      selectLesson(activeLesson.id + 1)
    }
  }

  // Hands-free Space/Enter return from Score Ledger
  useEffect(() => {
    if (workspaceTab !== 'ledger') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        setWorkspaceTab('video')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [workspaceTab, setWorkspaceTab])

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Slim Fixed Top Bar */}
      <Header />

      {/* Mobile Compact Level Pills (only visible below lg) */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-1.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] shrink-0">
        {LESSONS.map((l) => {
          const unlocked = unlockedLessonIds.includes(l.id)
          const active = l.id === activeLessonId && workspaceTab !== 'ledger'
          return (
            <button
              key={l.id}
              onClick={() => selectLesson(l.id)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                active
                  ? 'bg-sky-500 text-white'
                  : unlocked
                  ? 'studio-elevated text-[var(--text-primary)]'
                  : 'opacity-50 studio-elevated text-[var(--text-muted)]'
              }`}
            >
              {!unlocked && <Lock className="h-2.5 w-2.5" />}
              L{l.id}
            </button>
          )
        })}
      </div>

      {/* Main Zero-Scroll Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <LessonSidebar />

        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          <div ref={stageRef} className="h-full min-h-0">
            {workspaceTab === 'video' && (
              <InlineVideoTheoryStudio
                lesson={activeLesson}
                onProceedNext={() => setWorkspaceTab('quiz')}
              />
            )}
            {workspaceTab === 'quiz' && (
              <QuizRunner
                lesson={activeLesson}
                onProceedNext={() => setWorkspaceTab('practice')}
              />
            )}
            {workspaceTab === 'practice' && (
              <TypingGameArena
                lesson={activeLesson}
                onAdvanceLesson={(nextId) => selectLesson(nextId)}
              />
            )}
            {workspaceTab === 'ledger' && <ScoreLedgerPanel />}
          </div>
        </main>
      </div>

      {/* Slim Duolingo-Style Bottom Action Dock */}
      <footer className="h-14 shrink-0 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-3 sm:px-5 flex items-center justify-between gap-2">
        <button
          onClick={handleBack}
          disabled={workspaceTab === 'video'}
          className="btn-3d inline-flex items-center gap-1.5 rounded-xl studio-elevated px-3.5 py-2 text-xs font-bold disabled:opacity-35"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Back</span>
        </button>

        {/* Centered Step Switcher Pills */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {STEPS.map(({ id, label, icon: Icon }) => {
            const active = workspaceTab === id
            return (
              <button
                key={id}
                onClick={() => setWorkspaceTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            )
          })}
          <button
            onClick={() => setWorkspaceTab('ledger')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold transition ${
              workspaceTab === 'ledger'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Score</span>
          </button>
        </div>

        <button
          onClick={handleContinue}
          disabled={workspaceTab === 'practice' && !canGoNextLesson}
          className={`btn-3d inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white disabled:opacity-40 ${
            workspaceTab === 'practice' && canGoNextLesson
              ? 'bg-emerald-500'
              : 'bg-sky-500'
          }`}
        >
          <span>
            {workspaceTab === 'video'
              ? 'Quiz'
              : workspaceTab === 'quiz'
              ? 'Practice'
              : workspaceTab === 'practice'
              ? canGoNextLesson
                ? `Level ${activeLesson.id + 1}`
                : 'Meet Goal'
              : 'Resume'}
          </span>
          {(workspaceTab === 'ledger' || workspaceTab === 'quiz' || workspaceTab === 'video') && (
            <kbd className="hidden md:inline-block rounded bg-black/25 px-1.5 py-0.5 font-mono text-[9px]">
              {workspaceTab === 'video' ? 'ENTER' : 'SPACE'}
            </kbd>
          )}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </footer>
    </div>
  )
}

export default App

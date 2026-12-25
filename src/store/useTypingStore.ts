import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LESSONS } from '../data/lessons'
import { KeyStatsMap, recordKeyTelemetry } from '../engine/telemetry'
import {
  DrillResult,
  LessonProgress,
  PointEvent,
  PracticeMode,
  QuizGateKind,
  ThemeMode,
  WorkspaceTab,
} from '../types/typing'

function createInitialProgress(): Record<number, LessonProgress> {
  const map: Record<number, LessonProgress> = {}
  for (const lesson of LESSONS) {
    map[lesson.id] = {
      theoryWatched: false,
      theoryQuizPassed: false,
      goalAchieved: false,
      bonusAchieved: false,
      bestWpm: 0,
      bestAccuracy: 0,
      bestStars: 0,
      attempts: 0,
      pointsEarned: 0,
      quizGates: {},
      completedSubStages: [],
    }
  }
  return map
}

interface TypingState {
  theme: ThemeMode
  soundEnabled: boolean
  voiceEnabled: boolean
  showHandsOverlay: boolean
  showFingerColors: boolean
  strictNoPeek: boolean

  totalPoints: number
  pointLedger: PointEvent[]
  unlockedLessonIds: number[]
  activeLessonId: number
  workspaceTab: WorkspaceTab
  practiceMode: PracticeMode
  lessonProgress: Record<number, LessonProgress>
  keyStats: KeyStatsMap

  lockNotice: string | null
  lastPointBurst: { amount: number; label: string; id: number } | null
  lastDrillResult: DrillResult | null

  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  toggleSound: () => void
  toggleVoice: () => void
  toggleHandsOverlay: () => void
  toggleFingerColors: () => void
  toggleStrictNoPeek: () => void
  setWorkspaceTab: (tab: WorkspaceTab) => void
  setPracticeMode: (mode: PracticeMode) => void

  selectLesson: (lessonId: number) => boolean
  dismissLockNotice: () => void
  clearDrillResult: () => void
  unlockUpToStage: (stageId: number) => void

  recordKeyPress: (key: string, latencyMs: number, correct: boolean) => void
  markTheoryWatched: (lessonId: number) => void
  passTheoryQuiz: (lessonId: number) => void
  markQuizGatePassed: (lessonId: number, gate: QuizGateKind) => void
  markSubStageMastered: (lessonId: number, subStageId: string) => void
  recordDrillResult: (payload: {
    lessonId: number
    subStageId?: string
    totalSubStages?: number
    mode: PracticeMode
    wpm: number
    accuracy: number
    mistakes: number
    charactersTyped: number
    durationSec: number
  }) => DrillResult

  resetAllProgress: () => void
}

export const useTypingStore = create<TypingState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      soundEnabled: true,
      voiceEnabled: true,
      showHandsOverlay: true,
      showFingerColors: true,
      strictNoPeek: false,

      totalPoints: 0,
      pointLedger: [],
      unlockedLessonIds: [1],
      activeLessonId: 1,
      workspaceTab: 'video',
      practiceMode: 'guided',
      lessonProgress: createInitialProgress(),
      keyStats: {},

      lockNotice: null,
      lastPointBurst: null,
      lastDrillResult: null,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      toggleVoice: () => set((s) => ({ voiceEnabled: !s.voiceEnabled })),
      toggleHandsOverlay: () => set((s) => ({ showHandsOverlay: !s.showHandsOverlay })),
      toggleFingerColors: () => set((s) => ({ showFingerColors: !s.showFingerColors })),
      toggleStrictNoPeek: () => set((s) => ({ strictNoPeek: !s.strictNoPeek })),
      setWorkspaceTab: (tab) => set({ workspaceTab: tab }),
      setPracticeMode: (mode) => set({ practiceMode: mode, lastDrillResult: null }),

      selectLesson: (lessonId) => {
        const state = get()
        if (!state.unlockedLessonIds.includes(lessonId)) {
          const prevLesson = LESSONS.find((l) => l.id === lessonId - 1)
          const notice = prevLesson
            ? `Stage ${lessonId} is locked. Earn at least 4★ on Stage ${prevLesson.id} (${prevLesson.goal.minWpm}+ WPM & ${prevLesson.goal.bonusAccuracy}%+ acc) or pass the Multi-Quiz Gate.`
            : `Stage ${lessonId} is currently locked.`
          set({ lockNotice: notice })
          return false
        }
        set({
          activeLessonId: lessonId,
          workspaceTab: 'practice',
          lockNotice: null,
          lastDrillResult: null,
        })
        return true
      },

      dismissLockNotice: () => set({ lockNotice: null }),
      clearDrillResult: () => set({ lastDrillResult: null }),

      unlockUpToStage: (stageId) =>
        set((state) => {
          const capped = Math.max(1, Math.min(LESSONS.length, stageId))
          const nextIds = Array.from({ length: capped }, (_, i) => i + 1)
          const merged = Array.from(new Set([...state.unlockedLessonIds, ...nextIds])).sort((a, b) => a - b)
          return {
            unlockedLessonIds: merged,
            activeLessonId: capped,
            workspaceTab: 'practice',
            lastPointBurst: { amount: 0, label: `Placed at Stage ${capped}!`, id: Date.now() },
          }
        }),

      recordKeyPress: (key, latencyMs, correct) =>
        set((state) => ({
          keyStats: recordKeyTelemetry(state.keyStats, key, latencyMs, correct),
        })),

      markTheoryWatched: (lessonId) => {
        const lesson = LESSONS.find((l) => l.id === lessonId)
        if (!lesson) return
        set((state) => {
          const prog = state.lessonProgress[lessonId]
          if (!prog || prog.theoryWatched) return state
          const award = lesson.goal.theoryPoints
          const event: PointEvent = {
            id: `${lessonId}-theory-${Date.now()}`,
            lessonId,
            kind: 'theory',
            label: `S${lessonId} Theory Watched`,
            points: award,
            timestamp: Date.now(),
          }
          return {
            totalPoints: state.totalPoints + award,
            pointLedger: [event, ...state.pointLedger],
            lastPointBurst: { amount: award, label: 'Theory Done', id: Date.now() },
            lessonProgress: {
              ...state.lessonProgress,
              [lessonId]: {
                ...prog,
                theoryWatched: true,
                pointsEarned: prog.pointsEarned + award,
              },
            },
          }
        })
      },

      markQuizGatePassed: (lessonId, gate) => {
        const lesson = LESSONS.find((l) => l.id === lessonId)
        if (!lesson) return
        set((state) => {
          const prog = state.lessonProgress[lessonId] ?? createInitialProgress()[lessonId]
          const nextGates = { ...(prog.quizGates ?? {}), [gate]: true }
          const passedCount = (['sprint', 'blind', 'spot', 'endurance'] as QuizGateKind[]).filter(
            (g) => nextGates[g]
          ).length
          const allThreePassed = passedCount >= 3
          const alreadyPassed = prog.theoryQuizPassed
          const award = allThreePassed && !alreadyPassed && !prog.theoryWatched ? lesson.goal.theoryPoints : 0

          const ledger =
            award > 0
              ? [
                  {
                    id: `${lessonId}-gate-${Date.now()}`,
                    lessonId,
                    kind: 'theory' as const,
                    label: `S${lessonId} Multi-Quiz Gate Cleared`,
                    points: award,
                    timestamp: Date.now(),
                  },
                  ...state.pointLedger,
                ]
              : state.pointLedger

          return {
            totalPoints: state.totalPoints + award,
            pointLedger: ledger,
            lastPointBurst:
              award > 0
                ? { amount: award, label: 'Multi-Quiz Gate Cleared!', id: Date.now() }
                : state.lastPointBurst,
            lessonProgress: {
              ...state.lessonProgress,
              [lessonId]: {
                ...prog,
                quizGates: nextGates,
                theoryQuizPassed: alreadyPassed || allThreePassed,
                theoryWatched: prog.theoryWatched || allThreePassed,
                pointsEarned: prog.pointsEarned + award,
              },
            },
          }
        })
      },

      passTheoryQuiz: (lessonId) => {
        get().markQuizGatePassed(lessonId, 'spot')
      },

      markSubStageMastered: (lessonId, subStageId) =>
        set((state) => {
          const prog = state.lessonProgress[lessonId] ?? createInitialProgress()[lessonId]
          const prev = prog.completedSubStages ?? []
          if (prev.includes(subStageId)) return state
          return {
            lessonProgress: {
              ...state.lessonProgress,
              [lessonId]: {
                ...prog,
                completedSubStages: [...prev, subStageId],
              },
            },
          }
        }),

      recordDrillResult: ({
        lessonId,
        subStageId,
        totalSubStages,
        mode,
        wpm,
        accuracy,
        mistakes,
        charactersTyped,
        durationSec,
      }) => {
        const lesson = LESSONS.find((l) => l.id === lessonId)!
        const state = get()
        const prog = state.lessonProgress[lessonId] ?? createInitialProgress()[lessonId]

        const goalMet = wpm >= lesson.goal.minWpm && accuracy >= lesson.goal.minAccuracy
        const bonusMet = goalMet && accuracy >= lesson.goal.bonusAccuracy
        const stars =
          bonusMet && (wpm >= lesson.goal.minWpm + 8 || accuracy >= 99)
            ? 5
            : bonusMet
            ? 4
            : goalMet
            ? 3
            : accuracy >= Math.max(70, lesson.goal.minAccuracy - 10)
            ? 2
            : 1

        // Persist sub-stage mastery ONLY when earning 4★+!
        const prevSubs = prog.completedSubStages ?? []
        const nextSubs =
          stars >= 4 && subStageId && !prevSubs.includes(subStageId)
            ? [...prevSubs, subStageId]
            : prevSubs
        const allSubStagesComplete =
          totalSubStages !== undefined ? nextSubs.length >= totalSubStages : stars >= 4

        const goalPointsAwarded =
          goalMet && allSubStagesComplete && !prog.goalAchieved ? lesson.goal.goalPoints : 0
        const bonusPointsAwarded =
          bonusMet && allSubStagesComplete && !prog.bonusAchieved ? lesson.goal.bonusPoints : 0
        const totalAwarded = goalPointsAwarded + bonusPointsAwarded

        const nextLessonId = lessonId + 1
        const hasNextLesson = LESSONS.some((l) => l.id === nextLessonId)
        const shouldUnlockNext =
          stars >= 4 &&
          allSubStagesComplete &&
          hasNextLesson &&
          !state.unlockedLessonIds.includes(nextLessonId)

        const newEvents: PointEvent[] = []
        if (goalPointsAwarded > 0) {
          newEvents.push({
            id: `${lessonId}-goal-${Date.now()}`,
            lessonId,
            kind: 'goal',
            label: `S${lessonId} Goal Met (${wpm} WPM · ${accuracy}%)`,
            points: goalPointsAwarded,
            timestamp: Date.now(),
          })
        }
        if (bonusPointsAwarded > 0) {
          newEvents.push({
            id: `${lessonId}-bonus-${Date.now() + 1}`,
            lessonId,
            kind: 'bonus',
            label: `S${lessonId} 4★+ Mastery Bonus (${accuracy}%)`,
            points: bonusPointsAwarded,
            timestamp: Date.now() + 1,
          })
        }

        const result: DrillResult = {
          lessonId,
          mode,
          wpm,
          accuracy,
          mistakes,
          charactersTyped,
          durationSec,
          goalMet,
          bonusMet,
          stars,
          newlyUnlockedLessonId: shouldUnlockNext ? nextLessonId : null,
          pointsAwarded: {
            goal: goalPointsAwarded,
            bonus: bonusPointsAwarded,
            total: totalAwarded,
          },
        }

        set({
          totalPoints: state.totalPoints + totalAwarded,
          pointLedger: [...newEvents, ...state.pointLedger],
          unlockedLessonIds: shouldUnlockNext
            ? [...state.unlockedLessonIds, nextLessonId]
            : state.unlockedLessonIds,
          lastPointBurst:
            totalAwarded > 0
              ? {
                  amount: totalAwarded,
                  label: shouldUnlockNext ? `Stage ${nextLessonId} Unlocked!` : 'Mastery Bonus!',
                  id: Date.now(),
                }
              : state.lastPointBurst,
          lastDrillResult: result,
          lessonProgress: {
            ...state.lessonProgress,
            [lessonId]: {
              ...prog,
              goalAchieved: prog.goalAchieved || (goalMet && allSubStagesComplete),
              bonusAchieved: prog.bonusAchieved || (bonusMet && allSubStagesComplete),
              bestWpm: Math.max(prog.bestWpm, wpm),
              bestAccuracy: Math.max(prog.bestAccuracy, accuracy),
              bestStars: Math.max(prog.bestStars ?? 0, stars),
              attempts: prog.attempts + 1,
              pointsEarned: prog.pointsEarned + totalAwarded,
              completedSubStages: nextSubs,
            },
          },
        })

        return result
      },

      resetAllProgress: () =>
        set({
          totalPoints: 0,
          pointLedger: [],
          unlockedLessonIds: [1],
          activeLessonId: 1,
          workspaceTab: 'video',
          lessonProgress: createInitialProgress(),
          keyStats: {},
          lockNotice: null,
          lastPointBurst: null,
          lastDrillResult: null,
        }),
    }),
    {
      name: 'typingmaster-v3-pdf',
      partialize: (state) => ({
        theme: state.theme,
        soundEnabled: state.soundEnabled,
        voiceEnabled: state.voiceEnabled,
        showHandsOverlay: state.showHandsOverlay,
        showFingerColors: state.showFingerColors,
        strictNoPeek: state.strictNoPeek,
        totalPoints: state.totalPoints,
        pointLedger: state.pointLedger,
        unlockedLessonIds: state.unlockedLessonIds,
        activeLessonId: state.activeLessonId,
        lessonProgress: state.lessonProgress,
        keyStats: state.keyStats,
      }),
    }
  )
)

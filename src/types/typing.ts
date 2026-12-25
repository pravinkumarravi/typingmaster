export type FingerId =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'left-thumb'
  | 'right-thumb'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky'

export type HandSide = 'left' | 'right'

export type ThemeMode = 'light' | 'dark'

export type WorkspaceTab = 'video' | 'quiz' | 'practice' | 'ledger'

export type PracticeMode = 'guided' | 'arcade'

export interface FingerMeta {
  id: FingerId
  label: string
  shortLabel: string
  hand: HandSide
  color: string
  softBg: string
  homeKey: string
}

export interface KeyDefinition {
  code: string
  key: string
  shiftKey?: string
  label: string
  shiftLabel?: string
  finger: FingerId
  width: number // multiplier in units (standard key = 1)
  row: number
  isHomeRow?: boolean
  isAnchor?: boolean
  // Normalized SVG center coordinates computed in keyboardMap
  cx: number
  cy: number
  x: number
  y: number
  w: number
  h: number
}

export interface CalloutPin {
  x: number // percentage 0..100
  y: number // percentage 0..100
  label: string
  color?: string
}

export interface VideoScene {
  id: string
  title: string
  durationSec: number
  caption: string
  narration: string
  visualType: 'illustration' | 'hand-demo'
  imageSrc?: string
  demoSequence?: string[] // key characters animated in sequence on keyboard + hands
  focusFingers?: FingerId[]
  focusKeys?: string[]
  pins?: CalloutPin[]
}

export interface TheoryPoint {
  title: string
  detail: string
  tip?: string
}

export interface TheoryQuiz {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

export interface LessonGoal {
  minWpm: number
  minAccuracy: number
  bonusAccuracy: number
  theoryPoints: number
  goalPoints: number
  bonusPoints: number
}

export interface Lesson {
  id: number
  slug: string
  title: string
  subtitle: string
  badge: string
  estimatedMinutes: number
  focusKeys: string[]
  unlockedKeys: string[]
  allowShift: boolean
  videoUrl: string // optional Google Veo MP4 path (auto-detected)
  posterImage: string
  goal: LessonGoal
  scenes: VideoScene[]
  theoryPoints: TheoryPoint[]
  commonMistake: string
  quiz: TheoryQuiz
  guidedDrill: string[]
  arcadeWords: string[]
  finalPassage: string
}

export type QuizGateKind = 'sprint' | 'blind' | 'spot' | 'endurance'

export interface LessonProgress {
  theoryWatched: boolean
  theoryQuizPassed: boolean
  goalAchieved: boolean
  bonusAchieved: boolean
  bestWpm: number
  bestAccuracy: number
  bestStars: number
  attempts: number
  pointsEarned: number
  quizGates: Partial<Record<QuizGateKind, boolean>>
  completedSubStages: string[]
}

export interface PointEvent {
  id: string
  lessonId: number
  kind: 'theory' | 'goal' | 'bonus'
  label: string
  points: number
  timestamp: number
}

export interface DrillResult {
  lessonId: number
  mode: PracticeMode
  wpm: number
  accuracy: number
  mistakes: number
  charactersTyped: number
  durationSec: number
  goalMet: boolean
  bonusMet: boolean
  stars: number
  newlyUnlockedLessonId: number | null
  pointsAwarded: {
    goal: number
    bonus: number
    total: number
  }
}

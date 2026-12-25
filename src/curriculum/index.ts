import curriculumRaw from './curriculum.json'

export interface SubStageDef {
  id: string
  label: string
  unlockedKeys: string[]
  allowShift?: boolean
  kind: 'drill' | 'word-gate'
  drillText?: string
  wordPool?: 'homeRow' | 'topRow' | 'bottomRow' | 'general' | 'tierB' | 'tierC'
  wordCount?: number
  prefixText?: string
}

export interface SpotMistakeItem {
  prompt: string
  shown: string
  options: string[]
  correctIndex: number
  explanation: string
}

export interface StageGoal {
  minWpm: number
  minAccuracy: number
  bonusAccuracy: number
  theoryPoints: number
  goalPoints: number
  bonusPoints: number
}

export interface CurriculumStage {
  id: number
  badge: string
  title: string
  subtitle: string
  unlockedKeys: string[]
  allowShift: boolean
  subStages: SubStageDef[]
  blindPhrase: string
  endurancePassage: string
  goal: StageGoal
}

export interface CurriculumData {
  version: string
  wordBank: {
    homeRow: string[]
    topRow: string[]
    bottomRow: string[]
    general: string[]
    tierB: string[]
    tierC: string[]
  }
  spotMistakeBank: Record<string, SpotMistakeItem[]>
  stages: CurriculumStage[]
}

export const CURRICULUM = curriculumRaw as unknown as CurriculumData
export const CURRICULUM_STAGES = CURRICULUM.stages
export const WORD_BANK = CURRICULUM.wordBank

export function getStageById(id: number): CurriculumStage {
  return CURRICULUM_STAGES.find((s) => s.id === id) ?? CURRICULUM_STAGES[0]
}

export function getSpotMistakeItems(stageId: number): SpotMistakeItem[] {
  return CURRICULUM.spotMistakeBank[String(stageId)] ?? CURRICULUM.spotMistakeBank['1']
}

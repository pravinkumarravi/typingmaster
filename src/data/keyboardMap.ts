import { FingerId, FingerMeta, KeyDefinition } from '../types/typing'

export const FINGER_META: Record<FingerId, FingerMeta> = {
  'left-pinky': {
    id: 'left-pinky',
    label: 'Left Pinky',
    shortLabel: 'L Pinky',
    hand: 'left',
    color: '#E85D75',
    softBg: 'rgba(232, 93, 117, 0.16)',
    homeKey: 'a',
  },
  'left-ring': {
    id: 'left-ring',
    label: 'Left Ring',
    shortLabel: 'L Ring',
    hand: 'left',
    color: '#F59E0B',
    softBg: 'rgba(245, 158, 11, 0.16)',
    homeKey: 's',
  },
  'left-middle': {
    id: 'left-middle',
    label: 'Left Middle',
    shortLabel: 'L Mid',
    hand: 'left',
    color: '#10B981',
    softBg: 'rgba(16, 185, 129, 0.16)',
    homeKey: 'd',
  },
  'left-index': {
    id: 'left-index',
    label: 'Left Index',
    shortLabel: 'L Index',
    hand: 'left',
    color: '#3B82F6',
    softBg: 'rgba(59, 130, 246, 0.16)',
    homeKey: 'f',
  },
  'left-thumb': {
    id: 'left-thumb',
    label: 'Left Thumb',
    shortLabel: 'L Thumb',
    hand: 'left',
    color: '#8B5CF6',
    softBg: 'rgba(139, 92, 246, 0.16)',
    homeKey: ' ',
  },
  'right-thumb': {
    id: 'right-thumb',
    label: 'Right Thumb',
    shortLabel: 'R Thumb',
    hand: 'right',
    color: '#8B5CF6',
    softBg: 'rgba(139, 92, 246, 0.16)',
    homeKey: ' ',
  },
  'right-index': {
    id: 'right-index',
    label: 'Right Index',
    shortLabel: 'R Index',
    hand: 'right',
    color: '#06B6D4',
    softBg: 'rgba(6, 182, 212, 0.16)',
    homeKey: 'j',
  },
  'right-middle': {
    id: 'right-middle',
    label: 'Right Middle',
    shortLabel: 'R Mid',
    hand: 'right',
    color: '#22C55E',
    softBg: 'rgba(34, 197, 94, 0.16)',
    homeKey: 'k',
  },
  'right-ring': {
    id: 'right-ring',
    label: 'Right Ring',
    shortLabel: 'R Ring',
    hand: 'right',
    color: '#F97316',
    softBg: 'rgba(249, 115, 22, 0.16)',
    homeKey: 'l',
  },
  'right-pinky': {
    id: 'right-pinky',
    label: 'Right Pinky',
    shortLabel: 'R Pinky',
    hand: 'right',
    color: '#EC4899',
    softBg: 'rgba(236, 72, 153, 0.16)',
    homeKey: ';',
  },
}

interface RawKey {
  code: string
  key: string
  shiftKey?: string
  label: string
  shiftLabel?: string
  finger: FingerId
  width?: number
  isHomeRow?: boolean
  isAnchor?: boolean
}

const RAW_ROWS: RawKey[][] = [
  [
    { code: 'Backquote', key: '`', shiftKey: '~', label: '`', shiftLabel: '~', finger: 'left-pinky' },
    { code: 'Digit1', key: '1', shiftKey: '!', label: '1', shiftLabel: '!', finger: 'left-pinky' },
    { code: 'Digit2', key: '2', shiftKey: '@', label: '2', shiftLabel: '@', finger: 'left-ring' },
    { code: 'Digit3', key: '3', shiftKey: '#', label: '3', shiftLabel: '#', finger: 'left-middle' },
    { code: 'Digit4', key: '4', shiftKey: '$', label: '4', shiftLabel: '$', finger: 'left-index' },
    { code: 'Digit5', key: '5', shiftKey: '%', label: '5', shiftLabel: '%', finger: 'left-index' },
    { code: 'Digit6', key: '6', shiftKey: '^', label: '6', shiftLabel: '^', finger: 'right-index' },
    { code: 'Digit7', key: '7', shiftKey: '&', label: '7', shiftLabel: '&', finger: 'right-index' },
    { code: 'Digit8', key: '8', shiftKey: '*', label: '8', shiftLabel: '*', finger: 'right-middle' },
    { code: 'Digit9', key: '9', shiftKey: '(', label: '9', shiftLabel: '(', finger: 'right-ring' },
    { code: 'Digit0', key: '0', shiftKey: ')', label: '0', shiftLabel: ')', finger: 'right-pinky' },
    { code: 'Minus', key: '-', shiftKey: '_', label: '-', shiftLabel: '_', finger: 'right-pinky' },
    { code: 'Equal', key: '=', shiftKey: '+', label: '=', shiftLabel: '+', finger: 'right-pinky' },
    { code: 'Backspace', key: 'Backspace', label: '⌫', finger: 'right-pinky', width: 2 },
  ],
  [
    { code: 'Tab', key: 'Tab', label: 'Tab', finger: 'left-pinky', width: 1.5 },
    { code: 'KeyQ', key: 'q', shiftKey: 'Q', label: 'Q', finger: 'left-pinky' },
    { code: 'KeyW', key: 'w', shiftKey: 'W', label: 'W', finger: 'left-ring' },
    { code: 'KeyE', key: 'e', shiftKey: 'E', label: 'E', finger: 'left-middle' },
    { code: 'KeyR', key: 'r', shiftKey: 'R', label: 'R', finger: 'left-index' },
    { code: 'KeyT', key: 't', shiftKey: 'T', label: 'T', finger: 'left-index' },
    { code: 'KeyY', key: 'y', shiftKey: 'Y', label: 'Y', finger: 'right-index' },
    { code: 'KeyU', key: 'u', shiftKey: 'U', label: 'U', finger: 'right-index' },
    { code: 'KeyI', key: 'i', shiftKey: 'I', label: 'I', finger: 'right-middle' },
    { code: 'KeyO', key: 'o', shiftKey: 'O', label: 'O', finger: 'right-ring' },
    { code: 'KeyP', key: 'p', shiftKey: 'P', label: 'P', finger: 'right-pinky' },
    { code: 'BracketLeft', key: '[', shiftKey: '{', label: '[', shiftLabel: '{', finger: 'right-pinky' },
    { code: 'BracketRight', key: ']', shiftKey: '}', label: ']', shiftLabel: '}', finger: 'right-pinky' },
    { code: 'Backslash', key: '\\', shiftKey: '|', label: '\\', shiftLabel: '|', finger: 'right-pinky', width: 1.5 },
  ],
  [
    { code: 'CapsLock', key: 'CapsLock', label: 'Caps', finger: 'left-pinky', width: 1.75 },
    { code: 'KeyA', key: 'a', shiftKey: 'A', label: 'A', finger: 'left-pinky', isHomeRow: true },
    { code: 'KeyS', key: 's', shiftKey: 'S', label: 'S', finger: 'left-ring', isHomeRow: true },
    { code: 'KeyD', key: 'd', shiftKey: 'D', label: 'D', finger: 'left-middle', isHomeRow: true },
    { code: 'KeyF', key: 'f', shiftKey: 'F', label: 'F', finger: 'left-index', isHomeRow: true, isAnchor: true },
    { code: 'KeyG', key: 'g', shiftKey: 'G', label: 'G', finger: 'left-index' },
    { code: 'KeyH', key: 'h', shiftKey: 'H', label: 'H', finger: 'right-index' },
    { code: 'KeyJ', key: 'j', shiftKey: 'J', label: 'J', finger: 'right-index', isHomeRow: true, isAnchor: true },
    { code: 'KeyK', key: 'k', shiftKey: 'K', label: 'K', finger: 'right-middle', isHomeRow: true },
    { code: 'KeyL', key: 'l', shiftKey: 'L', label: 'L', finger: 'right-ring', isHomeRow: true },
    { code: 'Semicolon', key: ';', shiftKey: ':', label: ';', shiftLabel: ':', finger: 'right-pinky', isHomeRow: true },
    { code: 'Quote', key: "'", shiftKey: '"', label: "'", shiftLabel: '"', finger: 'right-pinky' },
    { code: 'Enter', key: 'Enter', label: 'Enter ↵', finger: 'right-pinky', width: 2.25 },
  ],
  [
    { code: 'ShiftLeft', key: 'ShiftLeft', label: 'Shift', finger: 'left-pinky', width: 2.25 },
    { code: 'KeyZ', key: 'z', shiftKey: 'Z', label: 'Z', finger: 'left-pinky' },
    { code: 'KeyX', key: 'x', shiftKey: 'X', label: 'X', finger: 'left-ring' },
    { code: 'KeyC', key: 'c', shiftKey: 'C', label: 'C', finger: 'left-middle' },
    { code: 'KeyV', key: 'v', shiftKey: 'V', label: 'V', finger: 'left-index' },
    { code: 'KeyB', key: 'b', shiftKey: 'B', label: 'B', finger: 'left-index' },
    { code: 'KeyN', key: 'n', shiftKey: 'N', label: 'N', finger: 'right-index' },
    { code: 'KeyM', key: 'm', shiftKey: 'M', label: 'M', finger: 'right-index' },
    { code: 'Comma', key: ',', shiftKey: '<', label: ',', shiftLabel: '<', finger: 'right-middle' },
    { code: 'Period', key: '.', shiftKey: '>', label: '.', shiftLabel: '>', finger: 'right-ring' },
    { code: 'Slash', key: '/', shiftKey: '?', label: '/', shiftLabel: '?', finger: 'right-pinky' },
    { code: 'ShiftRight', key: 'ShiftRight', label: 'Shift', finger: 'right-pinky', width: 2.75 },
  ],
  [
    { code: 'ControlLeft', key: 'Control', label: 'Ctrl', finger: 'left-pinky', width: 1.5 },
    { code: 'AltLeft', key: 'Alt', label: 'Alt', finger: 'left-thumb', width: 1.25 },
    { code: 'Space', key: ' ', label: 'SPACE', finger: 'right-thumb', width: 6.75 },
    { code: 'AltRight', key: 'Alt', label: 'Alt', finger: 'right-thumb', width: 1.25 },
    { code: 'Fn', key: 'Fn', label: 'Fn', finger: 'right-pinky', width: 1.5 },
    { code: 'ControlRight', key: 'Control', label: 'Ctrl', finger: 'right-pinky', width: 2.75 },
  ],
]

// Exact geometry inside 1000 x 340 normalized keyboard coordinate space
export const KB_WIDTH = 1000
export const KB_HEIGHT = 338
const PADDING_X = 16
const PADDING_Y = 16
const GAP = 7
const TOTAL_UNITS = 15
const INNER_W = KB_WIDTH - PADDING_X * 2
const UNIT_W = (INNER_W - GAP * 14) / TOTAL_UNITS
const ROW_H = 54

export const KEYBOARD_ROWS: KeyDefinition[][] = RAW_ROWS.map((row, rowIndex) => {
  // Compute exact width scaling per row so all 5 rows align flush left & right
  const sumUnits = row.reduce((acc, k) => acc + (k.width ?? 1), 0)
  const totalGaps = GAP * (row.length - 1)
  const scale = (INNER_W - totalGaps) / sumUnits
  const y = PADDING_Y + rowIndex * (ROW_H + GAP)
  let x = PADDING_X

  return row.map((raw) => {
    const unit = raw.width ?? 1
    const w = unit * scale
    const def: KeyDefinition = {
      code: raw.code,
      key: raw.key,
      shiftKey: raw.shiftKey,
      label: raw.label,
      shiftLabel: raw.shiftLabel,
      finger: raw.finger,
      width: unit,
      row: rowIndex,
      isHomeRow: raw.isHomeRow,
      isAnchor: raw.isAnchor,
      x,
      y,
      w,
      h: ROW_H,
      cx: x + w / 2,
      cy: y + ROW_H / 2,
    }
    x += w + GAP
    return def
  })
})

export const ALL_KEYS: KeyDefinition[] = KEYBOARD_ROWS.flat()

export const UNIT_WIDTH_REF = UNIT_W

// Lookup helper for any character (lowercase, uppercase, symbol, space)
export function findKeyForChar(char: string): {
  keyDef: KeyDefinition | undefined
  needsShift: boolean
  shiftSide: 'ShiftLeft' | 'ShiftRight' | null
} {
  if (!char) return { keyDef: undefined, needsShift: false, shiftSide: null }
  if (char === ' ' || char === '␣') {
    return {
      keyDef: ALL_KEYS.find((k) => k.code === 'Space'),
      needsShift: false,
      shiftSide: null,
    }
  }
  const direct = ALL_KEYS.find((k) => k.key === char)
  if (direct) return { keyDef: direct, needsShift: false, shiftSide: null }

  const shifted = ALL_KEYS.find((k) => k.shiftKey === char)
  if (shifted) {
    // Opposite-hand shift rule!
    const isLeftHandKey = FINGER_META[shifted.finger].hand === 'left'
    return {
      keyDef: shifted,
      needsShift: true,
      shiftSide: isLeftHandKey ? 'ShiftRight' : 'ShiftLeft',
    }
  }

  return { keyDef: undefined, needsShift: false, shiftSide: null }
}

export function getHomePositionMap(): Record<FingerId, { x: number; y: number }> {
  const map = {} as Record<FingerId, { x: number; y: number }>
  for (const [id, meta] of Object.entries(FINGER_META) as [FingerId, FingerMeta][]) {
    if (id === 'left-thumb') {
      const sp = ALL_KEYS.find((k) => k.code === 'Space')!
      map[id] = { x: sp.cx - 88, y: sp.cy + 4 }
    } else if (id === 'right-thumb') {
      const sp = ALL_KEYS.find((k) => k.code === 'Space')!
      map[id] = { x: sp.cx + 88, y: sp.cy + 4 }
    } else {
      const k = ALL_KEYS.find((item) => item.key === meta.homeKey)!
      map[id] = { x: k.cx, y: k.cy + 2 }
    }
  }
  return map
}

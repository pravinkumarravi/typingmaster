import React, { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import {
  ALL_KEYS,
  FINGER_META,
  findKeyForChar,
  getHomePositionMap,
  KB_HEIGHT,
  KB_WIDTH,
  KEYBOARD_ROWS,
} from '../data/keyboardMap'
import { FingerId, KeyDefinition } from '../types/typing'

interface InteractiveKeyboardProps {
  /** Next expected character to press */
  targetChar?: string
  /** Optional key currently pressed by user (code or single char) */
  pressedCode?: string | null
  /** Optional wrong key pressed briefly to flash coral */
  wrongCode?: string | null
  /** Highlight a set of lesson focus keys */
  focusKeys?: string[]
  /** Highlight a set of focus fingers */
  focusFingers?: FingerId[]
  /** Show translucent animated hands hovering over keyboard */
  showHands?: boolean
  /** Color-code keys by assigned finger */
  showFingerColors?: boolean
  /** Strict No-Peek Mode: hide key labels and show finger colors only on error */
  noPeek?: boolean
  /** Highlight F and J tactile bumps strongly */
  emphasizeAnchors?: boolean
  /** Auto-animate target finger tapping smoothly (used in demo stage) */
  demoStrikeTrigger?: number
  /** Compact mode for embedding inside video cinema stage */
  compact?: boolean
  /** Fit tightly inside remaining flex height with zero scroll */
  fitHeight?: boolean
  /** Hide legend strip to save vertical pixels in tight viewports */
  hideLegend?: boolean
  /** Theme flag for crisp SVG contrast */
  isDark?: boolean
  /** Optional click callback to simulate keypress on touch devices */
  onKeyClick?: (keyDef: KeyDefinition) => void
}

const KNUCKLE_BASE: Record<FingerId, { x: number; y: number; radius: number }> = {
  'left-pinky': { x: 156, y: 294, radius: 13 },
  'left-ring': { x: 222, y: 280, radius: 14 },
  'left-middle': { x: 287, y: 274, radius: 15 },
  'left-index': { x: 353, y: 282, radius: 15 },
  'left-thumb': { x: 396, y: 344, radius: 16 },
  'right-thumb': { x: 528, y: 344, radius: 16 },
  'right-index': { x: 551, y: 282, radius: 15 },
  'right-middle': { x: 617, y: 274, radius: 15 },
  'right-ring': { x: 683, y: 280, radius: 14 },
  'right-pinky': { x: 749, y: 294, radius: 13 },
}

export const InteractiveKeyboard: React.FC<InteractiveKeyboardProps> = ({
  targetChar,
  pressedCode,
  wrongCode,
  focusKeys = [],
  focusFingers = [],
  showHands = true,
  showFingerColors = true,
  noPeek = false,
  emphasizeAnchors = false,
  demoStrikeTrigger = 0,
  compact = false,
  fitHeight = false,
  hideLegend = false,
  isDark = true,
  onKeyClick,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const homePositions = useMemo(() => getHomePositionMap(), [])
  const fingerCoordsRef = useRef<Record<FingerId, { x: number; y: number }>>({
    ...homePositions,
  })
  const fingerElRefs = useRef<Partial<Record<FingerId, SVGLineElement | null>>>({})
  const tipElRefs = useRef<Partial<Record<FingerId, SVGGElement | null>>>({})
  const rippleRef = useRef<SVGCircleElement | null>(null)

  const targetInfo = useMemo(() => findKeyForChar(targetChar ?? ''), [targetChar])
  const targetKeyDef = targetInfo.keyDef
  const shiftKeyDef = useMemo(
    () => (targetInfo.shiftSide ? ALL_KEYS.find((k) => k.code === targetInfo.shiftSide) : undefined),
    [targetInfo.shiftSide]
  )

  const focusKeySet = useMemo(() => new Set(focusKeys.map((k) => k.toLowerCase())), [focusKeys])
  const focusFingerSet = useMemo(() => new Set(focusFingers), [focusFingers])

  // Compute desired resting/target coordinates for every finger
  const desiredTargets = useMemo(() => {
    const next = { ...homePositions }
    if (targetKeyDef) {
      next[targetKeyDef.finger] = { x: targetKeyDef.cx, y: targetKeyDef.cy + 1 }
    }
    if (shiftKeyDef) {
      next[shiftKeyDef.finger] = { x: shiftKeyDef.cx, y: shiftKeyDef.cy + 1 }
    }
    return next
  }, [homePositions, targetKeyDef, shiftKeyDef])

  // Smooth GSAP finger glide whenever target changes
  useEffect(() => {
    if (!showHands) return
    const fingers = Object.keys(FINGER_META) as FingerId[]

    fingers.forEach((fid) => {
      const target = desiredTargets[fid]
      const current = fingerCoordsRef.current[fid]
      const lineEl = fingerElRefs.current[fid]
      const tipEl = tipElRefs.current[fid]
      const isTarget =
        targetKeyDef?.finger === fid || shiftKeyDef?.finger === fid

      if (!lineEl || !tipEl) return

      gsap.to(current, {
        x: target.x,
        y: target.y,
        duration: isTarget ? 0.34 : 0.28,
        ease: isTarget ? 'power3.out' : 'power2.out',
        overwrite: 'auto',
        onUpdate: () => {
          const base = KNUCKLE_BASE[fid]
          lineEl.setAttribute('x2', String(current.x))
          lineEl.setAttribute('y2', String(current.y))
          lineEl.setAttribute('x1', String(base.x))
          lineEl.setAttribute('y1', String(base.y))
          tipEl.setAttribute('transform', `translate(${current.x}, ${current.y})`)
        },
      })
    })
  }, [desiredTargets, showHands, targetKeyDef, shiftKeyDef])

  // GSAP tactile key strike ripple when demoStrikeTrigger fires or key pressed
  useEffect(() => {
    if (!demoStrikeTrigger && !pressedCode) return
    const activeKey =
      (pressedCode ? ALL_KEYS.find((k) => k.code === pressedCode) : undefined) || targetKeyDef
    if (!activeKey || !svgRef.current) return

    const keyGroup = svgRef.current.querySelector(`[data-key-code="${activeKey.code}"]`)
    if (keyGroup) {
      gsap.fromTo(
        keyGroup,
        { y: 0 },
        {
          y: 3.5,
          duration: 0.08,
          yoyo: true,
          repeat: 1,
          ease: 'power2.out',
          overwrite: 'auto',
        }
      )
    }

    if (rippleRef.current) {
      const color = FINGER_META[activeKey.finger].color
      rippleRef.current.setAttribute('cx', String(activeKey.cx))
      rippleRef.current.setAttribute('cy', String(activeKey.cy))
      rippleRef.current.setAttribute('stroke', color)
      gsap.fromTo(
        rippleRef.current,
        { attr: { r: 8 }, opacity: 0.9 },
        { attr: { r: 38 }, opacity: 0, duration: 0.45, ease: 'power2.out', overwrite: 'auto' }
      )
    }
  }, [demoStrikeTrigger, pressedCode, targetKeyDef])

  // GSAP subtle shake on wrong key press
  useEffect(() => {
    if (!wrongCode || !svgRef.current) return
    const wrongEl = svgRef.current.querySelector(`[data-key-code="${wrongCode}"]`)
    if (wrongEl) {
      gsap.fromTo(
        wrongEl,
        { x: -4 },
        { x: 0, duration: 0.3, ease: 'elastic.out(2, 0.25)', overwrite: 'auto' }
      )
    }
  }, [wrongCode])

  const targetHome = targetKeyDef ? homePositions[targetKeyDef.finger] : null
  const showReachArc =
    targetKeyDef &&
    targetHome &&
    Math.hypot(targetKeyDef.cx - targetHome.x, targetKeyDef.cy - targetHome.y) > 16

  const chassisFill = isDark ? '#101520' : '#DFDAD0'
  const chassisStroke = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(24,26,31,0.16)'
  const keyBaseFill = isDark ? '#1D2434' : '#FFFFFF'
  const keySideFill = isDark ? '#0B0F17' : '#C9C3B6'
  const keyTextColor = isDark ? '#E6EBF5' : '#1E222B'

  return (
    <div className={fitHeight ? 'w-full h-full min-h-0 flex flex-col items-center justify-center select-none' : 'w-full select-none'}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${KB_WIDTH} ${KB_HEIGHT + (showHands ? 82 : 12)}`}
        preserveAspectRatio="xMidYMid meet"
        className={
          fitHeight
            ? 'w-full h-full max-w-[980px] min-h-0 flex-1 block'
            : `w-full h-auto block ${compact ? 'max-h-[300px]' : ''}`
        }
        role="img"
        aria-label="Interactive touch typing mechanical keyboard with animated finger placement guide"
      >
        <defs>
          <filter id="targetGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="handPalmGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isDark ? '#CBD5E1' : '#334155'} stopOpacity={isDark ? 0.16 : 0.11} />
            <stop offset="100%" stopColor={isDark ? '#64748B' : '#0F172A'} stopOpacity={isDark ? 0.04 : 0.04} />
          </linearGradient>
        </defs>

        {/* Mechanical Keyboard Chassis */}
        <rect
          x="2"
          y="2"
          width={KB_WIDTH - 4}
          height={KB_HEIGHT - 4}
          rx="20"
          fill={chassisFill}
          stroke={chassisStroke}
          strokeWidth="2"
        />

        {/* Subtle Inner Deck Bevel */}
        <rect
          x="10"
          y="10"
          width={KB_WIDTH - 20}
          height={KB_HEIGHT - 20}
          rx="14"
          fill={isDark ? '#0B0F18' : '#D5CFC3'}
          opacity="0.7"
        />

        {/* All Keys */}
        {KEYBOARD_ROWS.map((row, rIdx) => (
          <g key={rIdx}>
            {row.map((k) => {
              const meta = FINGER_META[k.finger]
              const isTarget = targetKeyDef?.code === k.code || shiftKeyDef?.code === k.code
              const isPressed = pressedCode === k.code
              const isWrong = wrongCode === k.code
              const isFocus =
                focusKeySet.has(k.key.toLowerCase()) ||
                focusKeySet.has(k.code.toLowerCase()) ||
                focusFingerSet.has(k.finger)

              const showLabels = !noPeek || k.isAnchor
              const fillColor = isWrong
                ? '#EF4444'
                : isTarget && !noPeek
                ? meta.color
                : keyBaseFill

              const tintOpacity =
                isTarget && !noPeek
                  ? 0
                  : isWrong
                  ? 0
                  : noPeek
                  ? wrongCode
                    ? isFocus
                      ? 0.25
                      : 0
                    : 0
                  : showFingerColors
                  ? isFocus
                    ? 0.22
                    : 0.11
                  : 0
              const borderStroke = isWrong
                ? '#FCA5A5'
                : isTarget && !noPeek
                ? '#FFFFFF'
                : isFocus && showFingerColors && (!noPeek || wrongCode)
                ? meta.color
                : isDark
                ? 'rgba(255,255,255,0.09)'
                : 'rgba(24,26,31,0.14)'

              return (
                <g
                  key={k.code}
                  data-key-code={k.code}
                  className={onKeyClick ? 'cursor-pointer' : ''}
                  onClick={() => onKeyClick?.(k)}
                >
                  {/* 3D Side Shadow Base */}
                  <rect
                    x={k.x}
                    y={k.y + 4}
                    width={k.w}
                    height={k.h}
                    rx="9"
                    fill={isTarget ? meta.color : isWrong ? '#991B1B' : keySideFill}
                    opacity={isTarget ? 0.45 : 1}
                  />

                  {/* Keycap Face */}
                  <rect
                    x={k.x}
                    y={k.y + (isPressed ? 2.5 : 0)}
                    width={k.w}
                    height={k.h}
                    rx="9"
                    fill={fillColor}
                    stroke={borderStroke}
                    strokeWidth={isTarget ? 2.5 : isFocus ? 1.5 : 1}
                    filter={isTarget ? 'url(#targetGlow)' : undefined}
                  />

                  {/* Finger Color Tint Overlay */}
                  {tintOpacity > 0 && (
                    <rect
                      x={k.x + 1}
                      y={k.y + 1 + (isPressed ? 2.5 : 0)}
                      width={k.w - 2}
                      height={k.h - 2}
                      rx="8"
                      fill={meta.color}
                      opacity={tintOpacity}
                    />
                  )}

                  {/* Home Row Subtle Underline Accent */}
                  {k.isHomeRow && !isTarget && (
                    <rect
                      x={k.x + 10}
                      y={k.y + k.h - 6 + (isPressed ? 2.5 : 0)}
                      width={k.w - 20}
                      height="3"
                      rx="1.5"
                      fill={meta.color}
                      opacity={emphasizeAnchors && k.isAnchor ? 0.95 : 0.45}
                    />
                  )}

                  {/* Raised Tactile Bump on F and J */}
                  {k.isAnchor && (
                    <rect
                      x={k.cx - 10}
                      y={k.y + k.h - 11 + (isPressed ? 2.5 : 0)}
                      width="20"
                      height="3.5"
                      rx="2"
                      fill={isTarget ? '#FFFFFF' : meta.color}
                      className={emphasizeAnchors ? 'tactile-pulse' : ''}
                    />
                  )}

                  {/* Shift secondary glyph */}
                  {k.shiftLabel && showLabels && (
                    <text
                      x={k.x + 10}
                      y={k.y + 16 + (isPressed ? 2.5 : 0)}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fill={isTarget || isWrong ? '#FFFFFF' : keyTextColor}
                      opacity={isTarget ? 0.9 : 0.48}
                    >
                      {k.shiftLabel}
                    </text>
                  )}

                  {/* Primary Label (hidden in Strict No-Peek mode except F & J bumps!) */}
                  {showLabels && (
                    <text
                      x={k.cx}
                      y={k.cy + (k.shiftLabel ? 8 : 5) + (isPressed ? 2.5 : 0)}
                      textAnchor="middle"
                      fontSize={k.label.length > 2 ? 12 : 16}
                      fontWeight={isTarget && !noPeek ? '800' : '600'}
                      fontFamily="JetBrains Mono, monospace"
                      fill={(isTarget && !noPeek) || isWrong ? '#FFFFFF' : keyTextColor}
                      opacity={(isTarget && !noPeek) || isWrong || isFocus || !showFingerColors ? 1 : 0.85}
                    >
                      {k.label}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        ))}

        {/* GSAP Strike Ripple Ring */}
        <circle
          ref={rippleRef}
          cx="-100"
          cy="-100"
          r="8"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="3"
          opacity="0"
          pointerEvents="none"
        />

        {/* Reach Arc Guide Line when target key is off home row */}
        {showReachArc && targetKeyDef && targetHome && (
          <path
            d={`M ${targetHome.x} ${targetHome.y} Q ${(targetHome.x + targetKeyDef.cx) / 2} ${
              Math.min(targetHome.y, targetKeyDef.cy) - 24
            } ${targetKeyDef.cx} ${targetKeyDef.cy}`}
            fill="none"
            stroke={FINGER_META[targetKeyDef.finger].color}
            strokeWidth="2.5"
            strokeDasharray="5 5"
            opacity="0.85"
            pointerEvents="none"
          />
        )}

        {/* Translucent Ergonomic Animated Hands Overlay */}
        {showHands && (
          <g pointerEvents="none" className="transition-opacity duration-300">
            {/* Left Palm Silhouette (aligned to A-S-D-F: 156..353) */}
            <path
              d="M 136 292 C 132 265, 214 250, 353 268 C 390 273, 408 315, 392 368 L 364 416 L 188 416 C 164 375, 140 332, 136 292 Z"
              fill="url(#handPalmGrad)"
              stroke={isDark ? 'rgba(226,232,240,0.22)' : 'rgba(15,23,42,0.18)'}
              strokeWidth="1.5"
            />
            {/* Right Palm Silhouette (aligned to J-K-L-;: 551..749) */}
            <path
              d="M 769 292 C 773 265, 691 250, 552 268 C 515 273, 497 315, 513 368 L 541 416 L 717 416 C 741 375, 765 332, 769 292 Z"
              fill="url(#handPalmGrad)"
              stroke={isDark ? 'rgba(226,232,240,0.22)' : 'rgba(15,23,42,0.18)'}
              strokeWidth="1.5"
            />

            {/* Subtle Left/Right Hand Labels at Wrists */}
            <text
              x="266"
              y="398"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              letterSpacing="2"
              fill={isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.42)'}
            >
              LEFT HAND
            </text>
            <text
              x="638"
              y="398"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              letterSpacing="2"
              fill={isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.42)'}
            >
              RIGHT HAND
            </text>

            {/* 10 Articulated GSAP-Animated Fingers */}
            {(Object.keys(FINGER_META) as FingerId[]).map((fid) => {
              const meta = FINGER_META[fid]
              const base = KNUCKLE_BASE[fid]
              const pos = homePositions[fid]
              const isActive =
                targetKeyDef?.finger === fid || shiftKeyDef?.finger === fid
              const isFocused = focusFingerSet.has(fid)

              return (
                <g key={fid}>
                  {/* Translucent Finger Segment */}
                  <line
                    ref={(el) => {
                      fingerElRefs.current[fid] = el
                    }}
                    x1={base.x}
                    y1={base.y}
                    x2={pos.x}
                    y2={pos.y}
                    stroke={isActive ? meta.color : isDark ? '#CBD5E1' : '#334155'}
                    strokeWidth={base.radius * 1.45}
                    strokeLinecap="round"
                    opacity={isActive ? 0.56 : isFocused ? 0.34 : 0.19}
                  />
                  {/* Fingertip Halo & Indicator */}
                  <g
                    ref={(el) => {
                      tipElRefs.current[fid] = el
                    }}
                    transform={`translate(${pos.x}, ${pos.y})`}
                  >
                    {isActive && (
                      <circle
                        r="21"
                        fill={meta.color}
                        opacity="0.28"
                        className="animate-ping"
                      />
                    )}
                    <circle
                      r={isActive ? 11 : 8}
                      fill={meta.color}
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 2.5 : 1.5}
                      opacity={isActive ? 0.96 : isFocused ? 0.72 : 0.45}
                    />
                  </g>
                </g>
              )
            })}
          </g>
        )}
      </svg>

      {/* Compact Finger Ownership Legend Bar */}
      {showFingerColors && !hideLegend && (
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-2 text-[10px] font-medium shrink-0">
          {(
            [
              'left-pinky',
              'left-ring',
              'left-middle',
              'left-index',
              'right-thumb',
              'right-index',
              'right-middle',
              'right-ring',
              'right-pinky',
            ] as FingerId[]
          ).map((fid) => {
            const meta = FINGER_META[fid]
            const isActive = targetKeyDef?.finger === fid || shiftKeyDef?.finger === fid
            return (
              <span
                key={fid}
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 transition-all ${
                  isActive
                    ? 'scale-105 ring-1 ring-white/40 font-bold text-white shadow-sm'
                    : 'opacity-75 text-[var(--text-secondary)]'
                }`}
                style={isActive ? { backgroundColor: meta.color } : undefined}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: isActive ? '#FFFFFF' : meta.color }}
                />
                {fid === 'right-thumb' ? 'Thumbs (Space)' : meta.shortLabel}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}

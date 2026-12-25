import React, { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { FINGER_META, findKeyForChar } from '../data/keyboardMap'
import { useTypingStore } from '../store/useTypingStore'
import { Lesson } from '../types/typing'
import { assetUrl } from '../utils/assetUrl'
import { speakText, stopSpeaking } from '../utils/sound'
import { InteractiveKeyboard } from './InteractiveKeyboard'
import { CheckmarkLottie } from './CheckmarkLottie'

interface InlineVideoTheoryStudioProps {
  lesson: Lesson
  onProceedNext?: () => void
}

export const InlineVideoTheoryStudio: React.FC<InlineVideoTheoryStudioProps> = ({
  lesson,
  onProceedNext,
}) => {
  const voiceEnabled = useTypingStore((s) => s.voiceEnabled)
  const toggleVoice = useTypingStore((s) => s.toggleVoice)
  const progress = useTypingStore((s) => s.lessonProgress[lesson.id])
  const markTheoryWatched = useTypingStore((s) => s.markTheoryWatched)

  const [hasVeoVideo, setHasVeoVideo] = useState(false)
  const [sourceMode, setSourceMode] = useState<'interactive' | 'veo'>('interactive')
  const [hasStudioAudio, setHasStudioAudio] = useState(false)

  const [sceneIndex, setSceneIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [elapsedInScene, setElapsedInScene] = useState(0)
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1)

  const [demoStep, setDemoStep] = useState(0)
  const [strikeTick, setStrikeTick] = useState(0)

  const imageRef = useRef<HTMLImageElement | null>(null)
  const pinsRef = useRef<HTMLDivElement | null>(null)
  const captionRef = useRef<HTMLDivElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const currentScene = lesson.scenes[sceneIndex] ?? lesson.scenes[0]
  const totalDuration = useMemo(
    () => lesson.scenes.reduce((acc, s) => acc + s.durationSec, 0),
    [lesson.scenes]
  )
  const sceneStartOffset = useMemo(
    () => lesson.scenes.slice(0, sceneIndex).reduce((acc, s) => acc + s.durationSec, 0),
    [lesson.scenes, sceneIndex]
  )
  const overallProgressSec = sceneStartOffset + elapsedInScene

  const stopAllAudio = () => {
    stopSpeaking()
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
  }

  const playSceneAudio = (sceneId: string, fallbackText: string, rate: number) => {
    stopAllAudio()
    const audio = new Audio(assetUrl(`/audio/${sceneId}.wav`))
    audio.playbackRate = Math.min(1.3, Math.max(0.75, rate))
    audioRef.current = audio
    audio
      .play()
      .then(() => setHasStudioAudio(true))
      .catch(() => {
        setHasStudioAudio(false)
        speakText(fallbackText, rate)
      })
  }

  useEffect(() => {
    setSceneIndex(0)
    setElapsedInScene(0)
    setDemoStep(0)
    setIsPlaying(false)
    stopAllAudio()

    let active = true
    fetch(lesson.videoUrl, { method: 'HEAD' })
      .then((res) => {
        if (!active) return
        const ct = res.headers.get('content-type') ?? ''
        const ok = res.ok && ct.includes('video')
        setHasVeoVideo(ok)
        setSourceMode(ok ? 'veo' : 'interactive')
      })
      .catch(() => {
        if (!active) return
        setHasVeoVideo(false)
        setSourceMode('interactive')
      })

    return () => {
      active = false
      stopAllAudio()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id, lesson.videoUrl])

  useEffect(() => {
    if (sourceMode !== 'interactive') return
    if (imageRef.current) {
      gsap.killTweensOf(imageRef.current)
      gsap.fromTo(
        imageRef.current,
        { scale: 1.0, opacity: 0.45, x: 0 },
        {
          scale: 1.07,
          opacity: 1,
          x: sceneIndex % 2 === 0 ? -10 : 10,
          duration: Math.max(4, currentScene.durationSec / speed),
          ease: 'none',
        }
      )
    }
    if (pinsRef.current) {
      const pins = pinsRef.current.querySelectorAll('.callout-pin')
      gsap.fromTo(
        pins,
        { scale: 0.65, opacity: 0, y: 10 },
        {
          scale: 1,
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.22,
          delay: 0.2,
          ease: 'back.out(1.6)',
        }
      )
    }
    if (captionRef.current) {
      gsap.fromTo(
        captionRef.current,
        { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      )
    }
    if (isPlaying && voiceEnabled) {
      playSceneAudio(currentScene.id, currentScene.narration, speed)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneIndex, sourceMode, currentScene, isPlaying, voiceEnabled, speed])

  useEffect(() => {
    if (!isPlaying || sourceMode !== 'interactive') return
    const intervalMs = 100
    const timer = window.setInterval(() => {
      setElapsedInScene((prev) => {
        const next = prev + (intervalMs / 1000) * speed
        if (next >= currentScene.durationSec) {
          const audioStillPlaying =
            voiceEnabled &&
            audioRef.current &&
            !audioRef.current.paused &&
            !audioRef.current.ended
          if (audioStillPlaying) return currentScene.durationSec

          if (sceneIndex < lesson.scenes.length - 1) {
            setSceneIndex((s) => s + 1)
            setDemoStep(0)
            return 0
          }
          setIsPlaying(false)
          markTheoryWatched(lesson.id)
          return currentScene.durationSec
        }
        return next
      })
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [isPlaying, sourceMode, speed, voiceEnabled, currentScene.durationSec, sceneIndex, lesson.scenes.length, lesson.id, markTheoryWatched])

  useEffect(() => {
    if (currentScene.visualType !== 'hand-demo' || !currentScene.demoSequence?.length) return
    const beatMs = Math.max(450, Math.round(920 / speed))
    const timer = window.setInterval(() => {
      setDemoStep((s) => (s + 1) % currentScene.demoSequence!.length)
      setStrikeTick((t) => t + 1)
    }, isPlaying ? beatMs : 1300)
    return () => window.clearInterval(timer)
  }, [currentScene, isPlaying, speed])

  const activeDemoChar =
    currentScene.visualType === 'hand-demo' && currentScene.demoSequence?.length
      ? currentScene.demoSequence[demoStep % currentScene.demoSequence.length]
      : undefined
  const activeDemoKeyInfo = activeDemoChar ? findKeyForChar(activeDemoChar) : null
  const activeDemoFingerMeta = activeDemoKeyInfo?.keyDef
    ? FINGER_META[activeDemoKeyInfo.keyDef.finger]
    : null

  const handleTogglePlay = () => {
    if (!isPlaying && sceneIndex === lesson.scenes.length - 1 && elapsedInScene >= currentScene.durationSec - 0.1) {
      setSceneIndex(0)
      setElapsedInScene(0)
      setDemoStep(0)
    }
    const next = !isPlaying
    setIsPlaying(next)
    if (!next) {
      stopAllAudio()
    } else if (voiceEnabled) {
      playSceneAudio(currentScene.id, currentScene.narration, speed)
    }
  }

  const handleScrub = (targetSec: number) => {
    let acc = 0
    for (let i = 0; i < lesson.scenes.length; i++) {
      const dur = lesson.scenes[i].durationSec
      if (targetSec <= acc + dur || i === lesson.scenes.length - 1) {
        setSceneIndex(i)
        setElapsedInScene(Math.max(0, Math.min(dur, targetSec - acc)))
        setDemoStep(0)
        break
      }
      acc += dur
    }
  }

  const handleRestart = () => {
    setSceneIndex(0)
    setElapsedInScene(0)
    setDemoStep(0)
    setIsPlaying(true)
    if (voiceEnabled) {
      playSceneAudio(lesson.scenes[0].id, lesson.scenes[0].narration, speed)
    }
  }

  const videoFinished =
    sceneIndex === lesson.scenes.length - 1 &&
    elapsedInScene >= currentScene.durationSec - 0.25 &&
    !isPlaying

  // Hands-free Space / Enter controls on the video stage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (e.key === 'Enter') {
        e.preventDefault()
        stopAllAudio()
        onProceedNext?.()
        return
      }
      if (e.key === ' ') {
        e.preventDefault()
        if (videoFinished || (!isPlaying && progress?.theoryWatched && elapsedInScene === 0)) {
          stopAllAudio()
          onProceedNext?.()
        } else {
          handleTogglePlay()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoFinished, isPlaying, elapsedInScene, progress?.theoryWatched, onProceedNext, sceneIndex, speed, voiceEnabled])

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec))
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
  }

  return (
    <div className="h-full min-h-0 p-3 sm:p-4 grid lg:grid-cols-12 gap-3.5 overflow-hidden">
      {/* Left: Full-Height Inline Video & GSAP Hand-Placement Stage */}
      <div className="lg:col-span-8 xl:col-span-9 min-h-0 flex flex-col studio-card rounded-2xl overflow-hidden">
        <div className="relative flex-1 min-h-0 bg-[#0B0F18] overflow-hidden">
          {sourceMode === 'veo' && hasVeoVideo ? (
            <video
              key={lesson.videoUrl}
              src={lesson.videoUrl}
              poster={lesson.posterImage}
              controls
              playsInline
              onEnded={() => markTheoryWatched(lesson.id)}
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              {currentScene.visualType === 'illustration' && currentScene.imageSrc ? (
                <div className="relative w-full h-full overflow-hidden">
                  <img
                    ref={imageRef}
                    src={currentScene.imageSrc}
                    alt={currentScene.title}
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080B12]/95 via-transparent to-[#080B12]/40 pointer-events-none" />

                  <div ref={pinsRef} className="absolute inset-0 pointer-events-none">
                    {currentScene.pins?.map((pin, idx) => (
                      <div
                        key={idx}
                        className="callout-pin absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5"
                        style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      >
                        <span className="relative flex h-3 w-3">
                          <span
                            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                            style={{ backgroundColor: pin.color ?? '#38BDF8' }}
                          />
                          <span
                            className="relative inline-flex rounded-full h-3 w-3 ring-2 ring-white"
                            style={{ backgroundColor: pin.color ?? '#38BDF8' }}
                          />
                        </span>
                        <span className="hidden sm:inline-block rounded-md bg-slate-950/85 backdrop-blur-md border border-white/15 px-2 py-0.5 text-[11px] font-bold text-white shadow-lg whitespace-nowrap">
                          {pin.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="relative w-full h-full flex flex-col justify-between bg-[radial-gradient(circle_at_50%_15%,#1A233A_0%,#0B0F18_72%)] px-4 pt-12 pb-24">
                  <div className="flex items-center justify-center gap-3 shrink-0">
                    {activeDemoChar && (
                      <div
                        className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold text-white shadow-lg border border-white/20"
                        style={{ backgroundColor: activeDemoFingerMeta?.color ?? '#3B82F6' }}
                      >
                        <span className="uppercase tracking-wide opacity-90">
                          {activeDemoFingerMeta?.label ?? 'Finger'}
                        </span>
                        <span>→</span>
                        <span className="font-mono text-sm bg-black/25 px-2 py-0.5 rounded">
                          {activeDemoChar === ' ' ? 'SPACE' : activeDemoChar}
                        </span>
                      </div>
                    )}
                    {currentScene.demoSequence && (
                      <div className="hidden md:flex items-center gap-1 bg-white/5 border border-white/10 rounded-full px-2 py-1">
                        {currentScene.demoSequence.slice(0, 10).map((ch, idx) => {
                          const isCur = idx === demoStep % Math.min(10, currentScene.demoSequence!.length)
                          return (
                            <span
                              key={idx}
                              className={`font-mono text-[11px] w-5 h-5 flex items-center justify-center rounded transition ${
                                isCur ? 'bg-sky-500 text-white font-bold scale-110' : 'text-slate-400'
                              }`}
                            >
                              {ch === ' ' ? '␣' : ch}
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-h-0 flex items-center justify-center mt-2">
                    <InteractiveKeyboard
                      targetChar={activeDemoChar}
                      focusKeys={currentScene.focusKeys ?? lesson.focusKeys}
                      focusFingers={currentScene.focusFingers}
                      showHands={true}
                      showFingerColors={true}
                      emphasizeAnchors={lesson.id === 1}
                      demoStrikeTrigger={strikeTick}
                      fitHeight={true}
                      hideLegend={true}
                      isDark={true}
                    />
                  </div>
                </div>
              )}

              {/* Top Overlay Badges */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-semibold text-white">
                  <span className="h-2 w-2 rounded-full bg-sky-400 animate-pulse" />
                  <span>{currentScene.title}</span>
                </div>
                <span className="rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  {hasStudioAudio ? 'Google AI Audio + GSAP' : 'GSAP Motion'} · {sceneIndex + 1}/{lesson.scenes.length}
                </span>
              </div>

              {/* Center Play / Proceed Prompt when idle */}
              {!isPlaying && elapsedInScene === 0 && (
                <button
                  onClick={handleTogglePlay}
                  aria-label="Play guided lesson video"
                  className="group absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/10 transition"
                >
                  <span className="btn-3d flex items-center gap-2.5 rounded-full bg-sky-500 text-white px-6 py-3 font-bold text-sm">
                    <Play className="h-4 w-4 fill-current" />
                    Play Lesson {lesson.id}
                    <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                      SPACE
                    </kbd>
                  </span>
                </button>
              )}

              {videoFinished && (
                <button
                  onClick={() => {
                    stopAllAudio()
                    onProceedNext?.()
                  }}
                  className="group absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 backdrop-blur-[2px] transition"
                >
                  <CheckmarkLottie size={110} />
                  <span className="btn-3d flex items-center gap-2.5 rounded-full bg-emerald-500 text-white px-6 py-3 font-extrabold text-sm">
                    Continue to Quick Check
                    <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
                      SPACE
                    </kbd>
                  </span>
                </button>
              )}

              {/* Bottom Caption + Transport Bar */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070A11] via-[#070A11]/92 to-transparent pt-7 pb-2.5 px-4">
                <div
                  ref={captionRef}
                  className="mb-2 max-w-2xl mx-auto text-center text-xs sm:text-[13px] font-medium text-slate-100 leading-snug"
                >
                  {currentScene.caption}
                </div>

                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-mono text-[10px] text-slate-300 w-8 text-right">
                    {formatTime(overallProgressSec)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={totalDuration}
                    step={0.1}
                    value={overallProgressSec}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    aria-label="Lesson progress"
                    className="studio-scrubber flex-1"
                  />
                  <span className="font-mono text-[10px] text-slate-400 w-8">
                    {formatTime(totalDuration)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-white">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleTogglePlay}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500 hover:bg-sky-400 transition"
                    >
                      {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current ml-0.5" />}
                    </button>
                    <button
                      onClick={handleRestart}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition"
                      title="Restart"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setSceneIndex((i) => Math.max(0, i - 1))
                        setElapsedInScene(0)
                      }}
                      disabled={sceneIndex === 0}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 transition"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        setSceneIndex((i) => Math.min(lesson.scenes.length - 1, i + 1))
                        setElapsedInScene(0)
                      }}
                      disabled={sceneIndex === lesson.scenes.length - 1}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 transition"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSpeed((p) => (p === 0.75 ? 1 : p === 1 ? 1.25 : 0.75))}
                      className="rounded-lg bg-white/10 hover:bg-white/20 px-2 h-8 text-[11px] font-mono font-bold transition"
                    >
                      {speed}x
                    </button>
                    <button
                      onClick={() => {
                        if (voiceEnabled) stopAllAudio()
                        toggleVoice()
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 h-8 text-[11px] font-semibold transition ${
                        voiceEnabled ? 'bg-emerald-500 text-white' : 'bg-white/10 hover:bg-white/20 text-slate-200'
                      }`}
                    >
                      {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                      <span>Voice</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right: Compact Scroll-Free Theory & Chapters Panel */}
      <aside className="lg:col-span-4 xl:col-span-3 min-h-0 flex flex-col gap-2.5 overflow-hidden">
        <div className="studio-card rounded-2xl p-3.5 shrink-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-500">
              Level {lesson.id} · {lesson.badge}
            </span>
            {progress?.theoryWatched ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                <CheckCircle2 className="h-3 w-3" /> +{lesson.goal.theoryPoints}
              </span>
            ) : (
              <button
                onClick={() => markTheoryWatched(lesson.id)}
                className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-500 hover:bg-sky-500/25 transition"
              >
                <Sparkles className="h-2.5 w-2.5" /> Done
              </button>
            )}
          </div>
          <h1 className="font-display text-sm sm:text-base font-bold leading-snug line-clamp-2">
            {lesson.title}
          </h1>
          <div className="mt-2 flex flex-wrap gap-1">
            {lesson.focusKeys.slice(0, 8).map((k) => (
              <span
                key={k}
                className="rounded studio-elevated px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase"
              >
                {k === ' ' ? 'SPC' : k}
              </span>
            ))}
          </div>
        </div>

        {/* Chapters */}
        <div className="studio-card rounded-2xl p-3 shrink-0 space-y-1">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] px-1 mb-1">
            Chapters
          </div>
          {lesson.scenes.map((sc, idx) => (
            <button
              key={sc.id}
              onClick={() => {
                setSceneIndex(idx)
                setElapsedInScene(0)
                setDemoStep(0)
                setSourceMode('interactive')
              }}
              className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold truncate transition ${
                idx === sceneIndex
                  ? 'bg-sky-500 text-white'
                  : 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {sc.title}
            </button>
          ))}
        </div>

        {/* Concise Key Theory Rules */}
        <div className="studio-card rounded-2xl p-3 flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          <div className="space-y-2 overflow-y-auto no-scrollbar pr-0.5">
            {lesson.theoryPoints.slice(0, 2).map((pt, i) => (
              <div key={i}>
                <h3 className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-500">
                  {pt.title}
                </h3>
                <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                  {pt.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-2 pt-2 border-t border-[var(--border-subtle)] flex items-start gap-1.5 text-[10px] leading-snug text-amber-600 dark:text-amber-300 shrink-0">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
            <span className="line-clamp-2">{lesson.commonMistake}</span>
          </div>
        </div>
      </aside>
    </div>
  )
}

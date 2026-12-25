import { assetUrl } from './assetUrl'

// Real mechanical typewriter sound engine (cached Web Audio buffer for zero-latency overlapping clicks)
// + speech narration helper

let audioCtx: AudioContext | null = null
let typewriterBuffer: AudioBuffer | null = null
let errorBuffer: AudioBuffer | null = null
let checkmarkBuffer: AudioBuffer | null = null
let loadingBuffers = false

function loadAudioBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  return fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('Audio missing'))))
    .then((arr) => ctx.decodeAudioData(arr))
    .catch(() => null)
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioContextCtor) return null
    audioCtx = new AudioContextCtor()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  if ((!typewriterBuffer || !errorBuffer || !checkmarkBuffer) && !loadingBuffers) {
    loadingBuffers = true
    Promise.all([
      typewriterBuffer ? Promise.resolve(typewriterBuffer) : loadAudioBuffer(audioCtx, assetUrl('/audio/typewriter.mp3')),
      errorBuffer ? Promise.resolve(errorBuffer) : loadAudioBuffer(audioCtx, assetUrl('/audio/error.mp3')),
      checkmarkBuffer ? Promise.resolve(checkmarkBuffer) : loadAudioBuffer(audioCtx, assetUrl('/audio/checkmark.mp3')),
    ])
      .then(([tw, err, chk]) => {
        if (tw) typewriterBuffer = tw
        if (err) errorBuffer = err
        if (chk) checkmarkBuffer = chk
      })
      .finally(() => {
        loadingBuffers = false
      })
  }
  return audioCtx
}

// Warm up decoder immediately in browser so the very first keystroke is instant
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    () => {
      getCtx()
    },
    { once: true, passive: true }
  )
  window.addEventListener(
    'keydown',
    () => {
      getCtx()
    },
    { once: true, passive: true }
  )
}

export function playKeyClick(correct = true) {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime

  if (correct) {
    if (typewriterBuffer) {
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      source.buffer = typewriterBuffer
      // Subtle mechanical pitch variation for natural typing feel
      source.playbackRate.value = 0.96 + Math.random() * 0.08
      gain.gain.setValueAtTime(0.65, now)
      source.connect(gain)
      gain.connect(ctx.destination)
      source.start(now)
      return
    }

    // Fallback crisp mechanical pop until MP3 buffer finishes decoding
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520 + Math.random() * 55, now)
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.045)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.06)
    return
  }

  // Real error sound effect on incorrect key / wrong answer
  if (errorBuffer) {
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = errorBuffer
    gain.gain.setValueAtTime(0.7, now)
    source.connect(gain)
    gain.connect(ctx.destination)
    source.start(now)
    return
  }

  // Fallback gentle muted thud until MP3 buffer finishes decoding
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(175, now)
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.09)
  gain.gain.setValueAtTime(0.11, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.11)
}

export function playSuccessChime(unlocked = false) {
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime

  if (checkmarkBuffer) {
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    source.buffer = checkmarkBuffer
    gain.gain.setValueAtTime(0.8, now)
    source.connect(gain)
    gain.connect(ctx.destination)
    source.start(now)
    return
  }

  // Fallback synthesized chime until MP3 buffer finishes decoding
  const notes = unlocked ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25]

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + i * 0.09)
    gain.gain.setValueAtTime(0.001, now + i * 0.09)
    gain.gain.linearRampToValueAtTime(0.09, now + i * 0.09 + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.42)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + i * 0.09)
    osc.stop(now + i * 0.09 + 0.45)
  })
}

export function speakText(text: string, rate = 1) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.rate = Math.min(1.3, Math.max(0.75, rate))
    utter.pitch = 1.0
    window.speechSynthesis.speak(utter)
  } catch {
    // Gracefully ignore speech errors in headless browsers
  }
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // Ignore
  }
}

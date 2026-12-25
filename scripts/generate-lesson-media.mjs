/**
 * Google AI Studio Media Generator (TTS Narration + Bonus Lesson Frames)
 * ----------------------------------------------------------------------
 * Uses GEMINI_API_KEY from environment (never hardcoded) to generate:
 *  - Crisp 24kHz WAV narration clips (`public/audio/{sceneId}.wav`) via `gemini-2.5-flash-preview-tts`
 *  - Distinct editorial lesson illustrations (`public/assets/lesson-*.jpg`) via `gemini-2.5-flash-image`
 *
 * Note: No Veo video models (`veo-*`) are currently listed on this API key's
 * `/v1beta/models` endpoint, so this upgrades the inline GSAP Motion Video stage
 * with real Google AI Studio narration and unique visuals. If Veo access is
 * enabled later, run `npm run generate:videos` to populate `public/videos/`.
 */

import fs from 'node:fs'
import path from 'node:path'

const API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
if (!API_KEY) {
  console.error('Error: Set GEMINI_API_KEY before running this script.')
  process.exit(1)
}

const AUDIO_DIR = path.resolve(process.cwd(), 'public', 'audio')
const ASSET_DIR = path.resolve(process.cwd(), 'public', 'assets')
fs.mkdirSync(AUDIO_DIR, { recursive: true })
fs.mkdirSync(ASSET_DIR, { recursive: true })

function pcmToWavBuffer(pcmBuf, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8
  const blockAlign = (numChannels * bitsPerSample) / 8
  const dataSize = pcmBuf.length
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + dataSize, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16) // PCM chunk size
  header.writeUInt16LE(1, 20) // PCM format
  header.writeUInt16LE(numChannels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(bitsPerSample, 34)
  header.write('data', 36)
  header.writeUInt32LE(dataSize, 40)
  return Buffer.concat([header, pcmBuf])
}

const SCENES = [
  {
    id: 'l1-s1',
    text: 'Start before touching a key. Sit upright with both feet flat, relax your shoulders, bend your elbows to ninety degrees, and keep your eyes level with the top third of the screen.',
  },
  {
    id: 'l1-s2',
    text: 'Find the tiny raised bars on the F and J keys using only touch. Place your left index finger on F and your right index finger on J.',
  },
  {
    id: 'l1-s3',
    text: 'Now let your remaining fingers drop onto adjacent keys. Left hand covers A, S, D, and F. Right hand covers J, K, L, and semicolon.',
  },
  {
    id: 'l1-s4',
    text: 'Strike each key softly and quickly with just the fingertip, alternating left and right hands in a steady rhythm. Never stare at the keyboard.',
  },
  {
    id: 'l2-s1',
    text: 'The index fingers do double duty on the home row. Left index reaches right to G and returns to F. Right index reaches left to H and returns to J.',
  },
  {
    id: 'l2-s2',
    text: 'Keep both thumbs hovering gently above the spacebar. Pick one thumb to press Space cleanly between words without moving the rest of your hand.',
  },
  {
    id: 'l2-s3',
    text: 'Watch how the hand stays centered while only the striking finger slides to G or H, then snaps back home before the next word.',
  },
  {
    id: 'l3-s1',
    text: 'Notice how keyboard columns slant slightly upward to the left. Extend just the needed finger along its diagonal lane while the others remain softly grounded.',
  },
  {
    id: 'l3-s2',
    text: 'Watch the color-coded guide hands reach cleanly to E, I, R, U, T, and Y, always snapping straight back to the home row.',
  },
  {
    id: 'l3-s3',
    text: 'With E, I, R, U, T, and Y unlocked, hundreds of everyday words flow naturally right under your fingertips.',
  },
  {
    id: 'l4-s1',
    text: 'Because ring and pinky fingers are naturally shorter, let your hand lift slightly forward rather than twisting your elbow outward when tapping Q, W, O, or P.',
  },
  {
    id: 'l4-s2',
    text: 'Watch each outer finger tap smoothly and return. Slow accuracy trains ring and pinky strength twice as fast as rushing.',
  },
  {
    id: 'l5-s1',
    text: 'For bottom row keys, curl the fingertip softly inward toward your palm while keeping the rest of your hand hovering effortlessly above the home row.',
  },
  {
    id: 'l5-s2',
    text: 'Notice the clean divide between B on the left index and N on the right index. Follow along as each finger curls and springs home.',
  },
  {
    id: 'l6-s1',
    text: 'Never twist one hand to press both Shift and a letter. Use the opposite pinky on Shift so both hands stay balanced and fast.',
  },
  {
    id: 'l6-s2',
    text: 'See how both hands cooperate: one pinky holds Shift momentarily while the opposite finger taps the letter, then both release smoothly.',
  },
  {
    id: 'l7-s1',
    text: 'Speed comes from calm rhythm and look-ahead reading. Let your eyes float one word ahead so your fingers move continuously without hesitation.',
  },
  {
    id: 'l7-s2',
    text: 'Trust the home row anchors, keep your wrists light, and glide smoothly across letters, capitals, punctuation, and numbers.',
  },
]

const BONUS_IMAGES = [
  {
    file: 'lesson-spacebar.png',
    prompt:
      'Overhead 16:9 editorial technical illustration on a deep slate-indigo desk mat (#121620) showing two relaxed human hands resting gracefully on a blank dark mechanical keyboard, with a soft glowing violet light halo under the spacebar where the right thumb gently presses, and subtle sky blue and cyan index reach arcs to the two center home row keys. Crisp modern educational video frame style, zero text, zero letters, zero watermarks.',
  },
  {
    file: 'lesson-shift.png',
    prompt:
      'Wide 16:9 overhead editorial illustration on a deep navy-slate desk mat (#121620) demonstrating balanced two-hand opposite-Shift typing on a sleek blank mechanical keyboard: the left pinky holds the wide left bottom-row Shift key glowing warm coral while the right middle finger smoothly taps a glowing emerald key, connected by a soft luminous overhead arc showing teamwork between hands. Clean modern educational animation frame, strictly no text, no letters, no watermarks.',
  },
  {
    file: 'lesson-mastery.png',
    prompt:
      'Wide 16:9 cinematic angled overhead editorial illustration of effortless touch typing flow across a minimalist matte mechanical keyboard on a dark slate studio mat (#121620), showing two balanced curved hands with gentle rainbow-spectrum wave light trailing behind rapid smooth keystrokes in sky blue, emerald, violet, amber, and rose. Calm sleek educational animation frame, strictly no text, no letters, no watermarks.',
  },
]

const TTS_MODELS = [
  'gemini-2.5-flash-preview-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-3.8-flash-tts',
]

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function generateTts(scene) {
  const outPath = path.join(AUDIO_DIR, `${scene.id}.wav`)
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) {
    console.log(`  [skip] ${scene.id}.wav already exists`)
    return
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const model = TTS_MODELS[attempt % TTS_MODELS.length]
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Speak calmly and warmly as a friendly typing coach: ${scene.text}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        }),
      }
    )

    if (res.status === 429 || res.status === 503) {
      const waitMs = 6000 + attempt * 5000
      console.warn(`  [retry ${attempt + 1}] ${scene.id} hit ${res.status} on ${model}, waiting ${waitMs / 1000}s...`)
      await sleep(waitMs)
      continue
    }

    if (!res.ok) {
      const errText = await res.text()
      console.warn(`  [warn] ${scene.id} failed on ${model} (${res.status}): ${errText.slice(0, 120)}`)
      await sleep(2000)
      continue
    }

    const data = await res.json()
    const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData
    if (!inline?.data) {
      console.warn(`  [warn] No audio data on ${model} for ${scene.id}`)
      continue
    }

    const pcm = Buffer.from(inline.data, 'base64')
    const wav = pcmToWavBuffer(pcm, 24000, 1, 16)
    fs.writeFileSync(outPath, wav)
    console.log(`  [ok] ${scene.id}.wav via ${model} (${Math.round(wav.length / 1024)} KB)`)
    await sleep(2200)
    return
  }
  console.warn(`  [giveup] Could not generate ${scene.id}.wav after retries.`)
}

async function generateBonusImage(item) {
  const outPath = path.join(ASSET_DIR, item.file)
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 10000) {
    console.log(`  [skip] ${item.file} already exists`)
    return
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: item.prompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
        },
      }),
    }
  )

  if (!res.ok) {
    const errText = await res.text()
    console.warn(`  [warn] Image failed for ${item.file} (${res.status}): ${errText.slice(0, 180)}`)
    return
  }
  const data = await res.json()
  const parts = data?.candidates?.[0]?.content?.parts || []
  const imgPart = parts.find((p) => p.inlineData?.data)
  if (!imgPart) {
    console.warn(`  [warn] No image returned for ${item.file}`)
    return
  }
  const buf = Buffer.from(imgPart.inlineData.data, 'base64')
  fs.writeFileSync(outPath, buf)
  console.log(`  [ok] ${item.file} (${Math.round(buf.length / 1024)} KB)`)
}

async function runPool(items, concurrency, worker) {
  const queue = [...items]
  const runners = Array.from({ length: concurrency }, async () => {
    while (queue.length) {
      const next = queue.shift()
      await worker(next)
    }
  })
  await Promise.all(runners)
}

console.log('Generating Google AI Studio TTS voiceover clips...')
await runPool(SCENES, 1, generateTts)

console.log('Generating bonus lesson visuals via Gemini Image...')
await runPool(BONUS_IMAGES, 1, generateBonusImage)

console.log('Done! All media saved locally into public/audio and public/assets.')

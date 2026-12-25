/**
 * Optional Google Veo Video Generator Script
 * -----------------------------------------
 * Generates real MP4 instructional lesson videos into `public/videos/lesson-*.mp4`
 * using the Gemini API (`veo-2.0-generate-001`).
 *
 * Once generated, KeyCraft Studio's inline video player automatically detects
 * and plays them right inside the website with zero code changes or popups!
 *
 * Usage (PowerShell):
 *   $env:GEMINI_API_KEY="YOUR_GOOGLE_AI_STUDIO_KEY"
 *   npm run generate:videos
 */

import fs from 'node:fs'
import path from 'node:path'

const API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
if (!API_KEY) {
  console.error('Error: Please set GEMINI_API_KEY (or GOOGLE_API_KEY) before running this script.')
  process.exit(1)
}

const OUT_DIR = path.resolve(process.cwd(), 'public', 'videos')
fs.mkdirSync(OUT_DIR, { recursive: true })

const LESSON_PROMPTS = [
  {
    file: 'lesson-1.mp4',
    prompt:
      'Clean educational studio animation of a student sitting with ideal upright ergonomic typing posture, 90 degree elbows, hovering wrists, then gently placing index fingers on tactile bumps of F and J home row keys on a minimalist backlit mechanical keyboard. Smooth camera glide, deep slate-blue background, soft sky blue and emerald highlights, no text.',
  },
  {
    file: 'lesson-2.mp4',
    prompt:
      'Overhead macro studio video of two relaxed hands resting on a mechanical keyboard home row. The left index finger taps G and snaps smoothly back, right index taps H and snaps back, and the right thumb softly taps the glowing violet spacebar in rhythmic flow. Soft cinematic lighting, no text.',
  },
  {
    file: 'lesson-3.mp4',
    prompt:
      'Smooth angled overhead educational animation showing curved fingers reaching diagonally upward from home row anchors to top row keys with subtle glowing cyan and emerald motion trails while wrists float steadily above a sleek dark mechanical keyboard. No text.',
  },
  {
    file: 'lesson-4.mp4',
    prompt:
      'Overhead slow-motion studio demonstration of ring and pinky fingers gently tapping outer upper row keys on a minimalist mechanical keyboard while elbows stay relaxed and calm. Subtle warm amber and rose key glow trails, dark studio mat, no text.',
  },
  {
    file: 'lesson-5.mp4',
    prompt:
      'Clean educational close-up video of fingers curling smoothly downward toward the lower row keys of a sleek mechanical keyboard while thumbs stay poised above the spacebar and index fingers anchor spatial accuracy. Soft teal and green glow accents, no text.',
  },
  {
    file: 'lesson-6.mp4',
    prompt:
      'Overhead close-up video demonstrating balanced two-hand opposite-Shift touch typing: one pinky gently holds the wide Shift key while the opposite hand taps a letter key smoothly, alternating gracefully with soft glowing arc lines. Modern studio aesthetic, no text.',
  },
  {
    file: 'lesson-7.mp4',
    prompt:
      'Cinematic overhead shot of effortless fast touch typing with calm hovering wrists and fluid ten-finger rhythm across a refined dark mechanical keyboard with soft subtle wave illumination following each keystroke. No text.',
  },
]

const BASE = 'https://generativelanguage.googleapis.com/v1beta'
const MODEL = 'models/veo-2.0-generate-001'

async function generateOne(item) {
  const outPath = path.join(OUT_DIR, item.file)
  if (fs.existsSync(outPath)) {
    console.log(`Skipping ${item.file} (already exists).`)
    return
  }

  console.log(`Requesting Google Veo video: ${item.file}...`)
  const startRes = await fetch(`${BASE}/${MODEL}:predictLongRunning?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt: item.prompt }],
      parameters: {
        aspectRatio: '16:9',
        durationSeconds: 6,
      },
    }),
  })

  if (!startRes.ok) {
    const body = await startRes.text()
    throw new Error(`Veo start failed (${startRes.status}): ${body}`)
  }

  const op = await startRes.json()
  let opName = op.name
  if (!opName) throw new Error(`No operation name returned for ${item.file}`)

  // Poll until complete
  for (let attempt = 0; attempt < 40; attempt++) {
    await new Promise((r) => setTimeout(r, 8000))
    const pollRes = await fetch(`${BASE}/${opName}?key=${API_KEY}`)
    if (!pollRes.ok) throw new Error(`Poll failed (${pollRes.status})`)
    const data = await pollRes.json()

    if (data.done) {
      const uri =
        data?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri
      if (!uri) throw new Error(`Finished without video URI: ${JSON.stringify(data)}`)

      const dlRes = await fetch(`${uri}&key=${API_KEY}`)
      if (!dlRes.ok) throw new Error(`Download failed (${dlRes.status})`)
      const buf = Buffer.from(await dlRes.arrayBuffer())
      fs.writeFileSync(outPath, buf)
      console.log(`Saved ${outPath} (${Math.round(buf.length / 1024)} KB)`)
      return
    }
    console.log(`  ...rendering ${item.file} (${attempt + 1})`)
  }
  throw new Error(`Timed out waiting for ${item.file}`)
}

for (const item of LESSON_PROMPTS) {
  await generateOne(item)
}
console.log('All Google Veo lesson videos generated successfully!')

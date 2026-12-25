import { CURRICULUM_STAGES, getSpotMistakeItems } from '../curriculum'
import { Lesson, VideoScene } from '../types/typing'
import { assetUrl } from '../utils/assetUrl'

// Reuses our curated Google-generated editorial artwork & 18 Google AI Studio TTS voiceover clips
const STAGE_SCENES: Record<number, { poster: string; scenes: VideoScene[]; theory: { title: string; detail: string; tip?: string }[]; mistake: string }> = {
  1: {
    poster: assetUrl('/assets/lesson-posture.jpg'),
    scenes: [
      {
        id: 'l1-s1',
        title: '1. Sitting Posture & 90° Arms',
        durationSec: 6,
        caption: 'Sit upright, feet flat, shoulders relaxed, elbows at 90°, and eyes level with the top third of your screen.',
        narration: 'Start before touching a key. Sit upright with both feet flat, relax your shoulders, bend your elbows to ninety degrees, and keep your eyes level with the top third of the screen.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-posture.jpg'),
        pins: [
          { x: 64, y: 21, label: 'Eye-level screen', color: '#38BDF8' },
          { x: 36, y: 40, label: 'Tall relaxed spine', color: '#10B981' },
          { x: 43, y: 47, label: '90° elbow bend', color: '#F59E0B' },
          { x: 54, y: 48, label: 'Floating level wrists', color: '#E85D75' },
        ],
      },
      {
        id: 'l1-s2',
        title: '2. Feel Tactile Bumps (F & J)',
        durationSec: 6,
        caption: 'Without looking, rest your left index on F and right index on J using the raised tactile bars.',
        narration: 'Find the tiny raised bars on the F and J keys using only touch. Place your left index finger on F and your right index finger on J.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-homerow.jpg'),
        pins: [
          { x: 39, y: 47, label: 'Left Index → F bump', color: '#3B82F6' },
          { x: 57, y: 47, label: 'Right Index → J bump', color: '#06B6D4' },
          { x: 49, y: 71, label: 'Thumbs float above Space', color: '#8B5CF6' },
        ],
      },
      {
        id: 'l1-s3',
        title: '3. Rest All 8 Fingers (ASDF JKL;)',
        durationSec: 7,
        caption: 'Left hand covers A S D F. Right hand covers J K L ;. Strictly no unlearned keys appear until unlocked!',
        narration: 'Now let your remaining fingers drop onto adjacent keys. Left hand covers A, S, D, and F. Right hand covers J, K, L, and semicolon.',
        visualType: 'hand-demo',
        demoSequence: ['f', 'j', 'd', 'k', 's', 'l', 'a', ';'],
        focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
      },
      {
        id: 'l1-s4',
        title: '4. Tap Lightly & Reach G / H',
        durationSec: 7,
        caption: 'Index fingers tap G and H sideways, then snap back instantly to F and J anchors.',
        narration: 'Strike each key softly and quickly with just the fingertip, alternating left and right hands in a steady rhythm. Never stare at the keyboard.',
        visualType: 'hand-demo',
        demoSequence: ['f', 'g', 'f', 'j', 'h', 'j', 's', 'a', 'd', ' '],
        focusKeys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
      },
    ],
    theory: [
      { title: 'Strict Unlocked-Key Gate', detail: 'Every drill emits ONLY characters in your unlocked home-row set—zero unlearned letters ever leak in.', tip: 'Try Strict No-Peek Mode once F & J feel natural.' },
      { title: 'Hovering Wrists & Tactile Bumps', detail: 'Feel the raised bars on F and J with wrists gently floating above the desk.' },
    ],
    mistake: 'Resting palms heavily on the desk or staring down at the keycaps instead of trusting F & J bumps.',
  },
  2: {
    poster: assetUrl('/assets/lesson-toprow.jpg'),
    scenes: [
      {
        id: 'l3-s1',
        title: '1. Diagonal Upward Lanes',
        durationSec: 6,
        caption: 'Extend single fingers along slanted diagonal lanes to reach Q W E R T and Y U I O P while palms stay calm.',
        narration: 'Notice how keyboard columns slant slightly upward to the left. Extend just the needed finger along its diagonal lane while the others remain softly grounded.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-toprow.jpg'),
        pins: [
          { x: 35, y: 34, label: 'Left Middle → E', color: '#10B981' },
          { x: 44, y: 32, label: 'Left Index → R & T', color: '#3B82F6' },
          { x: 58, y: 32, label: 'Right Index → Y & U', color: '#06B6D4' },
          { x: 67, y: 34, label: 'Right Middle → I', color: '#22C55E' },
        ],
      },
      {
        id: 'l3-s2',
        title: '2. Unlocking Top Row Pairs',
        durationSec: 7,
        caption: 'Practice E/I, R/U, T/Y, W/O, and Q/P—each sub-stage strictly uses Home Row ∪ Unlocked Top Row keys.',
        narration: 'Watch the color-coded guide hands reach cleanly to E, I, R, U, T, and Y, always snapping straight back to the home row.',
        visualType: 'hand-demo',
        demoSequence: ['d', 'e', 'k', 'i', 'f', 'r', 'j', 'u', 'f', 't', 'j', 'y', 's', 'w', 'l', 'o', 'a', 'q', ';', 'p'],
        focusKeys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      },
    ],
    theory: [
      { title: 'Center Split Rule', detail: 'T belongs strictly to Left Index; Y belongs strictly to Right Index.' },
      { title: 'No Elbow Flare', detail: 'Keep arms relaxed when pinky reaches Q and P.' },
    ],
    mistake: 'Shoving your entire hand upward instead of extending one finger and snapping back home.',
  },
  3: {
    poster: assetUrl('/assets/lesson-bottomrow.jpg'),
    scenes: [
      {
        id: 'l5-s1',
        title: '1. Curling Smoothly Downward',
        durationSec: 6,
        caption: 'Curl fingers inward in pairs (C/V, B/N, M/comma, Z/X) while keeping index anchors poised above F and J.',
        narration: 'For bottom row keys, curl the fingertip softly inward toward your palm while keeping the rest of your hand hovering effortlessly above the home row.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-bottomrow.jpg'),
        pins: [
          { x: 40, y: 60, label: 'Left Index → V & B', color: '#3B82F6' },
          { x: 58, y: 60, label: 'Right Index → N & M', color: '#06B6D4' },
          { x: 66, y: 63, label: 'Middle → comma , Ring → dot .', color: '#22C55E' },
        ],
      },
      {
        id: 'l5-s2',
        title: '2. Bottom Row Anchors',
        durationSec: 7,
        caption: 'Keep the center divide clear: Left Index owns V/B, Right Index owns N/M, Right Middle owns comma.',
        narration: 'Notice the clean divide between B on the left index and N on the right index. Follow along as each finger curls and springs home.',
        visualType: 'hand-demo',
        demoSequence: ['d', 'c', 'f', 'v', 'f', 'b', 'j', 'n', 'j', 'm', 'k', ',', 'a', 'z', 's', 'x', 'l', '.'],
        focusKeys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
      },
    ],
    theory: [
      { title: 'B / N Center Split', detail: 'Left Index curls down-right to B. Right Index curls down-left to N and M.' },
      { title: 'Punctuation Lanes', detail: 'Right Middle taps comma (,); Right Ring taps period (.).' },
    ],
    mistake: 'Collapsing wrists downward onto the desk when curling for M, N, or Z.',
  },
  4: {
    poster: assetUrl('/assets/lesson-toprow.jpg'),
    scenes: [
      {
        id: 'l4-s1',
        title: '1. From CVC Words to Blends',
        durationSec: 6,
        caption: 'Move smoothly from short 3–4 letter words to consonant blends, suffixes (-ing, -tion, -ment), and technical terms.',
        narration: 'Watch each outer finger tap smoothly and return. Slow accuracy trains ring and pinky strength twice as fast as rushing.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-homerow.jpg'),
        pins: [
          { x: 40, y: 47, label: 'Tier A · Simple CVC', color: '#10B981' },
          { x: 50, y: 60, label: 'Tier B · Blends & Suffixes', color: '#38BDF8' },
          { x: 60, y: 47, label: 'Tier C · Tech Words', color: '#8B5CF6' },
        ],
      },
      {
        id: 'l4-s2',
        title: '2. Remedial Weak-Key Weighting',
        durationSec: 7,
        caption: 'Per-key telemetry boosts your weakest keys automatically during word drills so muscle memory evens out.',
        narration: 'With E, I, R, U, T, and Y unlocked, hundreds of everyday words flow naturally right under your fingertips.',
        visualType: 'hand-demo',
        demoSequence: ['c', 'o', 'm', 'p', 'o', 'n', 'e', 'n', 't', ' ', 'r', 'h', 'y', 't', 'h', 'm'],
        focusKeys: ['c', 'm', 'p', 'r', 'h', 'y', 't'],
      },
    ],
    theory: [
      { title: 'Adaptive Drills', detail: 'Keys with higher error rates or slower latency automatically appear more often in word drills.' },
      { title: 'Chunking Syllables', detail: 'Read suffixes like -ing, -tion, and -ment as single rhythmic motions.' },
    ],
    mistake: 'Rushing through familiar words and letting accuracy dip below 91% on weaker letters.',
  },
  5: {
    poster: assetUrl('/assets/lesson-bottomrow.jpg'),
    scenes: [
      {
        id: 'l6-s1',
        title: '1. Opposite-Hand Shift Law',
        durationSec: 7,
        caption: 'Hold Right Shift for left-hand capitals. Hold Left Shift for right-hand capitals. Zero hand twisting!',
        narration: 'Never twist one hand to press both Shift and a letter. Use the opposite pinky on Shift so both hands stay balanced and fast.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-bottomrow.jpg'),
        pins: [
          { x: 18, y: 65, label: 'Left Shift → Right-hand caps', color: '#E85D75' },
          { x: 82, y: 65, label: 'Right Shift → Left-hand caps', color: '#EC4899' },
        ],
      },
      {
        id: 'l6-s2',
        title: '2. Numbers & Punctuation Chords',
        durationSec: 7,
        caption: 'Extend smoothly to the top number row and keep quotes, apostrophes, and semicolons crisp with your right pinky.',
        narration: 'See how both hands cooperate: one pinky holds Shift momentarily while the opposite finger taps the letter, then both release smoothly.',
        visualType: 'hand-demo',
        demoSequence: ['A', 'J', 'S', 'M', '2', '0', '2', '6', '!', '"', "'", ';'],
        focusKeys: ['ShiftLeft', 'ShiftRight', '0', '2', '6', ';', "'"],
      },
    ],
    theory: [
      { title: 'Opposite Shift', detail: 'Left-hand letter capital → Right Pinky Shift. Right-hand letter capital → Left Pinky Shift.' },
      { title: 'Number Row Reset', detail: 'Return straight to F/J after every number reach so you never lose your home row.' },
    ],
    mistake: 'Hitting Caps Lock for a single capital or confusing semicolon (;) with apostrophe (\').',
  },
  6: {
    poster: assetUrl('/assets/lesson-homerow.jpg'),
    scenes: [
      {
        id: 'l7-s1',
        title: '1. Look-Ahead Paragraph Flow',
        durationSec: 6,
        caption: 'Read 1–2 words ahead calmly while fingers execute the current word smoothly across full sentences.',
        narration: 'Speed comes from calm rhythm and look-ahead reading. Let your eyes float one word ahead so your fingers move continuously without hesitation.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-homerow.jpg'),
        pins: [
          { x: 40, y: 47, label: 'Keep F anchored', color: '#3B82F6' },
          { x: 58, y: 47, label: 'Keep J anchored', color: '#06B6D4' },
          { x: 49, y: 71, label: 'Steady cadence', color: '#8B5CF6' },
        ],
      },
      {
        id: 'l7-s2',
        title: '2. Full Synthesis Endurance',
        durationSec: 7,
        caption: 'Sustain 96%+ accuracy, steady Net WPM, and zero-peek muscle memory through full structured paragraphs.',
        narration: 'Trust the home row anchors, keep your wrists light, and glide smoothly across letters, capitals, punctuation, and numbers.',
        visualType: 'hand-demo',
        demoSequence: ['K', 'e', 'y', 'C', 'r', 'a', 'f', 't', ' ', '2', '0', '2', '6', '.'],
        focusKeys: ['f', 'j', ' ', '2', '0', '6', '.'],
      },
    ],
    theory: [
      { title: 'Net WPM Over Raw Speed', detail: 'Every mistake steals 3–4 keystrokes. Smooth 96%+ accuracy drives Net WPM highest.' },
      { title: 'Endurance Breathing', detail: 'Keep shoulders loose and breathe steadily through multi-sentence passages.' },
    ],
    mistake: 'Panicking after one typo and triggering a streak of consecutive errors.',
  },
  7: {
    poster: '/assets/lesson-homerow.jpg',
    scenes: [
      {
        id: 'l7-s1',
        title: '1. Look-Ahead Paragraph Flow',
        durationSec: 6,
        caption: 'Just as the PDF teaches: focus on the content you are typing—never stare down at your fingertips!',
        narration: 'Speed comes from calm rhythm and look-ahead reading. Let your eyes float one word ahead so your fingers move continuously without hesitation.',
        visualType: 'illustration',
        imageSrc: assetUrl('/assets/lesson-homerow.jpg'),
        pins: [
          { x: 40, y: 47, label: 'Keep F anchored', color: '#3B82F6' },
          { x: 58, y: 47, label: 'Keep J anchored', color: '#06B6D4' },
          { x: 49, y: 71, label: 'Look at copy, not keys', color: '#8B5CF6' },
        ],
      },
      {
        id: 'l7-s2',
        title: '2. Budget VI Speed Passages (Ex. 14–20)',
        durationSec: 7,
        caption: 'Master wisdom sentences, pangrams, symbols, numbers, and full Indian English passages smoothly.',
        narration: 'Trust the home row anchors, keep your wrists light, and glide smoothly across letters, capitals, punctuation, and numbers.',
        visualType: 'hand-demo',
        demoSequence: ['L', 'o', 's', 't', ' ', 't', 'i', 'm', 'e', ' ', '2', '0', '2', '6', '.'],
        focusKeys: ['f', 'j', ' ', '2', '0', '6', '.'],
      },
    ],
    theory: [
      { title: 'Touch Method (Ex. 14)', detail: 'Read letter-by-letter carefully for tricky words so accuracy stays 94%+.' },
      { title: 'Full Passage Endurance', detail: 'Maintain calm breathing and uniform keystroke spacing across long paragraphs.' },
    ],
    mistake: 'Rushing through punctuation or glancing at the keyboard during capital letters.',
  },
}

export const LESSONS: Lesson[] = CURRICULUM_STAGES.map((stage) => {
  const meta = STAGE_SCENES[stage.id] ?? STAGE_SCENES[1]
  const spotItems = getSpotMistakeItems(stage.id)
  const firstSpot = spotItems[0]

  return {
    id: stage.id,
    slug: `stage-${stage.id}-${stage.badge.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: stage.title,
    subtitle: stage.subtitle,
    badge: stage.badge,
    estimatedMinutes: 4 + stage.id,
    focusKeys: stage.unlockedKeys.slice(0, 12),
    unlockedKeys: stage.unlockedKeys,
    allowShift: stage.allowShift,
    videoUrl: assetUrl(`/videos/lesson-${stage.id}.mp4`),
    posterImage: meta.poster,
    goal: stage.goal,
    scenes: meta.scenes,
    theoryPoints: meta.theory,
    commonMistake: meta.mistake,
    quiz: {
      question: firstSpot.prompt,
      options: firstSpot.options,
      correctIndex: firstSpot.correctIndex,
      explanation: firstSpot.explanation,
    },
    guidedDrill: stage.subStages.map((s) => s.drillText ?? ''),
    arcadeWords: ['flow', 'calm', 'type', 'sync'],
    finalPassage: stage.endurancePassage,
  }
})

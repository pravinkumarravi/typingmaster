# TypingMaster

Interactive, zero-scroll touch-typing academy and game built with **React**, **TypeScript**, **Zustand**, **Tailwind CSS**, **GSAP**, and **Lottie**.

**Live Demo:** [https://pravinkumarravi.github.io/typingmaster/](https://pravinkumarravi.github.io/typingmaster/)

## Features
- **Strict Unlocked-Key Curriculum Engine** (`src/curriculum/curriculum.json`, `src/engine/subsetFilter.ts`) — 6 progressive stages from Home Row (`f/j` → `asdfjkl;`) to Top Row, Bottom Row, Alphabet Tiers, Shift/Numbers/Punctuation, and Multi-Paragraph Synthesis. Never leaks an unlearned letter!
- **Multi-Quiz Gate Runner** (`src/components/QuizRunner.tsx`) — Accuracy Sprint, Blind Recall (masked keyboard), Spot-the-Mistake, and Endurance Passage quizzes.
- **4★ Strict Progression** — Earn at least 4 stars to advance to the next sub-step or unlock the next stage.
- **Hands-Free Keyboard Flow** — Press **`Space`** / **`Enter`** to proceed, **`R`** to retry, **`1–4`** on correction quizzes.
- **Per-Key Mastery Telemetry & Heatmap** (`src/engine/telemetry.ts`, `src/components/KeyboardHeatmap.tsx`) — Tracks per-key attempts, errors, average latency, and mastery score in `localStorage` and boosts weak keys automatically in drills.
- **Strict No-Peek Mode**, **Dark / Light themes**, **GSAP translucent animated hands**, real typewriter/error/checkmark audio, **18 Google AI Studio TTS voiceover clips**, and **full-screen Lottie celebration screen**.

## Scripts
```bash
npm run dev           # Local dev server
npm run test:engine   # Run strict subset-filter leakage unit tests
npm run build         # Type-check & production build
```

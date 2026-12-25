import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const curriculum = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'src/curriculum/curriculum.json'), 'utf8')
)

function isTokenAllowed(token, unlockedKeys, allowShift = false) {
  const keySet = new Set(unlockedKeys.map((k) => k.toLowerCase()))
  for (const ch of token) {
    const isUpper = ch >= 'A' && ch <= 'Z'
    if (isUpper) {
      if (!allowShift || !keySet.has(ch.toLowerCase())) return false
    } else if (!keySet.has(ch.toLowerCase()) && !keySet.has(ch)) {
      return false
    }
  }
  return true
}

function verifyNoLeakage(label, tokens, unlockedKeys, allowShift = false) {
  const leaked = []
  for (const tok of tokens) {
    if (!isTokenAllowed(tok, unlockedKeys, allowShift)) {
      leaked.push(tok)
    }
  }
  assert.equal(
    leaked.length,
    0,
    `${label} leaked out-of-scope tokens: ${leaked.join(', ')}`
  )
  console.log(`PASS: ${label} (0 leaked chars)`)
}

// Verify EVERY sub-stage across ALL 7 PDF-faithful chapters!
let totalSubStages = 0
for (const stage of curriculum.stages) {
  for (const sub of stage.subStages) {
    totalSubStages++
    const allowShift = Boolean(sub.allowShift ?? stage.allowShift)
    verifyNoLeakage(
      `Ch${stage.id} ${sub.id} (${sub.label})`,
      [sub.drillText ?? ''],
      sub.unlockedKeys,
      allowShift
    )
  }
  // Verify endurance passage stays within chapter unlockedKeys
  verifyNoLeakage(
    `Ch${stage.id} Endurance Passage`,
    [stage.endurancePassage],
    stage.unlockedKeys,
    stage.allowShift
  )
}

// Verify Home Row word bank contains ONLY home row characters
const s1 = curriculum.stages[0]
verifyNoLeakage('Home Row Word Bank', curriculum.wordBank.homeRow, s1.unlockedKeys, false)

// Verify Shift gating and home row rejection
assert.equal(isTokenAllowed('Sad', s1.unlockedKeys, false), false, 'Uppercase must be rejected when allowShift=false')
assert.equal(isTokenAllowed('gola', s1.unlockedKeys, false), false, '"gola" contains "o" and must be rejected in Home Row')
assert.equal(isTokenAllowed('flask', s1.unlockedKeys, false), true, '"flask" must pass Home Row')

console.log(`\nALL ${totalSubStages} PDF SUB-STAGE TESTS PASSED WITH 0 LEAKED CHARS!`)

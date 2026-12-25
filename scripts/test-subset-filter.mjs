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
  console.log(`PASS: ${label} (${tokens.length} items checked, 0 leaked chars)`)
}

// 1. Verify Stage 1 sub-stages (f/j, d/k, s/l, a/;, g/h, home row word gate)
const s1 = curriculum.stages[0]
for (const sub of s1.subStages) {
  if (sub.kind === 'drill') {
    verifyNoLeakage(`Stage ${sub.id} (${sub.label})`, [sub.drillText], sub.unlockedKeys, false)
  } else {
    const filtered = curriculum.wordBank[sub.wordPool].filter((w) =>
      isTokenAllowed(w, sub.unlockedKeys, false)
    )
    assert.ok(filtered.length >= 10, `Expected at least 10 home row words, got ${filtered.length}`)
    verifyNoLeakage(`Stage ${sub.id} Word Gate`, filtered, sub.unlockedKeys, false)
  }
}

// 2. Verify Stage 2 partial Top Row (Home + e,i and Home + e,i,r,u)
const s2 = curriculum.stages[1]
for (const sub of s2.subStages) {
  const filtered = curriculum.wordBank[sub.wordPool].filter((w) =>
    isTokenAllowed(w, sub.unlockedKeys, false)
  )
  assert.ok(filtered.length >= 5, `Expected valid words for ${sub.id}, got ${filtered.length}`)
  verifyNoLeakage(`Stage ${sub.id} (${sub.label})`, [sub.prefixText || '', ...filtered], sub.unlockedKeys, false)
}

// 3. Verify Stage 3 partial Bottom Row
const s3 = curriculum.stages[2]
for (const sub of s3.subStages) {
  const filtered = curriculum.wordBank[sub.wordPool].filter((w) =>
    isTokenAllowed(w, sub.unlockedKeys, false)
  )
  verifyNoLeakage(`Stage ${sub.id} (${sub.label})`, [sub.prefixText || '', ...filtered], sub.unlockedKeys, false)
}

// 4. Verify uppercase rejection when allowShift=false
assert.equal(isTokenAllowed('Sad', s1.unlockedKeys, false), false, 'Uppercase must be rejected when allowShift=false')
assert.equal(isTokenAllowed('sad', s1.unlockedKeys, false), true, 'Lowercase home-row word must pass')
console.log('PASS: Shift gating check (uppercase blocked when allowShift=false)')

// 5. Verify Stage 1 word bank rejects any letter outside home row
assert.equal(isTokenAllowed('cat', s1.unlockedKeys, false), false, '"cat" must NOT pass home row gate')
assert.equal(isTokenAllowed('quiet', s1.unlockedKeys, false), false, '"quiet" must NOT pass home row gate')
assert.equal(isTokenAllowed('flask', s1.unlockedKeys, false), true, '"flask" MUST pass home row gate')
console.log('PASS: Explicit home-row negative/positive assertions')

console.log('\nALL CURRICULUM SUBSET-FILTER TESTS PASSED!')

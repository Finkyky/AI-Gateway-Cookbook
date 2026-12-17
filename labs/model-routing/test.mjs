import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decideGroup, groupOrder, heuristicDecision, nextRelayStep } from './policy.mjs'

const previous = (overrides = {}) => ({
  fresh: true,
  complete: true,
  sameScope: true,
  sameRevision: true,
  score: 0.5,
  floor: 0.5,
  relevance: 1,
  ...overrides,
})

test('threshold and competence floor boundaries match HiRoute', () => {
  assert.deepEqual(decideGroup({ simpleProbability: 0.8, previous: previous({ score: 0.5 }) }), {
    group: 'regular',
    reason: 'simple_task',
    protection: null,
  })
  assert.equal(decideGroup({ simpleProbability: 0.799, previous: previous({ score: 1 }) }).reason, 'complex_task')
  assert.deepEqual(
    decideGroup({ simpleProbability: 0.8, previous: previous({ score: 0.499 }) }),
    {
      group: 'primary',
      reason: 'low_competence',
      protection: { score: 0.499, floor: 0.5, action: 'applied' },
    },
  )
  assert.equal(decideGroup({ simpleProbability: null, previous: previous({ score: 1 }) }).reason, 'degree_unavailable')
})

test('a zero threshold still keeps independent low-score protection', () => {
  assert.equal(decideGroup({ simpleProbability: 0, threshold: 0, previous: previous({ score: 0.5 }) }).group, 'regular')
  assert.equal(decideGroup({ simpleProbability: 0, threshold: 0, previous: previous({ score: 0.499 }) }).group, 'primary')
  assert.equal(decideGroup({ simpleProbability: null, threshold: 0, previous: previous({ score: 0.5 }) }).reason, 'degree_unavailable')
})

test('new turns re-decide instead of preserving a previous group', () => {
  assert.equal(decideGroup({ simpleProbability: 0.1 }).group, 'primary')
  assert.equal(decideGroup({ simpleProbability: 0.9 }).group, 'regular')
})

test('partial, cross-scope, stale, or wrong-revision scores cannot protect', () => {
  for (const patch of [
    { complete: false },
    { sameScope: false },
    { sameRevision: false },
    { fresh: false },
    { score: 1 },
  ]) {
    const result = decideGroup({ simpleProbability: 0.9, previous: previous(patch) })
    assert.equal(result.group, 'regular')
    assert.equal(result.protection, null)
  }
})

test('single-group branches skip degree and always choose regular', () => {
  assert.deepEqual(decideGroup({ simpleProbability: null, dual: false }), {
    group: 'regular',
    reason: 'single_group',
    protection: null,
  })
})

test('earlier problem relevance below 0.5 suppresses protection; unavailable retains it', () => {
  const suppressed = decideGroup({
    simpleProbability: 0.9,
    previous: previous({ score: 0.2, relevance: 0.1 }),
  })
  assert.equal(suppressed.group, 'regular')
  assert.equal(suppressed.protection.action, 'suppressed')

  const complex = decideGroup({
    simpleProbability: 0.2,
    previous: previous({ score: 0.2, relevance: 0.1 }),
  })
  assert.equal(complex.group, 'primary')
  assert.equal(complex.reason, 'complex_task')

  const retained = decideGroup({
    simpleProbability: 0.9,
    previous: previous({ score: 0.2, relevance: 'unavailable' }),
  })
  assert.equal(retained.group, 'primary')
  assert.equal(retained.protection.action, 'retained_unavailable')
})

test('group relay never downgrades a directly selected primary group', () => {
  assert.deepEqual(groupOrder('regular'), ['regular', 'primary'])
  assert.deepEqual(groupOrder('primary'), ['primary'])
  assert.deepEqual(groupOrder('regular', { hasPrimary: false }), ['regular'])
})

test('pre-commit failure relay and post-commit stop', () => {
  assert.equal(nextRelayStep({ postCommit: false, failureKind: 'quota', nextKeyAvailable: true, nextCandidateAvailable: true }), 'next_key')
  assert.equal(nextRelayStep({ postCommit: false, failureKind: 'overloaded', nextKeyAvailable: true, nextCandidateAvailable: true }), 'next_candidate')
  assert.equal(nextRelayStep({ postCommit: true, failureKind: 'quota', nextKeyAvailable: true, nextCandidateAvailable: true }), 'stop')
  assert.equal(nextRelayStep({ postCommit: false, failureKind: 'overloaded', nextKeyAvailable: false, nextCandidateAvailable: false }), 'stop')
})

test('pure heuristic rules: simple prompts stay regular', () => {
  const result = heuristicDecision('Say hello in one sentence.')
  assert.equal(result.decisionSource, 'builtin_rules')
  assert.equal(result.group, 'regular')
  assert.ok(result.score < 3)
})

test('pure heuristic rules: deep reasoning + broad scope pushes primary', () => {
  const result = heuristicDecision('Implement an architecture design across multiple modules.')
  assert.equal(result.group, 'primary')
  assert.ok(result.reasonCodes.includes('deep_reasoning'))
  assert.ok(result.reasonCodes.includes('multi_file_scope'))
  assert.ok(result.score >= 3)
})

test('pure heuristic rules: custom complex phrase wins immediately', () => {
  const result = heuristicDecision('Please review this short note.', { complexPhrases: ['review this short note'] })
  assert.equal(result.group, 'primary')
  assert.equal(result.decisionSource, 'user_phrase')
  assert.equal(result.matchedPhrase, 'review this short note')
})

test('pure heuristic rules: continuation is unresolved and conservative', () => {
  const result = heuristicDecision('继续')
  assert.equal(result.decisionSource, 'unresolved')
  assert.equal(result.group, 'primary')
  assert.equal(result.fallbackUsed, true)
})

test('pure heuristic rules: numbered constraints, action, and diff add points', () => {
  const result = heuristicDecision('1. Fix the parser\n2. Add a regression test\n```diff\n@@ -1 +1 @@\n-x\n+y\n```')
  assert.ok(result.score >= 3)
  assert.equal(result.group, 'primary')
  assert.ok(result.reasonCodes.includes('multi_constraint'))
  assert.ok(result.reasonCodes.includes('implementation_action'))
  assert.ok(result.reasonCodes.includes('failure_or_diff_structure'))
})

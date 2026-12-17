export const DEFAULT_SIMPLE_THRESHOLD = 0.8
export const DEFAULT_COMPETENCE_FLOOR = 0.5
export const APPLICABILITY_RELEASE_BELOW = 0.5
export const HEURISTIC_THRESHOLD = 3

const DEEP_TERMS = [
  'architecture design', 'system design', 'concurrency', 'deadlock', 'distributed consistency',
  'performance optimization', 'security audit', 'root cause analysis', 'trade-off',
  '架构设计', '系统设计', '并发', '死锁', '一致性设计', '性能优化', '安全审计', '根因分析', '取舍',
]
const BROAD_TERMS = [
  'entire repository', 'whole repository', 'whole project', 'cross-module', 'multiple modules',
  '整个仓库', '全仓库', '整个项目', '跨模块', '多个模块',
]
const ACTION_TERMS = [
  'implement', 'write code', 'fix', 'debug', 'refactor', 'code review', 'patch',
  '实现', '编写', '修复', '调试', '重构', '审查', '打补丁',
]
const CONTINUATIONS = ['继续', '按上面做', 'continue', 'go on']

function validProbability(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
}

/**
 * Simplified HiRoute-style two-group policy.
 * Returns the selected group, the reason, and any low-score protection action.
 */
export function decideGroup({
  simpleProbability,
  threshold = DEFAULT_SIMPLE_THRESHOLD,
  previous = null,
  dual = true,
} = {}) {
  if (!dual) {
    return { group: 'regular', reason: 'single_group', protection: null }
  }

  if (!validProbability(simpleProbability)) {
    return { group: 'primary', reason: 'degree_unavailable', protection: null }
  }

  const baseGroup = simpleProbability >= threshold ? 'regular' : 'primary'
  const baseReason = simpleProbability >= threshold ? 'simple_task' : 'complex_task'
  const base = { group: baseGroup, reason: baseReason, protection: null }

  if (!previous) return base

  // Low-score protection needs a fresh, complete, attributable score from the
  // same task scope, plan revision, and rubric.
  const eligible =
    previous.fresh !== false &&
    previous.complete === true &&
    previous.sameScope === true &&
    previous.sameRevision === true &&
    validProbability(previous.score)

  if (!eligible) return base

  const floor = validProbability(previous.floor) ? previous.floor : DEFAULT_COMPETENCE_FLOOR
  if (previous.score >= floor) return base

  const protection = { score: previous.score, floor }

  if (previous.relevance === 'unavailable' || previous.relevance == null) {
    return {
      group: 'primary',
      reason: 'low_competence',
      protection: { ...protection, action: 'retained_unavailable' },
    }
  }

  if (!validProbability(previous.relevance)) return base

  if (previous.relevance < APPLICABILITY_RELEASE_BELOW) {
    return {
      group: baseGroup,
      reason: baseReason,
      protection: { ...protection, action: 'suppressed' },
    }
  }

  return {
    group: 'primary',
    reason: 'low_competence',
    protection: { ...protection, action: 'applied' },
  }
}

/**
 * Simplified local heuristic rules from HiRoute's ComplexityV1:
 * score structural and wording signals; >= 3 selects Primary.
 */
export function heuristicDecision(text, { threshold = HEURISTIC_THRESHOLD, complexPhrases = [] } = {}) {
  const raw = String(text || '')
  const normalized = raw.toLowerCase()
  const trimmed = normalized.trim()

  if (CONTINUATIONS.includes(trimmed)) {
    return {
      group: 'primary',
      score: threshold,
      threshold,
      decisionSource: 'unresolved',
      reasonCodes: ['task_context_unresolved'],
      fallbackUsed: true,
    }
  }

  const matchedPhrase = complexPhrases.find((phrase) => normalized.includes(phrase.toLowerCase()))
  if (matchedPhrase) {
    return {
      group: 'primary',
      score: threshold,
      threshold,
      decisionSource: 'user_phrase',
      reasonCodes: ['user_complex_phrase'],
      matchedPhrase,
      fallbackUsed: false,
    }
  }

  let score = 0
  const reasons = []
  const includesAny = (terms) => terms.some((term) => normalized.includes(term.toLowerCase()))

  if (includesAny(DEEP_TERMS)) {
    score += 2
    reasons.push('deep_reasoning')
  }
  const fileRefs = new Set(raw.match(/(?:[\w.-]+[\\/])+[\w.-]+/g) || []).size
  if (fileRefs >= 2 || includesAny(BROAD_TERMS)) {
    score += 2
    reasons.push('multi_file_scope')
  }
  const numbered = (raw.match(/^\s*(?:\d+[.)]|[-*])\s+\S/gm) || []).length
  if (numbered >= 2) {
    score += 1
    reasons.push('multi_constraint')
  }
  if (includesAny(ACTION_TERMS)) {
    score += 1
    reasons.push('implementation_action')
  }
  if (/```(?:diff|patch)|^@@\s|traceback|stack trace|typeerror|exception/i.test(raw)) {
    score += 1
    reasons.push('failure_or_diff_structure')
  }
  const length = raw.replace(/\s+/g, '').length
  if (length >= 500 && length < 1500) {
    score += 1
    reasons.push('human_length_medium')
  } else if (length >= 1500) {
    score += 2
    reasons.push('human_length_large')
  }

  return {
    group: score >= threshold ? 'primary' : 'regular',
    score,
    threshold,
    decisionSource: 'builtin_rules',
    reasonCodes: reasons,
    fallbackUsed: false,
  }
}

/**
 * Group execution order:
 * - regular -> regular group, then same branch's primary group (if present)
 * - primary -> primary group only; never downgrade to regular
 */
export function groupOrder(selectedGroup, { hasPrimary = true } = {}) {
  if (selectedGroup === 'primary') return hasPrimary ? ['primary'] : []
  return hasPrimary ? ['regular', 'primary'] : ['regular']
}

/**
 * Pre-commit failures can relay to the next frozen candidate; a credential or
 * quota failure may try the next key on the same candidate first.
 */
export function nextRelayStep({ postCommit, failureKind, nextKeyAvailable, nextCandidateAvailable }) {
  if (postCommit) return 'stop'
  if ((failureKind === 'credential' || failureKind === 'quota') && nextKeyAvailable) {
    return 'next_key'
  }
  return nextCandidateAvailable ? 'next_candidate' : 'stop'
}

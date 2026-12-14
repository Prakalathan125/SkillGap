/**
 * Rule-based skill extraction and normalization.
 * Uses predefined skill keywords only — no ML or embeddings.
 */

const { skillKeywords, curriculumExplicitOnly } = require('../data/skillKeywords');
const { preprocess } = require('./preprocess');

/**
 * Normalize a matched variant to canonical skill name.
 * @param {string} variant - e.g. "js", "react"
 * @returns {string|null} - e.g. "JavaScript", "React"
 */
function normalizeToCanonical(variant) {
  const lower = variant.toLowerCase().trim();
  for (const [canonical, variants] of Object.entries(skillKeywords)) {
    if (variants.some((v) => lower === v || lower.includes(v) || v.includes(lower))) {
      return canonical;
    }
  }
  return null;
}

/**
 * Match variant as whole word in text (avoid "ts" matching inside "lists").
 * Uses lookarounds instead of \b so variants that start or end with a
 * symbol (e.g. "c#", ".net") can still match.
 */
function matchWholeWord(text, variant) {
  if (!variant || !text) return false;
  const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('(?<!\\w)' + escaped + '(?!\\w)', 'i');
  return re.test(text);
}

/**
 * Extract skills mentioned in text using keyword matching.
 * Returns Set of canonical skill names.
 * @param {string} text
 * @param {Object} [opts] - { forCurriculum: boolean } stricter for curriculum; { forRole: boolean } exact name only for role
 * @returns {Set<string>}
 */
function extractSkills(text, opts = {}) {
  const { normalized, tokens, ngrams } = preprocess(text);
  const found = new Set();
  const forCurriculum = opts.forCurriculum === true;
  const forRole = opts.forRole === true;

  for (const [canonical, variants] of Object.entries(skillKeywords)) {
    if (forRole) {
      const exactName = canonical.toLowerCase();
      if (matchWholeWord(normalized, exactName)) {
        found.add(canonical);
      }
      continue;
    }
    const checkVariants = forCurriculum && curriculumExplicitOnly[canonical]
      ? curriculumExplicitOnly[canonical]
      : variants;
    for (const v of checkVariants) {
      if (matchWholeWord(normalized, v)) {
        found.add(canonical);
        break;
      }
    }
    if (found.has(canonical)) continue;
    for (const ng of ngrams) {
      if (checkVariants.some((v) => ng === v || ng.includes(v))) {
        found.add(canonical);
        break;
      }
    }
  }

  return found;
}

/**
 * Get industry-required skills from role description.
 * Returns ONLY skills whose exact name appears in roleText (case-insensitive, whole word).
 * No synonyms, abbreviations, or inference (e.g. JavaScript ≠ TypeScript).
 */
function getRequiredSkills(roleText) {
  const set = extractSkills(roleText, { forRole: true });
  return Array.from(set).sort();
}

/**
 * Get curriculum-mentioned skills (same extraction).
 * @param {string} curriculumText
 * @returns {string[]}
 */
function getCurriculumSkills(curriculumText) {
  const set = extractSkills(curriculumText, { forCurriculum: true });
  return Array.from(set).sort();
}

module.exports = {
  normalizeToCanonical,
  extractSkills,
  getRequiredSkills,
  getCurriculumSkills,
  skillKeywords,
};

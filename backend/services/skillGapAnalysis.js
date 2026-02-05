/**
 * Rule-based skill gap analysis: Covered / Partial / Missing.
 * Logic is explainable and auditable for QA/QE.
 * Prioritizes auditability and trust; when in doubt, mark Missing.
 */

const { getRequiredSkills, getCurriculumSkills } = require('./skillExtractor');
const { preprocess } = require('./preprocess');

/**
 * Match phrase as whole word(s) in normalized text (avoids substring false positives).
 */
function matchWholePhrase(normalized, phrase) {
  if (!phrase || !normalized) return false;
  const escaped = phrase.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('\\b' + escaped.replace(/\s+/g, '\\s+') + '\\b', 'i');
  return re.test(normalized);
}

/**
 * TypeScript-only override: coverage from curriculum ONLY if exact standalone token "typescript" appears.
 * Do NOT infer from JavaScript, scripting, modern JS, typed JS. Default None/Missing when uncertain.
 */
function getTypeScriptCoverage(curriculumText) {
  const tokens = curriculumText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return tokens.includes('typescript') ? 'Covered' : 'Missing';
}

/**
 * Determine coverage status for a single skill.
 * CORE RULES:
 * - Explicit/Covered: ONLY if exact skill name or clearly defined synonym appears verbatim in curriculum.
 * - Indirect/Partial: ONLY if curriculum clearly implies the skill through structured activities/outcomes.
 * - None/Missing: Default when not explicit and not clearly implied. No assumptions from language/SWE terms.
 *
 * @param {string} skill - Canonical skill name
 * @param {string} curriculumText - Full curriculum text
 * @param {Set<string>} curriculumSkillSet - Already extracted curriculum skills (verbatim/keyword match only)
 * @returns {'Covered' | 'Partial' | 'Missing'}
 */
function getCoverageStatus(skill, curriculumText, curriculumSkillSet) {
  if (skill === 'TypeScript') {
    return getTypeScriptCoverage(curriculumText);
  }

  if (curriculumSkillSet.has(skill)) {
    return 'Covered';
  }

  const { normalized } = preprocess(curriculumText);
  const indirectIndicators = getIndirectIndicators(skill);

  for (const phrase of indirectIndicators) {
    if (matchWholePhrase(normalized, phrase)) {
      return 'Partial';
    }
  }

  return 'Missing';
}

/**
 * Indirect indicators: ONLY phrases that clearly imply the skill through structured activities or outcomes.
 * Do NOT infer from: programming language presence, general SWE terms, industry expectations.
 * (e.g. JavaScript present ≠ TypeScript; SDLC ≠ API design.)
 */
function getIndirectIndicators(skill) {
  const indirectMap = {
    'Communication': [
      'presentations', 'presentation', 'documentation', 'reports', 'report', 'reporting',
      'teamwork', 'team work', 'written communication', 'verbal communication',
    ],
    'API Design': [
      'rest api', 'rest apis', 'service interface', 'service interfaces', 'backend communication',
    ],
    'Teamwork': [
      'group work', 'team project', 'team projects', 'collaborative work', 'working in teams',
    ],
    'Data Modeling': [
      'er diagram', 'er diagrams', 'database design', 'schema design', 'normalization',
    ],
  };

  return indirectMap[skill] || [];
}

/**
 * Run full skill gap analysis.
 * INPUT-DRIVEN: Skills evaluated come ONLY from industry role text. Curriculum coverage is determined ONLY from curriculum text.
 * No hardcoded role bias; no skill injection from curriculum.
 *
 * @param {string} curriculumText
 * @param {string} roleText
 * @param {string} [roleTitle] - Optional job role title for display
 * @returns {Object} - { role, analysis: [{ skill, status, industryRequirement, curriculumCoverage }] }
 */
function runAnalysis(curriculumText, roleText, roleTitle = 'Industry Role') {
  // Skills evaluated = ONLY those extracted from industry role input (no curriculum skills in list).
  const requiredSkills = getRequiredSkills(roleText);
  // Coverage = ONLY from curriculum input (curriculumSet used only to look up coverage per skill).
  const curriculumSkills = getCurriculumSkills(curriculumText);
  const curriculumSet = new Set(curriculumSkills);

  const analysis = requiredSkills.map((skill) => {
    const status = getCoverageStatus(skill, curriculumText, curriculumSet);
    const curriculumCoverage = status === 'Covered' ? 'Explicit' : status === 'Partial' ? 'Indirect' : 'None';
    return {
      skill,
      curriculumCoverage,
      industryRequirement: 'Yes',
      status,
    };
  });

  // Final override (runs on same object returned in API response): TypeScript is Explicit ONLY if curriculum contains the exact word "typescript" (whole word). Otherwise force None / Missing.
  const hasTypeScriptWord = /\btypescript\b/i.test(curriculumText || '');
  for (let i = 0; i < analysis.length; i++) {
    if (analysis[i].skill === 'TypeScript' && !hasTypeScriptWord) {
      analysis[i].curriculumCoverage = 'None';
      analysis[i].status = 'Missing';
    }
  }

  return {
    role: roleTitle,
    analysis,
  };
}

module.exports = {
  getCoverageStatus,
  runAnalysis,
};

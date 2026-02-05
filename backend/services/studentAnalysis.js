/**
 * Student Skill Path Analysis — rule-based, no ML.
 * Compares student input against controlled role → skill expectations.
 */

const { getCurriculumSkills } = require('./skillExtractor');
const { roleExpectations } = require('../data/roleExpectations');
const { preprocess } = require('./preprocess');

function matchWholePhrase(normalized, phrase) {
  if (!phrase || !normalized) return false;
  const escaped = phrase.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('\\b' + escaped.replace(/\s+/g, '\\s+') + '\\b', 'i');
  return re.test(normalized);
}

/** Minimal indirect indicators for Partially Covered (conceptual exposure). */
function getStudentIndirectIndicators(skill) {
  const map = {
    'Machine Learning': ['ml', 'neural', 'model', 'training', 'prediction'],
    'Data Science': ['data analysis', 'analytics', 'statistics', 'visualization'],
    'Cyber Security': ['security', 'encryption', 'vulnerability', 'firewall'],
    'Cloud Computing': ['cloud', 'aws', 'azure', 'gcp', 'deployment'],
    'Blockchain': ['distributed', 'ledger', 'crypto'],
    'Robotics': ['automation', 'sensors', 'control system'],
    '5G': ['5g', 'network', 'wireless'],
    'Network Technologies': ['networking', 'protocols', 'tcp', 'ip'],
    'API Design': ['api', 'rest', 'endpoint'],
    'Problem Solving': ['analytical', 'debugging', 'troubleshooting'],
    'Communication': ['documentation', 'presentation', 'report'],
    'Teamwork': ['collaboration', 'team', 'group project'],
  };
  return map[skill] || [];
}

/**
 * Classify student coverage for one skill: Covered | Partially Covered | Missing.
 */
function getStudentCoverage(skill, studentText, studentSkillSet) {
  if (studentSkillSet.has(skill)) {
    return 'Covered';
  }
  const { normalized } = preprocess(studentText);
  for (const phrase of getStudentIndirectIndicators(skill)) {
    if (matchWholePhrase(normalized, phrase)) {
      return 'Partially Covered';
    }
  }
  return 'Missing';
}

/** Guidance: Revise | Practice | Learn (explainable, no prediction). */
function getGuidance(status) {
  if (status === 'Covered') return 'Revise';
  if (status === 'Partially Covered') return 'Practice';
  return 'Learn';
}

/**
 * Run student skill path analysis.
 * @param {string} studentText - Resume/skills text
 * @param {string} targetRole - Role key from roleExpectations
 * @returns {Object} { role, analysis: [{ skill, status, guidance }] }
 */
function runStudentAnalysis(studentText, targetRole) {
  const expectedSkills = roleExpectations[targetRole];
  if (!expectedSkills || !Array.isArray(expectedSkills) || expectedSkills.length === 0) {
    return { role: targetRole, analysis: [] };
  }
  const studentSkills = getCurriculumSkills(studentText);
  const studentSet = new Set(studentSkills);
  const analysis = expectedSkills.map((skill) => {
    const status = getStudentCoverage(skill, studentText, studentSet);
    const guidance = getGuidance(status);
    return { skill, status, guidance };
  });
  return {
    role: targetRole,
    analysis,
  };
}

module.exports = { runStudentAnalysis, getStudentCoverage, getGuidance };

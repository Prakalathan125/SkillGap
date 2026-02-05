/**
 * Suggestion service: rule-based skill progression guidance.
 */

const SkillProgressionRule = require('../models/SkillProgressionRule');

/**
 * Compute suggestions for gaps using SkillProgressionRule.
 * gaps: [{ skill, status }]
 */
async function computeSuggestions({ mode, role, gaps }) {
  const gapsArr = Array.isArray(gaps) ? gaps : [];
  const skillsToSuggest = gapsArr
    .filter((g) => {
      if (!g || !g.skill || !g.status) return false;
      const s = String(g.status).toLowerCase();
      return s === 'missing' || s === 'partial' || s === 'partially covered';
    })
    .map((g) => g.skill);

  if (skillsToSuggest.length === 0) {
    return { role, suggestions: [] };
  }

  const rules = await SkillProgressionRule.find({
    skill: { $in: skillsToSuggest },
  })
    .lean()
    .exec();

  const bySkill = new Map();
  for (const r of rules) {
    if (!bySkill.has(r.skill)) bySkill.set(r.skill, new Set());
    const set = bySkill.get(r.skill);
    (r.nextTopics || []).forEach((t) => set.add(t));
  }

  const suggestions = skillsToSuggest.map((skill) => {
    const topicsSet = bySkill.get(skill) || new Set();
    return {
      skill,
      label: 'Recommended Next Topics',
      topics: Array.from(topicsSet),
    };
  });

  return { role, suggestions };
}

module.exports = {
  computeSuggestions,
};


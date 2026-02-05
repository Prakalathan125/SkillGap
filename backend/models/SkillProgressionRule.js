const mongoose = require('mongoose');

const SkillProgressionRuleSchema = new mongoose.Schema(
  {
    domain: { type: String, required: true },
    skill: { type: String, required: true },
    nextTopics: { type: [String], default: [] },
  },
  { timestamps: false }
);

SkillProgressionRuleSchema.index({ domain: 1, skill: 1 }, { unique: true });

module.exports = mongoose.model('SkillProgressionRule', SkillProgressionRuleSchema);


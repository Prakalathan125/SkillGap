const mongoose = require('mongoose');

const EvidenceSkillSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true },
    count: { type: Number, required: true },
    percent: { type: Number, required: true },
  },
  { _id: false }
);

const EvidenceSnapshotSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['institution', 'student'], required: true },
    role: { type: String, required: true },
    skills: { type: [EvidenceSkillSchema], default: [] },
    computedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

module.exports = mongoose.model('EvidenceSnapshot', EvidenceSnapshotSchema);


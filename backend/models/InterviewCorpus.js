const mongoose = require('mongoose');

const InterviewCorpusSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    source: { type: String, default: 'synthetic' },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

module.exports = mongoose.model('InterviewCorpus', InterviewCorpusSchema);


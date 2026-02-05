/**
 * Evidence API: compute NLP-based evidence percentages from interview corpus.
 * 
 * CRITICAL: Evidence is INDUSTRY-LEVEL, computed exclusively from interviewcorpus.
 * The 'skills' parameter is used only for response filtering, not for computation.
 * Evidence is always computed for ALL skills relevant to the role (from roleExpectations),
 * ensuring evidence reflects what interviews ask, not what students know.
 */

const express = require('express');
const router = express.Router();
const { computeEvidence } = require('../services/evidenceService');

router.post('/', async (req, res) => {
  const { mode, role, skills } = req.body || {};
  if (!mode || (mode !== 'institution' && mode !== 'student')) {
    return res.status(400).json({ error: 'mode must be \"institution\" or \"student\"' });
  }
  if (!role || typeof role !== 'string') {
    return res.status(400).json({ error: 'role is required' });
  }
  // 'skills' is optional: evidence generation is industry-level and role-based.
  // If provided, it is used only to filter the response; it must not block snapshot generation.
  if (skills != null && !Array.isArray(skills)) {
    return res.status(400).json({ error: 'skills must be an array of strings when provided' });
  }

  try {
    // Evidence computation uses roleExpectations[role] for ALL role skills (industry-level).
    // The 'skills' parameter filters the response but does not influence computation.
    const result = await computeEvidence({ mode, role, skills });
    res.json(result);
  } catch (err) {
    console.error('Evidence error:', err);
    res.status(500).json({ error: 'Evidence computation failed', message: err.message });
  }
});

module.exports = router;


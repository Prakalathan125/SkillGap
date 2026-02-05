/**
 * Suggestions API: rule-based skill progression guidance.
 */

const express = require('express');
const router = express.Router();
const { computeSuggestions } = require('../services/suggestionService');

router.post('/', async (req, res) => {
  const { mode, role, gaps } = req.body || {};
  if (!mode || (mode !== 'institution' && mode !== 'student')) {
    return res.status(400).json({ error: 'mode must be \"institution\" or \"student\"' });
  }
  if (!role || typeof role !== 'string') {
    return res.status(400).json({ error: 'role is required' });
  }
  if (!Array.isArray(gaps)) {
    return res.status(400).json({ error: 'gaps must be an array' });
  }

  try {
    const result = await computeSuggestions({ mode, role, gaps });
    res.json(result);
  } catch (err) {
    console.error('Suggestions error:', err);
    res.status(500).json({ error: 'Suggestions computation failed', message: err.message });
  }
});

module.exports = router;


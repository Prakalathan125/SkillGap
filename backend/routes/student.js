/**
 * Student Mode API: roles list and skill path analysis.
 */

const express = require('express');
const router = express.Router();
const { roleList } = require('../data/roleExpectations');
const { runStudentAnalysis } = require('../services/studentAnalysis');

/** GET /api/student/roles — list target roles for dropdown */
router.get('/roles', (req, res) => {
  res.json({ roles: roleList });
});

/** POST /api/student/analysis — run student skill path analysis */
router.post('/analysis', (req, res) => {
  const { studentText, targetRole } = req.body || {};
  if (!studentText || typeof studentText !== 'string') {
    return res.status(400).json({ error: 'studentText is required' });
  }
  if (!targetRole || typeof targetRole !== 'string') {
    return res.status(400).json({ error: 'targetRole is required' });
  }
  if (!roleList.includes(targetRole)) {
    return res.status(400).json({ error: 'Invalid targetRole', roles: roleList });
  }
  try {
    const result = runStudentAnalysis(studentText.trim(), targetRole);
    res.json(result);
  } catch (err) {
    console.error('Student analysis error:', err);
    res.status(500).json({ error: 'Analysis failed', message: err.message });
  }
});

module.exports = router;

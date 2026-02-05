/**
 * REST API: Run skill gap analysis and return structured results.
 */

const express = require('express');
const router = express.Router();
const sessionStore = require('../store/sessionStore');
const { runAnalysis } = require('../services/skillGapAnalysis');

/**
 * POST /api/analysis
 * Body: { curriculumText?: string, roleText?: string, roleTitle?: string }
 * If curriculumText/roleText provided, uses them; otherwise uses stored session.
 * Returns: { role, analysis: [{ skill, status, industryRequirement, curriculumCoverage }] }
 */
router.post('/', (req, res) => {
  let curriculumText = req.body?.curriculumText ?? sessionStore.getCurriculum();
  let roleText = req.body?.roleText ?? sessionStore.getRole().text;
  const roleTitle = req.body?.roleTitle ?? sessionStore.getRole().title;

  if (!curriculumText || !roleText) {
    return res.status(400).json({
      ok: false,
      error: 'Missing curriculum or role text. Submit via /api/curriculum and /api/role, or send curriculumText and roleText in body.',
    });
  }

  try {
    const result = runAnalysis(curriculumText, roleText, roleTitle);
    res.json(result);
  } catch (err) {
    console.error('Analysis error:', err);
    res.status(500).json({
      ok: false,
      error: 'Analysis failed',
      message: err.message,
    });
  }
});

module.exports = router;

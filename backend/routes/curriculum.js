/**
 * REST API: Submit curriculum text.
 */

const express = require('express');
const router = express.Router();
const sessionStore = require('../store/sessionStore');

/**
 * POST /api/curriculum
 * Body: { text: string }
 * Stores curriculum text for later analysis.
 */
router.post('/', (req, res) => {
  const { text } = req.body || {};
  sessionStore.setCurriculum(text);
  res.status(200).json({
    ok: true,
    message: 'Curriculum text received',
    length: typeof text === 'string' ? text.length : 0,
  });
});

/**
 * GET /api/curriculum
 * Returns current stored curriculum text (for debugging / UI sync).
 */
router.get('/', (req, res) => {
  const text = sessionStore.getCurriculum();
  res.json({ text, length: text.length });
});

module.exports = router;

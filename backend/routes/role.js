/**
 * REST API: Submit industry role description (and optional title).
 */

const express = require('express');
const router = express.Router();
const sessionStore = require('../store/sessionStore');

/**
 * POST /api/role
 * Body: { text: string, title?: string }
 * Stores role text and optional role title for later analysis.
 */
router.post('/', (req, res) => {
  const { text, title } = req.body || {};
  sessionStore.setRole(text, title);
  res.status(200).json({
    ok: true,
    message: 'Role description received',
    length: typeof text === 'string' ? text.length : 0,
    title: title || 'Industry Role',
  });
});

/**
 * GET /api/role
 * Returns current stored role text and title.
 */
router.get('/', (req, res) => {
  const { text, title } = sessionStore.getRole();
  res.json({ text, title, length: text.length });
});

module.exports = router;

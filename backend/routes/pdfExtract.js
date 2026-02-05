/**
 * PDF text extraction API endpoint.
 */

const express = require('express');
const multer = require('multer');
const extractTextFromPDF = require("../services/pdfExtractor");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/**
 * POST /api/pdf/extract
 * Body: multipart/form-data with 'file' field (PDF)
 * Returns: { text: string }
 */
router.post('/extract', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  if (req.file.mimetype !== 'application/pdf') {
    return res.status(400).json({ error: 'File must be a PDF' });
  }
  try {
    const text = await extractTextFromPDF(req.file.buffer);
    res.json({ text });
  } catch (err) {
    console.error('PDF extraction error:', err);
    res.status(500).json({ error: 'PDF extraction failed', message: err.message });
  }
});

module.exports = router;

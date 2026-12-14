/**
 * PDF text extraction API endpoint.
 */

const express = require('express');
const multer = require('multer');
const extractTextFromPDF = require("../services/pdfExtractor");

const router = express.Router();
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_BYTES },
});

/** Run multer and turn its errors into JSON responses the frontend can show. */
function uploadPdf(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'PDF is too large (max 10 MB)' });
    }
    return res.status(400).json({ error: 'Upload failed', message: err.message });
  });
}

/**
 * POST /api/pdf/extract
 * Body: multipart/form-data with 'file' field (PDF, max 10 MB)
 * Returns: { text: string }
 */
router.post('/extract', uploadPdf, async (req, res) => {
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

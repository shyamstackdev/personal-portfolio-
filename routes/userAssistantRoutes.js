const express = require('express');
const multer = require('multer');
const path = require('path');
const db = require('../config/database');
const { authenticateUser } = require('../middleware/userAuth');
const { extractDocumentText } = require('../services/documentTextExtractor');

const router = express.Router();
const documentTypes = new Set(['pdf', 'docx', 'xlsx']);
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).slice(1).toLowerCase();
    const validDocument = documentTypes.has(extension);
    const validImage = imageTypes.has(file.mimetype) && ['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(file.originalname).toLowerCase());
    if (validDocument || validImage) return callback(null, true);
    return callback(new Error('Choose a PDF, DOCX, XLSX, JPG, PNG, or WebP file.'));
  }
});

const supportedLanguages = new Set(['auto', 'en', 'ne', 'hi', 'es', 'fr', 'de', 'ja', 'zh']);
const assistantModes = new Set(['portfolio', 'recruiter', 'study']);

router.use(authenticateUser);

router.get('/preferences', async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT response_language, assistant_mode, web_search_enabled FROM ai_user_preferences WHERE user_id = $1',
      [req.user.id]
    );
    return res.json({
      success: true,
      data: result.rows[0] || { response_language: 'auto', assistant_mode: 'portfolio', web_search_enabled: true }
    });
  } catch (error) {
    next(error);
  }
});

router.put('/preferences', async (req, res, next) => {
  const language = req.body?.response_language;
  const mode = req.body?.assistant_mode;
  const webSearchEnabled = req.body?.web_search_enabled !== false;
  if (!supportedLanguages.has(language) || !assistantModes.has(mode) || typeof req.body?.web_search_enabled !== 'boolean') {
    return res.status(400).json({ success: false, message: 'Choose a supported response language and assistant mode.' });
  }
  try {
    const result = await db.query(
      `INSERT INTO ai_user_preferences (user_id, response_language, assistant_mode, web_search_enabled)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE SET
         response_language = EXCLUDED.response_language,
         assistant_mode = EXCLUDED.assistant_mode,
         web_search_enabled = EXCLUDED.web_search_enabled,
         updated_at = CURRENT_TIMESTAMP
       RETURNING response_language, assistant_mode, web_search_enabled`,
      [req.user.id, language, mode, webSearchEnabled]
    );
    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get('/documents', async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, title, file_name, created_at FROM ai_user_documents WHERE user_id = $1 ORDER BY created_at DESC, id DESC',
      [req.user.id]
    );
    return res.json({ success: true, documents: result.rows });
  } catch (error) {
    next(error);
  }
});

router.post('/documents', upload.single('file'), async (req, res, next) => {
  if (!req.file || !documentTypes.has(path.extname(req.file.originalname).slice(1).toLowerCase())) {
    return res.status(400).json({ success: false, message: 'Choose a PDF, DOCX, or XLSX document.' });
  }
  try {
    const content = await extractDocumentText(req.file);
    const fileName = path.basename(req.file.originalname).replace(/[^\w .()-]/g, '_').slice(0, 255);
    const title = (typeof req.body?.title === 'string' && req.body.title.trim())
      ? req.body.title.trim().slice(0, 255)
      : fileName;
    const result = await db.query(
      `INSERT INTO ai_user_documents (user_id, title, file_name, content)
       VALUES ($1, $2, $3, $4) RETURNING id, title, file_name, created_at`,
      [req.user.id, title, fileName, content]
    );
    return res.status(201).json({
      success: true,
      message: 'Document added to your personal knowledge.',
      document: result.rows[0],
      characterCount: content.length
    });
  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
});

router.delete('/documents/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'Invalid document ID.' });
  }
  try {
    const result = await db.query('DELETE FROM ai_user_documents WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Document not found.' });
    return res.json({ success: true, message: 'Document removed from your personal knowledge.' });
  } catch (error) {
    next(error);
  }
});

router.post('/images', upload.single('file'), async (req, res, next) => {
  if (!req.file || !imageTypes.has(req.file.mimetype)) {
    return res.status(400).json({ success: false, message: 'Choose a JPG, PNG, or WebP image.' });
  }
  const signatures = {
    'image/jpeg': req.file.buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
    'image/png': req.file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/webp': req.file.buffer.toString('ascii', 0, 4) === 'RIFF' && req.file.buffer.toString('ascii', 8, 12) === 'WEBP'
  };
  if (!signatures[req.file.mimetype]) {
    return res.status(400).json({ success: false, message: 'The uploaded image is invalid or does not match its file type.' });
  }
  try {
    const fileName = path.basename(req.file.originalname).replace(/[^\w .()-]/g, '_').slice(0, 255);
    const result = await db.query(
      `INSERT INTO uploaded_assets (user_id, file_name, content_type, image_data)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [req.user.id, fileName, req.file.mimetype, req.file.buffer]
    );
    return res.status(201).json({ success: true, imageId: result.rows[0]?.id || result.lastInsertRowid, fileName });
  } catch (error) {
    next(error);
  }
});

router.delete('/images/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'Invalid image ID.' });
  }
  try {
    const result = await db.query('DELETE FROM uploaded_assets WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Image not found.' });
    return res.json({ success: true, message: 'Image removed.' });
  } catch (error) {
    next(error);
  }
});

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Files must be 10 MB or smaller.'
      : `Upload error: ${error.message}`;
    return res.status(status).json({ success: false, message });
  }
  if (error.message?.startsWith('Choose a PDF')) {
    return res.status(400).json({ success: false, message: error.message });
  }
  return next(error);
});

module.exports = router;

const express = require('express');
const path = require('path');
const router = express.Router();
const { upload, uploadChunk, resumeUpload } = require('../middleware/upload');
const { authenticateAdmin } = require('../middleware/auth');
const db = require('../config/database');

router.post('/', authenticateAdmin, upload.single('image'), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No image file uploaded.'
    });
  }

  try {
    const result = await db.query(
      `INSERT INTO uploaded_assets (file_name, content_type, image_data)
       VALUES ($1, $2, $3) RETURNING id`,
      [path.basename(req.file.originalname), req.file.mimetype, req.file.buffer]
    );
    const id = result.rows[0]?.id || result.lastInsertRowid;

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully.',
      url: `/api/upload/${id}`,
      filename: path.basename(req.file.originalname),
      size: req.file.size
    });
  } catch (error) {
    next(error);
  }
});

router.post('/resume', authenticateAdmin, resumeUpload.single('resume'), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Choose a PDF résumé to upload.' });
  }
  if (!req.file.buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
    return res.status(400).json({ success: false, message: 'The uploaded file is not a valid PDF.' });
  }

  try {
    const result = await db.query(
      `INSERT INTO uploaded_assets (file_name, content_type, image_data)
       VALUES ($1, $2, $3) RETURNING id`,
      [path.basename(req.file.originalname).replace(/[^\w.-]/g, '_'), 'application/pdf', req.file.buffer]
    );
    const id = result.rows[0]?.id || result.lastInsertRowid;
    res.status(201).json({
      success: true,
      message: 'Résumé uploaded successfully.',
      url: `/api/upload/${id}`,
      filename: path.basename(req.file.originalname),
      size: req.file.size
    });
  } catch (error) {
    next(error);
  }
});

router.post('/chunk', authenticateAdmin, uploadChunk.single('chunk'), async (req, res, next) => {
  const { uploadId, chunkIndex: rawChunkIndex, totalChunks: rawTotalChunks, fileName, fileSize: rawFileSize } = req.body;
  const chunkIndex = Number(rawChunkIndex);
  const totalChunks = Number(rawTotalChunks);
  const fileSize = Number(rawFileSize);
  const maxFileSize = 25 * 1024 * 1024;
  const chunkSize = 4 * 1024 * 1024;

  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image chunk uploaded.' });
  }
  if (
    typeof uploadId !== 'string' ||
    !/^[0-9a-f-]{36}$/i.test(uploadId) ||
    !Number.isSafeInteger(chunkIndex) ||
    !Number.isSafeInteger(totalChunks) ||
    !Number.isSafeInteger(fileSize) ||
    fileSize < 1 ||
    fileSize > maxFileSize ||
    totalChunks !== Math.ceil(fileSize / chunkSize) ||
    chunkIndex < 0 ||
    chunkIndex >= totalChunks
  ) {
    return res.status(fileSize > maxFileSize ? 413 : 400).json({
      success: false,
      message: fileSize > maxFileSize
        ? 'Image exceeds the 25 MB upload limit.'
        : 'Invalid image upload chunk.'
    });
  }

  const expectedChunkSize = chunkIndex === totalChunks - 1
    ? fileSize - chunkSize * (totalChunks - 1)
    : chunkSize;
  if (req.file.size !== expectedChunkSize) {
    return res.status(400).json({ success: false, message: 'Image upload chunk has an invalid size.' });
  }

  try {
    await db.query(
      `DELETE FROM uploaded_asset_chunks WHERE created_at < NOW() - INTERVAL '24 hours'`
    );
    await db.query(
      `INSERT INTO uploaded_asset_chunks
       (upload_id, chunk_index, total_chunks, file_name, content_type, file_size, chunk_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (upload_id, chunk_index) DO UPDATE SET
         total_chunks = EXCLUDED.total_chunks,
         file_name = EXCLUDED.file_name,
         content_type = EXCLUDED.content_type,
         file_size = EXCLUDED.file_size,
         chunk_data = EXCLUDED.chunk_data,
         created_at = CURRENT_TIMESTAMP`,
      [
        uploadId,
        chunkIndex,
        totalChunks,
        path.basename(fileName || req.file.originalname),
        req.file.mimetype,
        fileSize,
        req.file.buffer
      ]
    );

    const result = await db.query(
      `SELECT chunk_index, total_chunks, file_name, content_type, file_size, chunk_data
       FROM uploaded_asset_chunks WHERE upload_id = $1 ORDER BY chunk_index ASC`,
      [uploadId]
    );
    if (result.rows.length < totalChunks) {
      return res.status(202).json({ success: true, complete: false });
    }

    const chunks = result.rows;
    const metadataMatches = chunks.length === totalChunks && chunks.every((chunk, index) =>
      Number(chunk.chunk_index) === index &&
      Number(chunk.total_chunks) === totalChunks &&
      Number(chunk.file_size) === fileSize &&
      chunk.content_type === req.file.mimetype &&
      chunk.file_name === path.basename(fileName || req.file.originalname)
    );
    const imageData = Buffer.concat(chunks.map(chunk => Buffer.from(chunk.chunk_data)));
    if (!metadataMatches || imageData.length !== fileSize) {
      return res.status(400).json({ success: false, message: 'Image upload is incomplete or inconsistent.' });
    }

    const asset = await db.query(
      `INSERT INTO uploaded_assets (file_name, content_type, image_data)
       VALUES ($1, $2, $3) RETURNING id`,
      [chunks[0].file_name, chunks[0].content_type, imageData]
    );
    await db.query('DELETE FROM uploaded_asset_chunks WHERE upload_id = $1', [uploadId]);
    const id = asset.rows[0]?.id || asset.lastInsertRowid;

    return res.status(201).json({
      success: true,
      complete: true,
      message: 'Image uploaded successfully.',
      url: `/api/upload/${id}`,
      filename: chunks[0].file_name,
      size: imageData.length
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ success: false, message: 'Image not found.' });
  }

  try {
    const result = await db.query(
      'SELECT file_name, content_type, image_data FROM uploaded_assets WHERE id = $1 AND user_id IS NULL',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Image not found.' });
    }

    res.set({
      'Content-Type': result.rows[0].content_type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff'
    });
    if (result.rows[0].content_type === 'application/pdf') {
      const safeFileName = String(result.rows[0].file_name).replace(/[^\w.-]/g, '_');
      res.set('Content-Disposition', `attachment; filename="${safeFileName}"`);
    }
    res.send(result.rows[0].image_data);
  } catch (error) {
    next(error);
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authenticateAdmin } = require('../middleware/auth');

router.post('/', authenticateAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No image file uploaded.'
    });
  }

  const relativeUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    message: 'Image uploaded successfully.',
    url: relativeUrl,
    filename: req.file.filename,
    size: req.file.size
  });
});

module.exports = router;

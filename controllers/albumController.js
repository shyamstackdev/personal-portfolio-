const db = require('../config/database');

async function getPublishedPhotos(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, image, caption, display_order, created_at
       FROM album_photos
       WHERE is_published = true
       ORDER BY display_order ASC, id DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
}

async function getAdminPhotos(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, image, caption, display_order, is_published, created_at, updated_at
       FROM album_photos
       ORDER BY display_order ASC, id DESC`
    );
    res.json({
      success: true,
      data: result.rows.map(photo => ({ ...photo, is_published: Boolean(photo.is_published) }))
    });
  } catch (error) {
    next(error);
  }
}

function validatePhoto(body) {
  const image = typeof body.image === 'string' ? body.image.trim() : '';
  const caption = typeof body.caption === 'string' ? body.caption.trim() : '';
  const displayOrder = Number(body.display_order);

  if (!image || image.length > 500 || !caption || caption.length > 500) {
    return { error: 'An image and a caption (up to 500 characters) are required.' };
  }
  if (!/^\/api\/upload\/\d+$/.test(image)) {
    try {
      const parsed = new URL(image);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol');
    } catch {
      return { error: 'Please select an uploaded image or provide a valid HTTP or HTTPS image URL.' };
    }
  }
  if (!Number.isSafeInteger(displayOrder) || displayOrder < 0 || displayOrder > 1000000) {
    return { error: 'Display order must be a whole number between 0 and 1,000,000.' };
  }
  if (typeof body.is_published !== 'boolean') {
    return { error: 'Photo visibility must be selected.' };
  }

  return { data: { image, caption, displayOrder, isPublished: body.is_published } };
}

async function createPhoto(req, res, next) {
  try {
    const validated = validatePhoto(req.body);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });
    const photo = validated.data;
    const result = await db.query(
      `INSERT INTO album_photos (image, caption, display_order, is_published)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [photo.image, photo.caption, photo.displayOrder, photo.isPublished]
    );
    res.status(201).json({
      success: true,
      id: result.rows[0]?.id || result.lastInsertRowid,
      message: 'Album photo created.'
    });
  } catch (error) {
    next(error);
  }
}

async function updatePhoto(req, res, next) {
  try {
    const validated = validatePhoto(req.body);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });
    const photo = validated.data;
    const result = await db.query(
      `UPDATE album_photos
       SET image=$1, caption=$2, display_order=$3, is_published=$4, updated_at=CURRENT_TIMESTAMP
       WHERE id=$5 RETURNING id`,
      [photo.image, photo.caption, photo.displayOrder, photo.isPublished, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Album photo not found.' });
    res.json({ success: true, message: 'Album photo updated.' });
  } catch (error) {
    next(error);
  }
}

async function deletePhoto(req, res, next) {
  try {
    const result = await db.query('DELETE FROM album_photos WHERE id=$1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Album photo not found.' });
    res.json({ success: true, message: 'Album photo deleted.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getPublishedPhotos, getAdminPhotos, createPhoto, updatePhoto, deletePhoto };

const db = require('../config/database');

function parseTechStack(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(value || '').split(',').map(item => item.trim()).filter(Boolean);
  }
}

async function getPublicProjects(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, title, description, image, tech_stack, live_url, github_url, is_featured,
              problem_statement, solution, impact, architecture
       FROM projects WHERE is_published = true ORDER BY display_order ASC, id DESC`
    );
    res.json({ success: true, data: result.rows.map(project => ({
      ...project,
      tech_stack: parseTechStack(project.tech_stack),
      is_featured: Boolean(project.is_featured),
      has_case_study: Boolean(project.problem_statement || project.solution || project.impact || project.architecture)
    })) });
  } catch (err) {
    next(err);
  }
}

async function getAdminProjects(req, res, next) {
  try {
    const result = await db.query(
      'SELECT * FROM projects ORDER BY display_order ASC, id DESC'
    );
    res.json({ success: true, data: result.rows.map(project => ({
      ...project,
      tech_stack: parseTechStack(project.tech_stack),
      is_featured: Boolean(project.is_featured),
      is_published: Boolean(project.is_published)
    })) });
  } catch (err) {
    next(err);
  }
}

function validateProject(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!title || title.length > 255 || !description || description.length > 10000) {
    return { error: 'A title (up to 255 characters) and description (up to 10,000 characters) are required.' };
  }
  const techStack = Array.isArray(body.tech_stack)
    ? body.tech_stack.map(item => String(item).trim()).filter(Boolean).slice(0, 20)
    : [];
  const safeUrl = value => {
    if (!value) return null;
    try {
      const parsed = new URL(String(value));
      return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : undefined;
    } catch {
      return undefined;
    }
  };
  const liveUrl = safeUrl(body.live_url);
  const githubUrl = safeUrl(body.github_url);
  if (liveUrl === undefined || githubUrl === undefined) return { error: 'Project links must be valid HTTP or HTTPS URLs.' };
  const image = typeof body.image === 'string' && body.image.trim() ? body.image.trim() : null;
  if (image && image.length > 500) return { error: 'Image URL is too long.' };
  const caseStudy = {};
  for (const field of ['problem_statement', 'solution', 'impact', 'architecture']) {
    const value = typeof body[field] === 'string' ? body[field].trim() : '';
    if (value.length > 10000) return { error: 'Project case study fields must be 10,000 characters or fewer.' };
    caseStudy[field] = value;
  }
  return {
    data: {
      title,
      description,
      image,
      ...caseStudy,
      techStack,
      liveUrl,
      githubUrl,
      displayOrder: Number.isInteger(Number(body.display_order)) ? Number(body.display_order) : 0,
      isFeatured: Boolean(body.is_featured),
      isPublished: Boolean(body.is_published)
    }
  };
}

async function validateProjectImage(image) {
  if (!image) return null;

  const uploadedAsset = /^\/api\/upload\/([1-9]\d*)$/.exec(image);
  if (uploadedAsset) {
    const result = await db.query(
      'SELECT id FROM uploaded_assets WHERE id = $1 AND user_id IS NULL',
      [uploadedAsset[1]]
    );
    return result.rowCount
      ? null
      : 'Uploaded project image was not found in permanent storage. Please upload it again.';
  }

  try {
    const parsed = new URL(image);
    if (['http:', 'https:'].includes(parsed.protocol)) return null;
  } catch {
    // Reject deployment-local paths so project images cannot silently depend on ephemeral files.
  }

  return 'Project images must be uploaded using the project image picker or use a valid HTTP or HTTPS URL.';
}

async function createProject(req, res, next) {
  try {
    const validated = validateProject(req.body);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });
    const p = validated.data;
    const imageError = await validateProjectImage(p.image);
    if (imageError) return res.status(400).json({ success: false, message: imageError });
    const result = await db.query(
      `INSERT INTO projects
       (title, description, image, tech_stack, live_url, github_url, problem_statement, solution,
        impact, architecture, display_order, is_featured, is_published)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [
        p.title, p.description, p.image, JSON.stringify(p.techStack), p.liveUrl, p.githubUrl,
        p.problem_statement, p.solution, p.impact, p.architecture, p.displayOrder, p.isFeatured, p.isPublished
      ]
    );
    res.status(201).json({ success: true, id: result.rows[0]?.id || result.lastInsertRowid, message: 'Project created.' });
  } catch (err) {
    next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const validated = validateProject(req.body);
    if (validated.error) return res.status(400).json({ success: false, message: validated.error });
    const p = validated.data;
    const imageError = await validateProjectImage(p.image);
    if (imageError) return res.status(400).json({ success: false, message: imageError });
    const result = await db.query(
      `UPDATE projects SET title=$1, description=$2, image=$3, tech_stack=$4, live_url=$5,
       github_url=$6, problem_statement=$7, solution=$8, impact=$9, architecture=$10,
       display_order=$11, is_featured=$12, is_published=$13, updated_at=CURRENT_TIMESTAMP
       WHERE id=$14 RETURNING id`,
      [
        p.title, p.description, p.image, JSON.stringify(p.techStack), p.liveUrl, p.githubUrl,
        p.problem_statement, p.solution, p.impact, p.architecture, p.displayOrder,
        p.isFeatured, p.isPublished, req.params.id
      ]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Project not found.' });
    res.json({ success: true, message: 'Project updated.' });
  } catch (err) {
    next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    const result = await db.query('DELETE FROM projects WHERE id=$1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Project not found.' });
    res.json({ success: true, message: 'Project deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getPublicProjects, getAdminProjects, createProject, updateProject, deleteProject };

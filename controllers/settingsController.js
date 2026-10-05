const db = require('../config/database');

// GET /api/settings (Public)
async function getPublicSettings(req, res, next) {
  try {
    const result = await db.query('SELECT * FROM settings ORDER BY id ASC LIMIT 1');
    if (result.rows.length === 0) {
      return res.json({ success: true, data: {} });
    }
    const settings = result.rows[0];
    let socialLinks = {};
    if (typeof settings.social_links === 'string') {
      try {
        socialLinks = JSON.parse(settings.social_links);
      } catch {
        socialLinks = {};
      }
    } else if (settings.social_links && typeof settings.social_links === 'object') {
      socialLinks = settings.social_links;
    }
    res.json({
      success: true,
      data: {
        ...settings,
        social_links: socialLinks,
        project_availability: settings.project_availability !== false && settings.project_availability !== 0
      }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/settings/homepage (Public)
async function getHomepageContent(req, res, next) {
  try {
    const result = await db.query('SELECT * FROM homepage_content ORDER BY id ASC LIMIT 1');
    if (result.rows.length === 0) {
      return res.json({ success: true, data: {} });
    }
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/settings (Admin)
async function updateSettings(req, res, next) {
  try {
    const {
      site_name,
      tagline,
      logo_url,
      favicon_url,
      contact_email,
      contact_phone,
      address,
      social_links,
      footer_text,
      copyright_text,
      project_availability,
      booking_url,
      resume_url
    } = req.body;

    const isProjectAvailable = typeof project_availability === 'boolean' ? project_availability : true;
    const bookingUrl = typeof booking_url === 'string' ? booking_url.trim() : '';
    if (bookingUrl) {
      let parsedBookingUrl;
      try {
        parsedBookingUrl = new URL(bookingUrl);
      } catch {
        return res.status(400).json({ success: false, message: 'Enter a valid HTTPS calendar booking URL.' });
      }
      if (parsedBookingUrl.protocol !== 'https:') {
        return res.status(400).json({ success: false, message: 'Calendar booking URLs must use HTTPS.' });
      }
    }
    const resumeUrl = typeof resume_url === 'string' ? resume_url.trim() : null;
    if (resumeUrl && !/^\/api\/upload\/[1-9]\d*$/.test(resumeUrl)) {
      return res.status(400).json({ success: false, message: 'Choose a résumé uploaded through the admin panel.' });
    }
    if (resumeUrl) {
      const assetId = Number(resumeUrl.split('/').pop());
      const resumeAsset = await db.query(
        'SELECT content_type FROM uploaded_assets WHERE id = $1',
        [assetId]
      );
      if (resumeAsset.rows[0]?.content_type !== 'application/pdf') {
        return res.status(400).json({ success: false, message: 'The selected résumé must be a stored PDF file.' });
      }
    }

    const socialLinksJson = typeof social_links === 'object' ? JSON.stringify(social_links) : (social_links || '{}');

    const check = await db.query('SELECT id, resume_url FROM settings LIMIT 1');
    if (check.rows.length === 0) {
      await db.query(
        `INSERT INTO settings (
          site_name, tagline, logo_url, favicon_url, contact_email, contact_phone, address,
          social_links, footer_text, copyright_text, project_availability, booking_url, resume_url
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          site_name, tagline, logo_url, favicon_url, contact_email, contact_phone, address,
          socialLinksJson, footer_text, copyright_text, isProjectAvailable, bookingUrl, resumeUrl || ''
        ]
      );
    } else {
      const id = check.rows[0].id;
      await db.query(
        `UPDATE settings SET
          site_name = $1,
          tagline = $2,
          logo_url = $3,
          favicon_url = $4,
          contact_email = $5,
          contact_phone = $6,
          address = $7,
          social_links = $8,
          footer_text = $9,
          copyright_text = $10,
          project_availability = $11,
          booking_url = $12,
          resume_url = $13,
          updated_at = NOW()
         WHERE id = $14`,
        [
          site_name, tagline, logo_url, favicon_url, contact_email, contact_phone, address,
          socialLinksJson, footer_text, copyright_text, isProjectAvailable, bookingUrl,
          resumeUrl === null ? check.rows[0].resume_url || '' : resumeUrl, id
        ]
      );
    }

    res.json({
      success: true,
      message: 'Website settings updated successfully'
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admin/homepage (Admin)
async function updateHomepageContent(req, res, next) {
  try {
    const {
      hero_badge,
      hero_title,
      hero_description,
      hero_image,
      hero_primary_cta_text,
      hero_primary_cta_url,
      hero_secondary_cta_text,
      hero_secondary_cta_url,
      about_title,
      about_description,
      about_image,
      about_experience_years,
      about_projects_completed,
      about_happy_clients,
      services_section_title,
      services_section_subtitle,
      blog_section_title,
      blog_section_subtitle,
      contact_cta_title,
      contact_cta_description,
      contact_cta_btn_text
    } = req.body;

    const check = await db.query('SELECT id FROM homepage_content LIMIT 1');
    if (check.rows.length === 0) {
      await db.query(
        `INSERT INTO homepage_content (
          hero_badge, hero_title, hero_description, hero_image,
          hero_primary_cta_text, hero_primary_cta_url, hero_secondary_cta_text, hero_secondary_cta_url,
          about_title, about_description, about_image,
          about_experience_years, about_projects_completed, about_happy_clients,
          services_section_title, services_section_subtitle,
          blog_section_title, blog_section_subtitle,
          contact_cta_title, contact_cta_description, contact_cta_btn_text
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8,
          $9, $10, $11,
          $12, $13, $14,
          $15, $16,
          $17, $18,
          $19, $20, $21
        )`,
        [
          hero_badge, hero_title, hero_description, hero_image,
          hero_primary_cta_text, hero_primary_cta_url, hero_secondary_cta_text, hero_secondary_cta_url,
          about_title, about_description, about_image,
          about_experience_years, about_projects_completed, about_happy_clients,
          services_section_title, services_section_subtitle,
          blog_section_title, blog_section_subtitle,
          contact_cta_title, contact_cta_description, contact_cta_btn_text
        ]
      );
    } else {
      const id = check.rows[0].id;
      await db.query(
        `UPDATE homepage_content SET
          hero_badge = $1,
          hero_title = $2,
          hero_description = $3,
          hero_image = $4,
          hero_primary_cta_text = $5,
          hero_primary_cta_url = $6,
          hero_secondary_cta_text = $7,
          hero_secondary_cta_url = $8,
          about_title = $9,
          about_description = $10,
          about_image = $11,
          about_experience_years = $12,
          about_projects_completed = $13,
          about_happy_clients = $14,
          services_section_title = $15,
          services_section_subtitle = $16,
          blog_section_title = $17,
          blog_section_subtitle = $18,
          contact_cta_title = $19,
          contact_cta_description = $20,
          contact_cta_btn_text = $21,
          updated_at = NOW()
         WHERE id = $22`,
        [
          hero_badge, hero_title, hero_description, hero_image,
          hero_primary_cta_text, hero_primary_cta_url, hero_secondary_cta_text, hero_secondary_cta_url,
          about_title, about_description, about_image,
          about_experience_years, about_projects_completed, about_happy_clients,
          services_section_title, services_section_subtitle,
          blog_section_title, blog_section_subtitle,
          contact_cta_title, contact_cta_description, contact_cta_btn_text,
          id
        ]
      );
    }

    res.json({
      success: true,
      message: 'Homepage CMS content updated successfully'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicSettings,
  getHomepageContent,
  updateSettings,
  updateHomepageContent
};

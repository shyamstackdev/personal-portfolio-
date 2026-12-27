const db = require('../config/database');
const defaultAboutContent = require('../database/about-content');
const ALLOWED_CMS_ROUTES = new Set([
  '/', '/index.html', '/about.html', '/services.html', '/projects.html', '/album.html',
  '/testimonials.html', '/articles', '/chat', '/contact.html', '/privacy', '/terms', '/now'
]);
const DEFAULT_NAVIGATION_LINKS = [
  ['Home', '/index.html'], ['About', '/about.html'], ['Now', '/now'], ['Services', '/services.html'],
  ['Projects', '/projects.html'], ['Album', '/album.html'], ['Testimonials', '/testimonials.html'],
  ['Articles', '/articles'], ['AI Chat', '/chat'], ['Contact', '/contact.html']
].map(([label, href], order) => ({ label, href, visible: true, order }));
const DEFAULT_FOOTER_LINKS = [
  ['Home', '/index.html'], ['About Me', '/about.html'], ['Engineering Services', '/services.html'],
  ['Now', '/now'], ['Projects', '/projects.html'], ['Album', '/album.html'], ['Testimonials', '/testimonials.html'],
  ['Technical Articles', '/articles'], ['Contact & Inquiries', '/contact.html'],
  ['Privacy Policy', '/privacy'], ['Terms of Usage', '/terms']
].map(([label, href], order) => ({ label, href, visible: true, order }));
const MAX_HOMEPAGE_BANNERS = 10;
const HOMEPAGE_BANNER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function parseJsonArray(value, fallback) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function normalizeHomepageBannerUrls(value, legacyValue) {
  if (value === undefined && legacyValue !== undefined && typeof legacyValue !== 'string') {
    return { error: 'Choose valid uploaded homepage banner images.' };
  }
  const urls = value === undefined
    ? (typeof legacyValue === 'string' && legacyValue.trim() ? [legacyValue.trim()] : [])
    : value;
  if (!Array.isArray(urls) || urls.length > MAX_HOMEPAGE_BANNERS
    || urls.some(url => typeof url !== 'string' || !/^\/api\/upload\/[1-9]\d*$/.test(url.trim()))
    || new Set(urls.map(url => url.trim())).size !== urls.length) {
    return { error: `Choose up to ${MAX_HOMEPAGE_BANNERS} unique banner images uploaded through the admin panel.` };
  }
  return { urls: urls.map(url => url.trim()) };
}

async function validateHomepageBannerAssets(urls) {
  if (!urls.length) return true;
  const assetIds = urls.map(url => Number(url.split('/').pop()));
  const placeholders = assetIds.map((_, index) => `$${index + 1}`).join(', ');
  const result = await db.query(
    `SELECT id, content_type FROM uploaded_assets WHERE id IN (${placeholders})`,
    assetIds
  );
  const validIds = new Set(result.rows
    .filter(asset => HOMEPAGE_BANNER_TYPES.has(asset.content_type))
    .map(asset => Number(asset.id)));
  return assetIds.every(id => validIds.has(id));
}

function normalizeInternalLinks(value, fallback) {
  let links = value;
  if (typeof links === 'string') {
    try {
      links = JSON.parse(links);
    } catch {
      return { error: 'Navigation and footer links must be valid JSON arrays.' };
    }
  }
  if (links === undefined) return { links: fallback };
  if (!Array.isArray(links) || links.length === 0 || links.length > 20) {
    return { error: 'Provide an array containing between 1 and 20 links.' };
  }

  const seenRoutes = new Set();
  const normalized = [];
  for (const [index, link] of links.entries()) {
    if (!link || typeof link !== 'object' || typeof link.label !== 'string'
      || !link.label.trim() || link.label.trim().length > 50
      || typeof link.href !== 'string' || !ALLOWED_CMS_ROUTES.has(link.href)
      || (link.visible !== undefined && typeof link.visible !== 'boolean')) {
      return { error: `Link ${index + 1} has an invalid label, route, or visibility setting.` };
    }
    if (seenRoutes.has(link.href)) {
      return { error: `The route ${link.href} can only appear once in each link list.` };
    }
    seenRoutes.add(link.href);
    normalized.push({
      label: link.label.trim(),
      href: link.href,
      visible: link.visible !== false,
      order: Number.isSafeInteger(link.order) && link.order >= 0 ? link.order : index
    });
  }
  if (!normalized.some(link => link.visible)) {
    return { error: 'At least one link must remain visible.' };
  }
  return { links: normalized.sort((a, b) => a.order - b.order) };
}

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
        share_image_urls: parseJsonArray(
          settings.share_image_urls,
          settings.share_image_url ? [settings.share_image_url] : []
        ),
        navigation_links: parseJsonArray(settings.navigation_links, DEFAULT_NAVIGATION_LINKS),
        footer_links: parseJsonArray(settings.footer_links, DEFAULT_FOOTER_LINKS),
        project_availability: settings.project_availability !== false && settings.project_availability !== 0,
        cookie_gate_enabled: settings.cookie_gate_enabled !== false && settings.cookie_gate_enabled !== 0,
        install_prompt_enabled: settings.install_prompt_enabled !== false && settings.install_prompt_enabled !== 0
      }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/settings/homepage (Public)
async function getHomepageContent(req, res, next) {
  try {
    const [result, settingsResult] = await Promise.all([
      db.query('SELECT * FROM homepage_content ORDER BY id ASC LIMIT 1'),
      db.query('SELECT share_image_url, share_image_urls FROM settings ORDER BY id ASC LIMIT 1')
    ]);
    const shareImageUrls = parseJsonArray(settingsResult.rows[0]?.share_image_urls, []);
    const displayBannerUrls = shareImageUrls.length
      ? shareImageUrls
      : (settingsResult.rows[0]?.share_image_url ? [settingsResult.rows[0].share_image_url] : []);
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        data: {
          about_title: defaultAboutContent.title,
          about_description: defaultAboutContent.description,
          share_image_url: settingsResult.rows[0]?.share_image_url || '',
          share_image_urls: displayBannerUrls
        }
      });
    }
    res.json({
      success: true,
      data: {
        ...result.rows[0],
        share_image_url: settingsResult.rows[0]?.share_image_url || '',
        share_image_urls: displayBannerUrls
      }
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/settings/now (Public)
async function getNowContent(req, res, next) {
  try {
    const result = await db.query(
      'SELECT now_learning, now_building, now_looking_for FROM settings ORDER BY id ASC LIMIT 1'
    );
    res.json({
      success: true,
      data: result.rows[0] || { now_learning: '', now_building: '', now_looking_for: '' }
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
      navigation_links,
      footer_links,
      footer_text,
      copyright_text,
      header_cta_text,
      header_cta_url,
      project_availability,
      booking_url,
      resume_url,
      share_image_url,
      share_image_urls,
      cookie_gate_enabled,
      cookie_gate_title,
      cookie_gate_message,
      install_prompt_enabled,
      install_prompt_title,
      install_prompt_message,
      install_prompt_button_text,
      now_learning,
      now_building,
      now_looking_for
    } = req.body;

    for (const [field, value] of Object.entries({
      now_learning,
      now_building,
      now_looking_for
    })) {
      if (value !== undefined && (typeof value !== 'string' || value.length > 3000)) {
        return res.status(400).json({
          success: false,
          message: `${field.replaceAll('_', ' ')} must be text no longer than 3000 characters.`
        });
      }
    }

    const isProjectAvailable = typeof project_availability === 'boolean' ? project_availability : true;
    const headerCtaText = typeof header_cta_text === 'string' && header_cta_text.trim()
      ? header_cta_text.trim().slice(0, 100)
      : null;
    const headerCtaUrl = typeof header_cta_url === 'string' && header_cta_url.trim()
      ? header_cta_url.trim()
      : null;
    if (headerCtaUrl && !ALLOWED_CMS_ROUTES.has(headerCtaUrl)) {
      return res.status(400).json({ success: false, message: 'Choose an approved internal route for the header CTA.' });
    }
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
    const normalizedBannerUrls = normalizeHomepageBannerUrls(share_image_urls, share_image_url);
    if (normalizedBannerUrls.error) {
      return res.status(400).json({ success: false, message: normalizedBannerUrls.error });
    }
    if ((share_image_urls !== undefined || share_image_url !== undefined)
      && !(await validateHomepageBannerAssets(normalizedBannerUrls.urls))) {
      return res.status(400).json({ success: false, message: 'The banners must be uploaded JPG, PNG, or WebP images.' });
    }

    const check = await db.query(
      `SELECT id, resume_url, share_image_url, share_image_urls, navigation_links, footer_links, header_cta_text, header_cta_url,
        cookie_gate_enabled, cookie_gate_title, cookie_gate_message,
        install_prompt_enabled, install_prompt_title, install_prompt_message, install_prompt_button_text,
        now_learning, now_building, now_looking_for
       FROM settings LIMIT 1`
    );
    const oldSettings = check.rows[0] || {};
    const defaultNavigation = parseJsonArray(oldSettings.navigation_links, DEFAULT_NAVIGATION_LINKS);
    const defaultFooter = parseJsonArray(oldSettings.footer_links, DEFAULT_FOOTER_LINKS);
    const savedShareImageUrls = share_image_urls !== undefined || share_image_url !== undefined
      ? normalizedBannerUrls.urls
      : parseJsonArray(oldSettings.share_image_urls, oldSettings.share_image_url ? [oldSettings.share_image_url] : []);
    const savedShareImageUrl = savedShareImageUrls[0] || '';
    const navigationResult = normalizeInternalLinks(navigation_links, defaultNavigation);
    const footerResult = normalizeInternalLinks(footer_links, defaultFooter);
    if (navigationResult.error || footerResult.error) {
      return res.status(400).json({
        success: false,
        message: navigationResult.error || footerResult.error
      });
    }
    const socialLinksJson = typeof social_links === 'object' ? JSON.stringify(social_links) : (social_links || '{}');
    const navigationLinksJson = JSON.stringify(navigationResult.links);
    const footerLinksJson = JSON.stringify(footerResult.links);
    const cookieGateEnabled = typeof cookie_gate_enabled === 'boolean'
      ? cookie_gate_enabled
      : oldSettings.cookie_gate_enabled !== false && oldSettings.cookie_gate_enabled !== 0;
    const installPromptEnabled = typeof install_prompt_enabled === 'boolean'
      ? install_prompt_enabled
      : oldSettings.install_prompt_enabled !== false && oldSettings.install_prompt_enabled !== 0;
    const cookieGateTitle = normalizeSettingsText(
      cookie_gate_title, oldSettings.cookie_gate_title, 'Human Verification & Cookies', 120
    );
    const cookieGateMessage = normalizeSettingsText(
      cookie_gate_message, oldSettings.cookie_gate_message,
      'To access this portfolio, please complete the human verification and accept our cookie policy.', 1000
    );
    const installPromptTitle = normalizeSettingsText(
      install_prompt_title, oldSettings.install_prompt_title, 'Install this website', 120
    );
    const installPromptMessage = normalizeSettingsText(
      install_prompt_message, oldSettings.install_prompt_message,
      'Add this portfolio to your home screen for quick access.', 500
    );
    const installPromptButtonText = normalizeSettingsText(
      install_prompt_button_text, oldSettings.install_prompt_button_text, 'Install', 50
    );
    const nowLearning = normalizeSettingsText(now_learning, oldSettings.now_learning, '', 3000);
    const nowBuilding = normalizeSettingsText(now_building, oldSettings.now_building, '', 3000);
    const nowLookingFor = normalizeSettingsText(now_looking_for, oldSettings.now_looking_for, '', 3000);

    if (check.rows.length === 0) {
      await db.query(
        `INSERT INTO settings (
          site_name, tagline, logo_url, favicon_url, contact_email, contact_phone, address,
          social_links, navigation_links, footer_links, footer_text, copyright_text, header_cta_text, header_cta_url,
          share_image_url,
          share_image_urls,
          project_availability, booking_url, resume_url, cookie_gate_enabled, cookie_gate_title, cookie_gate_message,
          install_prompt_enabled, install_prompt_title, install_prompt_message, install_prompt_button_text,
          now_learning, now_building, now_looking_for
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)`,
        [
          site_name, tagline, logo_url, favicon_url, contact_email, contact_phone, address,
          socialLinksJson, navigationLinksJson, footerLinksJson, footer_text, copyright_text,
          headerCtaText || 'Let\'s Talk', headerCtaUrl || '/contact.html', savedShareImageUrl,
          JSON.stringify(savedShareImageUrls),
          isProjectAvailable, bookingUrl, resumeUrl || '', cookieGateEnabled, cookieGateTitle, cookieGateMessage,
          installPromptEnabled, installPromptTitle, installPromptMessage, installPromptButtonText,
          nowLearning, nowBuilding, nowLookingFor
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
          navigation_links = $9,
          footer_links = $10,
          footer_text = $11,
          copyright_text = $12,
          header_cta_text = $13,
          header_cta_url = $14,
          share_image_url = $15,
          share_image_urls = $16,
          project_availability = $17,
          booking_url = $18,
          resume_url = $19,
          cookie_gate_enabled = $20,
          cookie_gate_title = $21,
          cookie_gate_message = $22,
          install_prompt_enabled = $23,
          install_prompt_title = $24,
          install_prompt_message = $25,
          install_prompt_button_text = $26,
          now_learning = $27,
          now_building = $28,
          now_looking_for = $29,
          updated_at = NOW()
         WHERE id = $30`,
        [
          site_name, tagline, logo_url, favicon_url, contact_email, contact_phone, address,
          socialLinksJson, navigationLinksJson, footerLinksJson, footer_text, copyright_text,
          headerCtaText || oldSettings.header_cta_text || 'Let\'s Talk',
          headerCtaUrl || oldSettings.header_cta_url || '/contact.html',
          savedShareImageUrl,
          JSON.stringify(savedShareImageUrls),
          isProjectAvailable, bookingUrl,
          resumeUrl === null ? oldSettings.resume_url || '' : resumeUrl, cookieGateEnabled, cookieGateTitle,
          cookieGateMessage, installPromptEnabled, installPromptTitle, installPromptMessage,
          installPromptButtonText, nowLearning, nowBuilding, nowLookingFor, id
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

function normalizeSettingsText(value, previousValue, defaultValue, maxLength) {
  const candidate = typeof value === 'string' ? value : previousValue;
  return (typeof candidate === 'string' && candidate.trim() ? candidate.trim() : defaultValue)
    .slice(0, maxLength);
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
      contact_cta_btn_text,
      contact_cta_btn_url,
      share_image_url,
      share_image_urls
    } = req.body;
    const contactCtaUrl = typeof contact_cta_btn_url === 'string' && contact_cta_btn_url.trim()
      ? contact_cta_btn_url.trim()
      : '/contact.html';
    if (!ALLOWED_CMS_ROUTES.has(contactCtaUrl)) {
      return res.status(400).json({ success: false, message: 'Choose an approved internal route for the contact CTA.' });
    }
    const normalizedBannerUrls = normalizeHomepageBannerUrls(share_image_urls, share_image_url);
    if (normalizedBannerUrls.error) {
      return res.status(400).json({ success: false, message: normalizedBannerUrls.error });
    }
    if ((share_image_urls !== undefined || share_image_url !== undefined)
      && !(await validateHomepageBannerAssets(normalizedBannerUrls.urls))) {
      return res.status(400).json({ success: false, message: 'The homepage banners must be uploaded JPG, PNG, or WebP images.' });
    }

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
          contact_cta_title, contact_cta_description, contact_cta_btn_text, contact_cta_btn_url
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8,
          $9, $10, $11,
          $12, $13, $14,
          $15, $16,
          $17, $18,
          $19, $20, $21, $22
        )`,
        [
          hero_badge, hero_title, hero_description, hero_image,
          hero_primary_cta_text, hero_primary_cta_url, hero_secondary_cta_text, hero_secondary_cta_url,
          about_title, about_description, about_image,
          about_experience_years, about_projects_completed, about_happy_clients,
          services_section_title, services_section_subtitle,
          blog_section_title, blog_section_subtitle,
          contact_cta_title, contact_cta_description, contact_cta_btn_text, contactCtaUrl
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
          contact_cta_btn_url = $22,
          updated_at = NOW()
         WHERE id = $23`,
        [
          hero_badge, hero_title, hero_description, hero_image,
          hero_primary_cta_text, hero_primary_cta_url, hero_secondary_cta_text, hero_secondary_cta_url,
          about_title, about_description, about_image,
          about_experience_years, about_projects_completed, about_happy_clients,
          services_section_title, services_section_subtitle,
          blog_section_title, blog_section_subtitle,
          contact_cta_title, contact_cta_description, contact_cta_btn_text, contactCtaUrl,
          id
        ]
      );
    }

    if (share_image_urls !== undefined || share_image_url !== undefined) {
      const shareImageUrl = normalizedBannerUrls.urls[0] || '';
      const settingsResult = await db.query('SELECT id FROM settings ORDER BY id ASC LIMIT 1');
      if (settingsResult.rows.length) {
        await db.query('UPDATE settings SET share_image_url = $1, share_image_urls = $2, updated_at = NOW() WHERE id = $3', [
          shareImageUrl,
          JSON.stringify(normalizedBannerUrls.urls),
          settingsResult.rows[0].id
        ]);
      } else {
        await db.query('INSERT INTO settings (share_image_url, share_image_urls) VALUES ($1, $2)', [
          shareImageUrl, JSON.stringify(normalizedBannerUrls.urls)
        ]);
      }
    }

    res.json({
      success: true,
      message: 'Homepage CMS content updated successfully'
    });
  } catch (err) {
    next(err);
  }
}

async function updateHomepageBanner(req, res, next) {
  try {
    const { share_image_url, share_image_urls } = req.body;
    const normalizedBannerUrls = normalizeHomepageBannerUrls(share_image_urls, share_image_url);
    if (normalizedBannerUrls.error) {
      return res.status(400).json({ success: false, message: normalizedBannerUrls.error });
    }
    if (share_image_urls === undefined && typeof share_image_url !== 'string') {
      return res.status(400).json({ success: false, message: 'Choose valid uploaded homepage banner images.' });
    }
    if (!(await validateHomepageBannerAssets(normalizedBannerUrls.urls))) {
      return res.status(400).json({ success: false, message: 'The homepage banners must be uploaded JPG, PNG, or WebP images.' });
    }

    const shareImageUrl = normalizedBannerUrls.urls[0] || '';
    const settingsResult = await db.query('SELECT id FROM settings ORDER BY id ASC LIMIT 1');
    if (settingsResult.rows.length) {
      await db.query('UPDATE settings SET share_image_url = $1, share_image_urls = $2, updated_at = NOW() WHERE id = $3', [
        shareImageUrl,
        JSON.stringify(normalizedBannerUrls.urls),
        settingsResult.rows[0].id
      ]);
    } else {
      await db.query('INSERT INTO settings (share_image_url, share_image_urls) VALUES ($1, $2)', [
        shareImageUrl, JSON.stringify(normalizedBannerUrls.urls)
      ]);
    }

    res.json({
      success: true,
      message: normalizedBannerUrls.urls.length ? 'Homepage banners published.' : 'Homepage banners removed.'
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicSettings,
  getHomepageContent,
  getNowContent,
  updateSettings,
  updateHomepageContent,
  updateHomepageBanner
};

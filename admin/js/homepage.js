// Admin Homepage CMS Editor Logic

const homepageImagePreviewObjectUrls = new Map();

document.addEventListener('DOMContentLoaded', async () => {
  await loadHomepageSettings();
  setupEventListeners();
  if (window.location.hash === '#about-section') {
    document.getElementById('about-section')?.scrollIntoView({ block: 'start' });
  }
});

async function loadHomepageSettings() {
  try {
    const res = await adminFetch('/api/settings/homepage');
    if (!res.success || !res.data) return;
    const cms = res.data;

    // Hero
    setVal('cms-hero-badge', cms.hero_badge);
    setVal('cms-hero-title', cms.hero_title);
    setVal('cms-hero-desc', cms.hero_description);
    setVal('cms-hero-image', cms.hero_image);
    setHomepageImagePreview('cms-hero-image-preview', cms.hero_image);
    setVal('cms-hero-primary-text', cms.hero_primary_cta_text);
    setVal('cms-hero-primary-url', cms.hero_primary_cta_url);
    setVal('cms-hero-secondary-text', cms.hero_secondary_cta_text);
    setVal('cms-hero-secondary-url', cms.hero_secondary_cta_url);

    // About
    setVal('cms-about-title', cms.about_title);
    setVal('cms-about-desc', cms.about_description);
    setVal('cms-about-image', cms.about_image);
    setHomepageImagePreview('cms-about-image-preview', cms.about_image);
    setVal('cms-stat-years', cms.about_experience_years);
    setVal('cms-stat-projects', cms.about_projects_completed);
    setVal('cms-stat-clients', cms.about_happy_clients);

    // Section Titles
    setVal('cms-services-title', cms.services_section_title);
    setVal('cms-services-subtitle', cms.services_section_subtitle);
    setVal('cms-blog-title', cms.blog_section_title);
    setVal('cms-blog-subtitle', cms.blog_section_subtitle);

    // Contact CTA
    setVal('cms-contact-cta-title', cms.contact_cta_title);
    setVal('cms-contact-cta-desc', cms.contact_cta_description);
    setVal('cms-contact-cta-btn', cms.contact_cta_btn_text);

  } catch (err) {
    showAdminToast(`Failed to load homepage settings: ${err.message}`, 'error');
  }
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el && val !== undefined && val !== null) {
    el.value = val;
  }
}

function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function setupEventListeners() {
  setupHomepageImagePicker('hero-image-upload-button', 'hero-image-upload-file', 'cms-hero-image', 'cms-hero-image-preview', 'hero');
  setupHomepageImagePicker('about-image-upload-button', 'about-image-upload-file', 'cms-about-image', 'cms-about-image-preview', 'about');

  // Form Save
  const form = document.getElementById('homepage-cms-form');
  form?.addEventListener('submit', saveHomepageCMS);
  document.getElementById('save-homepage-top-btn')?.addEventListener('click', () => form.requestSubmit());
}

function setHomepageImagePreview(previewId, url) {
  const preview = document.getElementById(previewId);
  const previousObjectUrl = homepageImagePreviewObjectUrls.get(previewId);
  if (previousObjectUrl && previousObjectUrl !== url) {
    URL.revokeObjectURL(previousObjectUrl);
    homepageImagePreviewObjectUrls.delete(previewId);
  }
  if (!preview) return;

  if (url) {
    if (url.startsWith('blob:')) homepageImagePreviewObjectUrls.set(previewId, url);
    preview.src = url;
    preview.classList.remove('hidden');
  } else {
    preview.removeAttribute('src');
    preview.classList.add('hidden');
  }
}

function setupHomepageImagePicker(buttonId, inputId, fieldId, previewId, sectionName) {
  const button = document.getElementById(buttonId);
  const fileInput = document.getElementById(inputId);
  if (!button || !fileInput) return;

  button.textContent = document.getElementById(fieldId).value ? 'Change image' : 'Choose image';
  button.addEventListener('click', () => {
    fileInput.value = '';
    fileInput.click();
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;

    const previousImage = document.getElementById(fieldId).value;
    button.disabled = true;
    button.textContent = 'Uploading image...';
    setHomepageImagePreview(previewId, URL.createObjectURL(file));
    try {
      showAdminToast(`Uploading ${sectionName} image...`, 'info');
      const url = await uploadAdminFileInChunks(file);
      document.getElementById(fieldId).value = url;
      setHomepageImagePreview(previewId, url);
      showAdminToast(`${sectionName[0].toUpperCase()}${sectionName.slice(1)} image uploaded!`, 'success');
    } catch (err) {
      setHomepageImagePreview(previewId, previousImage);
      showAdminToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      fileInput.value = '';
      button.disabled = false;
      button.textContent = document.getElementById(fieldId).value ? 'Change image' : 'Choose image';
    }
  });
}

async function saveHomepageCMS(e) {
  e.preventDefault();

  const payload = {
    hero_badge: getVal('cms-hero-badge'),
    hero_title: getVal('cms-hero-title'),
    hero_description: getVal('cms-hero-desc'),
    hero_image: getVal('cms-hero-image'),
    hero_primary_cta_text: getVal('cms-hero-primary-text'),
    hero_primary_cta_url: getVal('cms-hero-primary-url'),
    hero_secondary_cta_text: getVal('cms-hero-secondary-text'),
    hero_secondary_cta_url: getVal('cms-hero-secondary-url'),
    about_title: getVal('cms-about-title'),
    about_description: getVal('cms-about-desc'),
    about_image: getVal('cms-about-image'),
    about_experience_years: getVal('cms-stat-years'),
    about_projects_completed: getVal('cms-stat-projects'),
    about_happy_clients: getVal('cms-stat-clients'),
    services_section_title: getVal('cms-services-title'),
    services_section_subtitle: getVal('cms-services-subtitle'),
    blog_section_title: getVal('cms-blog-title'),
    blog_section_subtitle: getVal('cms-blog-subtitle'),
    contact_cta_title: getVal('cms-contact-cta-title'),
    contact_cta_description: getVal('cms-contact-cta-desc'),
    contact_cta_btn_text: getVal('cms-contact-cta-btn')
  };

  const btn = document.getElementById('save-homepage-bottom-btn');
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner mr-2"></span> Saving Changes...`;

  try {
    await adminFetch('/api/admin/homepage', {
      method: 'PUT',
      body: payload
    });

    showAdminToast('Homepage CMS updated successfully! Changes are live.', 'success');
  } catch (err) {
    showAdminToast(`Save failed: ${err.message}`, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `
      <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
      <span>Save All Homepage Content</span>
    `;
  }
}

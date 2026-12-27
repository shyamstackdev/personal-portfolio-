// Admin Homepage CMS Editor Logic

const homepageImagePreviewObjectUrls = new Map();
let homepageBannerUrls = [];
const MAX_HOMEPAGE_BANNERS = 10;

document.addEventListener('DOMContentLoaded', async () => {
  await loadHomepageSettings();
  setupEventListeners();
  if (window.location.hash === '#about-section' || window.location.hash === '#sharing-banner-image') {
    document.querySelector(window.location.hash)?.scrollIntoView({ block: 'start' });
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
    homepageBannerUrls = Array.isArray(cms.share_image_urls)
      ? [...cms.share_image_urls]
      : (cms.share_image_url ? [cms.share_image_url] : []);
    updateSharingBannerControls();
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
    setVal('cms-contact-cta-url', cms.contact_cta_btn_url || '/contact.html');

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
  setupSharingBannerPicker();

  // Form Save
  const form = document.getElementById('homepage-cms-form');
  form?.addEventListener('submit', saveHomepageCMS);
  document.getElementById('save-homepage-top-btn')?.addEventListener('click', () => form.requestSubmit());
}

function updateSharingBannerControls(fileName) {
  const gallery = document.getElementById('cms-sharing-banner-gallery');
  const filename = document.getElementById('cms-sharing-banner-filename');
  const removeButton = document.getElementById('sharing-banner-remove-button');
  if (!gallery || !filename || !removeButton) return;

  gallery.replaceChildren();
  homepageBannerUrls.forEach((url, index) => {
    const card = document.createElement('div');
    card.className = 'flex min-w-0 items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3';
    const image = document.createElement('img');
    image.src = url;
    image.alt = `Homepage banner ${index + 1} preview`;
    image.className = 'h-20 w-28 shrink-0 rounded-lg border border-slate-700 bg-slate-950 object-cover';
    const details = document.createElement('div');
    details.className = 'min-w-0 flex-1';
    const title = document.createElement('p');
    title.className = 'truncate text-xs font-medium text-white';
    title.textContent = `Banner image ${index + 1}`;
    const actions = document.createElement('div');
    actions.className = 'mt-2 flex gap-2';
    const moveButton = (label, direction, disabled) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.disabled = disabled;
      button.className = 'rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 disabled:opacity-40';
      button.setAttribute('aria-label', `${label} banner image ${index + 1}`);
      button.addEventListener('click', () => moveHomepageBanner(index, direction));
      return button;
    };
    actions.append(
      moveButton('Move up', -1, index === 0),
      moveButton('Move down', 1, index === homepageBannerUrls.length - 1)
    );
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = 'Remove';
    deleteButton.className = 'rounded border border-rose-900 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-950';
    deleteButton.setAttribute('aria-label', `Remove banner image ${index + 1}`);
    deleteButton.addEventListener('click', () => removeHomepageBanner(index));
    actions.append(deleteButton);
    details.append(title, actions);
    card.append(image, details);
    gallery.append(card);
  });

  filename.textContent = fileName || (homepageBannerUrls.length
    ? `${homepageBannerUrls.length} image${homepageBannerUrls.length === 1 ? '' : 's'} published on the homepage.`
    : 'No homepage banner images selected.');
  removeButton.classList.toggle('hidden', homepageBannerUrls.length === 0);
}

function setupSharingBannerPicker() {
  const button = document.getElementById('sharing-banner-upload-button');
  const fileInput = document.getElementById('sharing-banner-upload-file');
  const status = document.getElementById('cms-sharing-banner-status');
  if (!button || !fileInput || !status) return;

  button.textContent = 'Add banner images';
  button.addEventListener('click', () => {
    fileInput.value = '';
    fileInput.click();
  });
  fileInput.addEventListener('change', async () => {
    const files = Array.from(fileInput.files || []);
    if (!files.length) return;
    if (homepageBannerUrls.length + files.length > MAX_HOMEPAGE_BANNERS) {
      status.textContent = `You can publish up to ${MAX_HOMEPAGE_BANNERS} banner images.`;
      fileInput.value = '';
      return;
    }
    const invalidFile = files.find(file =>
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024
    );
    if (invalidFile) {
      status.textContent = invalidFile.size > 5 * 1024 * 1024
        ? `${invalidFile.name} is larger than 5 MB.`
        : `${invalidFile.name} is not a JPG, PNG, or WebP image.`;
      fileInput.value = '';
      return;
    }

    button.disabled = true;
    button.textContent = 'Uploading images...';
    try {
      const addedUrls = [];
      for (const [index, file] of files.entries()) {
        status.textContent = `Uploading image ${index + 1} of ${files.length}...`;
        addedUrls.push(await uploadAdminFileInChunks(file));
      }
      await saveHomepageBannerUrls([...homepageBannerUrls, ...addedUrls]);
      status.textContent = `${addedUrls.length} banner image${addedUrls.length === 1 ? '' : 's'} published on the homepage.`;
    } catch (error) {
      status.textContent = `Banner upload failed: ${error.message}`;
    } finally {
      fileInput.value = '';
      button.disabled = false;
      button.textContent = 'Add banner images';
    }
  });

  document.getElementById('sharing-banner-remove-button')?.addEventListener('click', () => {
    button.disabled = true;
    saveHomepageBannerUrls([]).then(() => {
      status.textContent = 'All homepage banner images removed.';
    }).catch(error => {
      status.textContent = `Could not remove homepage banners: ${error.message}`;
    }).finally(() => {
      button.disabled = false;
    });
  });
}

async function saveHomepageBannerUrls(urls) {
  await adminFetch('/api/admin/homepage/banner', {
    method: 'PUT',
    body: { share_image_urls: urls }
  });
  homepageBannerUrls = urls;
  updateSharingBannerControls();
}

async function removeHomepageBanner(index) {
  const urls = homepageBannerUrls.filter((_, currentIndex) => currentIndex !== index);
  try {
    await saveHomepageBannerUrls(urls);
    document.getElementById('cms-sharing-banner-status').textContent = 'Banner image removed.';
  } catch (error) {
    document.getElementById('cms-sharing-banner-status').textContent = `Could not remove banner: ${error.message}`;
  }
}

async function moveHomepageBanner(index, direction) {
  const urls = [...homepageBannerUrls];
  const nextIndex = index + direction;
  [urls[index], urls[nextIndex]] = [urls[nextIndex], urls[index]];
  try {
    await saveHomepageBannerUrls(urls);
    document.getElementById('cms-sharing-banner-status').textContent = 'Banner image order updated.';
  } catch (error) {
    document.getElementById('cms-sharing-banner-status').textContent = `Could not update banner order: ${error.message}`;
  }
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
    contact_cta_btn_text: getVal('cms-contact-cta-btn'),
    contact_cta_btn_url: getVal('cms-contact-cta-url')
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

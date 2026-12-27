// Admin Settings & Security Logic

document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([
    loadBrandingSettings(),
    loadAdminProfile()
  ]);
  setupEventListeners();
});

async function loadBrandingSettings() {
  try {
    const res = await adminFetch('/api/settings');
    if (!res.success || !res.data) return;
    const s = res.data;

    setVal('settings-site-name', s.site_name);
    setVal('settings-tagline', s.tagline);
    setVal('settings-contact-email', s.contact_email);
    setVal('settings-contact-phone', s.contact_phone);
    setVal('settings-address', s.address);
    const availabilityInput = document.getElementById('settings-project-availability');
    if (availabilityInput) availabilityInput.checked = s.project_availability !== false && s.project_availability !== 0;
    setVal('settings-booking-url', s.booking_url || '');
    setVal('settings-resume-url', s.resume_url || '');
    setVal('settings-now-learning', s.now_learning || '');
    setVal('settings-now-building', s.now_building || '');
    setVal('settings-now-looking-for', s.now_looking_for || '');
    updateResumeControls(s.resume_url || '');
    setVal('settings-author-photo-url', s.logo_url || '/favicon.jpg');
    setAuthorPhotoPreview(s.logo_url || '/favicon.jpg');
    setVal('settings-footer-text', s.footer_text);
    setVal('settings-copyright', s.copyright_text);
    setVal('settings-header-cta-text', s.header_cta_text || "Let's Talk");
    setVal('settings-header-cta-url', s.header_cta_url || '/contact.html');
    setVal('settings-navigation-links', JSON.stringify(s.navigation_links || [], null, 2));
    setVal('settings-footer-links', JSON.stringify(s.footer_links || [], null, 2));
    const cookieGateEnabled = document.getElementById('settings-cookie-gate-enabled');
    if (cookieGateEnabled) cookieGateEnabled.checked = s.cookie_gate_enabled !== false && s.cookie_gate_enabled !== 0;
    setVal('settings-cookie-gate-title', s.cookie_gate_title || 'Human Verification & Cookies');
    setVal('settings-cookie-gate-message', s.cookie_gate_message || 'To access this portfolio, please complete the human verification and accept our cookie policy.');
    const installPromptEnabled = document.getElementById('settings-install-prompt-enabled');
    if (installPromptEnabled) installPromptEnabled.checked = s.install_prompt_enabled !== false && s.install_prompt_enabled !== 0;
    setVal('settings-install-prompt-title', s.install_prompt_title || 'Install this website');
    setVal('settings-install-prompt-message', s.install_prompt_message || 'Add this portfolio to your home screen for quick access.');
    setVal('settings-install-prompt-button-text', s.install_prompt_button_text || 'Install');

    const social = s.social_links || {};
    setVal('settings-social-facebook', social.facebook || 'https://www.facebook.com/share/1BqjbQhYCq/');
    setVal('settings-social-instagram', social.instagram || 'https://www.instagram.com/ghanashyam.budhathoki_/');
    setVal('settings-social-tiktok', social.tiktok || 'https://www.tiktok.com/@dev.shyam_');
    setVal('settings-social-twitter', String(social.x || social.twitter || 'https://x.com/ghanashyam_0')
      .replace(/^https?:\/\/(?:www\.)?twitter\.com(?=\/|$)/i, 'https://x.com'));
    setVal('settings-social-whatsapp', social.whatsapp || 'https://wa.me/9779865438982');

  } catch (err) {
    showAdminToast(`Failed to load site settings: ${err.message}`, 'error');
  }
}

async function loadAdminProfile() {
  try {
    const res = await adminFetch('/api/auth/me');
    if (res.success && res.user) {
      setVal('admin-profile-name', res.user.name);
      setVal('admin-profile-email', res.user.email);
    }
  } catch (err) {
    console.warn('Profile load notice:', err.message);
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

function getJsonVal(id) {
  const raw = getVal(id);
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error(`${id.includes('navigation') ? 'Header navigation' : 'Footer links'} must be valid JSON.`);
  }
  if (!Array.isArray(value)) {
    throw new Error(`${id.includes('navigation') ? 'Header navigation' : 'Footer links'} must be a JSON array.`);
  }
  return value;
}

function setAuthorPhotoPreview(url) {
  const preview = document.getElementById('settings-author-photo-preview');
  if (preview && url) preview.src = url;
}

function updateResumeControls(url) {
  const link = document.getElementById('settings-resume-current');
  const removeButton = document.getElementById('settings-resume-remove');
  const fileName = document.getElementById('settings-resume-filename');
  if (!link || !removeButton || !fileName) return;
  link.href = url || '#';
  link.classList.toggle('hidden', !url);
  removeButton.classList.toggle('hidden', !url);
  fileName.textContent = url ? 'Résumé ready to publish when you save settings.' : 'No résumé selected.';
}

async function optimizeAuthorPhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB.');

  const image = await createImageBitmap(file);
  try {
    const maxDimension = 512;
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.82));
    if (!blob) throw new Error('The photo could not be optimized.');

    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('The photo could not be read.'));
      reader.readAsDataURL(blob);
    });
  } finally {
    image.close();
  }
}

function setupEventListeners() {
  const resumeInput = document.getElementById('settings-resume-file');
  resumeInput?.addEventListener('change', async () => {
    const file = resumeInput.files?.[0];
    if (!file) return;
    const status = document.getElementById('settings-resume-status');
    if (file.type !== 'application/pdf' || file.size > 10 * 1024 * 1024) {
      status.textContent = file.size > 10 * 1024 * 1024
        ? 'Choose a PDF smaller than 10 MB.'
        : 'Choose a PDF résumé.';
      resumeInput.value = '';
      return;
    }
    const uploadButton = document.querySelector('label[for="settings-resume-file"]');
    uploadButton.setAttribute('aria-disabled', 'true');
    uploadButton.textContent = 'Uploading résumé...';
    status.textContent = '';
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const uploaded = await adminFetch('/api/upload/resume', { method: 'POST', body: formData });
      document.getElementById('settings-resume-url').value = uploaded.url;
      updateResumeControls(uploaded.url);
      document.getElementById('settings-resume-filename').textContent = `${uploaded.filename} — save settings to publish.`;
      status.textContent = 'Upload complete. Save settings to make this résumé public.';
    } catch (error) {
      status.textContent = `Résumé upload failed: ${error.message}`;
    } finally {
      uploadButton.removeAttribute('aria-disabled');
      uploadButton.textContent = 'Choose PDF';
      resumeInput.value = '';
    }
  });
  document.getElementById('settings-resume-remove')?.addEventListener('click', () => {
    document.getElementById('settings-resume-url').value = '';
    updateResumeControls('');
    document.getElementById('settings-resume-status').textContent = 'Save settings to remove the public résumé link.';
  });

  const photoUrl = document.getElementById('settings-author-photo-url');
  const photoFile = document.getElementById('settings-author-photo-file');
  photoUrl?.addEventListener('input', () => setAuthorPhotoPreview(photoUrl.value.trim()));
  photoFile?.addEventListener('change', async () => {
    const file = photoFile.files?.[0];
    if (!file) return;
    try {
      showAdminToast('Preparing author photo...', 'info');
      const dataUrl = await optimizeAuthorPhoto(file);
      photoUrl.value = dataUrl;
      setAuthorPhotoPreview(dataUrl);
      showAdminToast('Author photo ready. Save settings to publish it.', 'success');
    } catch (err) {
      showAdminToast(`Photo upload failed: ${err.message}`, 'error');
    } finally {
      photoFile.value = '';
    }
  });

  // Branding Form Save
  const brandingForm = document.getElementById('settings-branding-form');
  brandingForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    let navigationLinks;
    let footerLinks;
    try {
      navigationLinks = getJsonVal('settings-navigation-links');
      footerLinks = getJsonVal('settings-footer-links');
    } catch (err) {
      showAdminToast(err.message, 'error');
      return;
    }

    const payload = {
      site_name: getVal('settings-site-name'),
      tagline: getVal('settings-tagline'),
      contact_email: getVal('settings-contact-email'),
      contact_phone: getVal('settings-contact-phone'),
      address: getVal('settings-address'),
      project_availability: document.getElementById('settings-project-availability').checked,
      booking_url: getVal('settings-booking-url'),
      resume_url: getVal('settings-resume-url'),
      now_learning: getVal('settings-now-learning'),
      now_building: getVal('settings-now-building'),
      now_looking_for: getVal('settings-now-looking-for'),
      logo_url: getVal('settings-author-photo-url'),
      footer_text: getVal('settings-footer-text'),
      copyright_text: getVal('settings-copyright'),
      header_cta_text: getVal('settings-header-cta-text'),
      header_cta_url: getVal('settings-header-cta-url'),
      navigation_links: navigationLinks,
      footer_links: footerLinks,
      cookie_gate_enabled: document.getElementById('settings-cookie-gate-enabled').checked,
      cookie_gate_title: getVal('settings-cookie-gate-title'),
      cookie_gate_message: getVal('settings-cookie-gate-message'),
      install_prompt_enabled: document.getElementById('settings-install-prompt-enabled').checked,
      install_prompt_title: getVal('settings-install-prompt-title'),
      install_prompt_message: getVal('settings-install-prompt-message'),
      install_prompt_button_text: getVal('settings-install-prompt-button-text'),
      social_links: {
        x: getVal('settings-social-twitter'),
        facebook: getVal('settings-social-facebook'),
        instagram: getVal('settings-social-instagram'),
        tiktok: getVal('settings-social-tiktok'),
        whatsapp: getVal('settings-social-whatsapp')
      }
    };

    const btn = document.getElementById('save-branding-btn');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner mr-2"></span> Saving...`;

    try {
      await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: payload
      });
      showAdminToast('Website settings updated successfully!', 'success');
    } catch (err) {
      showAdminToast(`Save failed: ${err.message}`, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `Save Settings`;
    }
  });

  // Profile / Password Form Save
  const profileForm = document.getElementById('settings-profile-form');
  profileForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = getVal('admin-profile-name');
    const email = getVal('admin-profile-email');
    const currentPassword = document.getElementById('admin-current-password').value;
    const newPassword = document.getElementById('admin-new-password').value;

    if (newPassword && newPassword.length < 8) {
      showAdminToast('New password must be at least 8 characters long.', 'error');
      return;
    }

    if (newPassword && !currentPassword) {
      showAdminToast('Please enter your current password to set a new password.', 'error');
      return;
    }

    const payload = {
      name,
      email,
      ...(currentPassword ? { currentPassword } : {}),
      ...(newPassword ? { newPassword } : {})
    };

    const btn = document.getElementById('save-profile-btn');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner mr-2"></span> Updating...`;

    try {
      const res = await adminFetch('/api/auth/profile', {
        method: 'PUT',
        body: payload
      });

      showAdminToast('Profile updated successfully!', 'success');
      localStorage.setItem('admin_user', JSON.stringify(res.user));

      document.getElementById('admin-current-password').value = '';
      document.getElementById('admin-new-password').value = '';

    } catch (err) {
      showAdminToast(`Profile update failed: ${err.message}`, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `Update Profile`;
    }
  });
}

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
    setVal('settings-footer-text', s.footer_text);
    setVal('settings-copyright', s.copyright_text);

    const social = s.social_links || {};
    setVal('settings-social-github', social.github);
    setVal('settings-social-linkedin', social.linkedin);
    setVal('settings-social-twitter', social.twitter);
    setVal('settings-social-whatsapp', social.whatsapp);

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

function setupEventListeners() {
  // Branding Form Save
  const brandingForm = document.getElementById('settings-branding-form');
  brandingForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      site_name: getVal('settings-site-name'),
      tagline: getVal('settings-tagline'),
      contact_email: getVal('settings-contact-email'),
      contact_phone: getVal('settings-contact-phone'),
      address: getVal('settings-address'),
      footer_text: getVal('settings-footer-text'),
      copyright_text: getVal('settings-copyright'),
      social_links: {
        github: getVal('settings-social-github'),
        linkedin: getVal('settings-social-linkedin'),
        twitter: getVal('settings-social-twitter'),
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

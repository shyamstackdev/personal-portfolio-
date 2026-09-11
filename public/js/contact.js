// Public Contact Page Logic

document.addEventListener('DOMContentLoaded', async () => {
  await loadContactSidebarSettings();
  setupContactForm();
});

async function loadContactSidebarSettings() {
  try {
    const res = await apiFetch('/api/settings');
    if (!res.success || !res.data) return;
    const s = res.data;

    const emailEl = document.getElementById('contact-email-val');
    if (emailEl && s.contact_email) {
      emailEl.textContent = s.contact_email;
      emailEl.href = `mailto:${s.contact_email}`;
    }

    const phoneEl = document.getElementById('contact-phone-val');
    if (phoneEl && s.contact_phone) {
      phoneEl.textContent = s.contact_phone;
    }

    const addrEl = document.getElementById('contact-address-val');
    if (addrEl && s.address) {
      addrEl.textContent = s.address;
    }
  } catch (err) {
    console.warn('Using default contact info:', err.message);
  }
}

function setupContactForm() {
  const form = document.getElementById('public-contact-form');
  const alertBox = document.getElementById('contact-form-alert');
  const submitBtn = document.getElementById('contact-submit-btn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const phone = document.getElementById('contact-phone').value.trim();
    const subject = document.getElementById('contact-subject').value.trim();
    const message = document.getElementById('contact-message').value.trim();

    // Frontend validation
    if (!name || !email || !subject || !message) {
      showFormAlert(alertBox, 'Please complete all required fields.', 'error');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showFormAlert(alertBox, 'Please provide a valid email address.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner mr-2"></span> Sending message...`;

    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: {
          name,
          email,
          phone,
          subject,
          message
        }
      });

      showFormAlert(alertBox, res.message || 'Thank you! Your message has been received. I will respond to you shortly.', 'success');
      form.reset();
      showToast('Contact message submitted successfully!', 'success');

    } catch (err) {
      showFormAlert(alertBox, err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `
        <span>Send Message</span>
        <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
      `;
    }
  });
}

function showFormAlert(el, msg, type) {
  if (!el) return;
  el.className = `p-4 rounded-xl text-sm font-medium ${type === 'success' ? 'bg-emerald-950/80 border border-emerald-700/50 text-emerald-200' : 'bg-rose-950/80 border border-rose-700/50 text-rose-200'}`;
  el.textContent = msg;
  el.classList.remove('hidden');
}

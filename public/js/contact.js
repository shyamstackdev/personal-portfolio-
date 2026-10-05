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

    const available = s.project_availability !== false && s.project_availability !== 0;
    const statusEl = document.getElementById('contact-availability-status');
    const descriptionEl = document.getElementById('contact-availability-description');
    const dotEl = document.getElementById('contact-availability-dot');
    if (statusEl) statusEl.textContent = available ? 'Available for new projects' : 'Not currently accepting new projects';
    if (descriptionEl) {
      descriptionEl.textContent = available
        ? 'Typical response time: within 24 hours.'
        : 'You can still get in touch about future availability or a discovery call.';
    }
    if (dotEl) {
      dotEl.classList.toggle('bg-emerald-400', available);
      dotEl.classList.toggle('bg-rose-400', !available);
      dotEl.classList.toggle('animate-pulse', available);
    }

    const bookingLink = document.getElementById('contact-booking-link');
    if (bookingLink && s.booking_url) {
      try {
        const bookingUrl = new URL(s.booking_url);
        if (bookingUrl.protocol !== 'https:') throw new Error('Calendar URL must use HTTPS.');
        bookingLink.href = bookingUrl.href;
        bookingLink.target = '_blank';
        bookingLink.rel = 'noopener noreferrer';
        bookingLink.textContent = 'Book a discovery call';
        bookingLink.addEventListener('click', () => window.trackPortfolioEvent?.('booking_click'));
      } catch (err) {
        console.warn('Ignoring invalid calendar booking URL:', err.message);
      }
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

  const preferredDateInput = document.getElementById('contact-preferred-date');
  const preferredTimeInput = document.getElementById('contact-preferred-time');
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const timezoneLabel = document.getElementById('contact-timezone-label');
  if (preferredDateInput && preferredTimeInput) {
    const today = new Date();
    preferredDateInput.min = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')
    ].join('-');
    preferredDateInput.addEventListener('change', () => {
      preferredTimeInput.disabled = !preferredDateInput.value;
      if (!preferredDateInput.value) preferredTimeInput.value = '';
    });
  }
  if (timezoneLabel && timezone) timezoneLabel.textContent = timezone;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const phone = document.getElementById('contact-phone').value.trim();
    const subject = document.getElementById('contact-subject').value.trim();
    const message = document.getElementById('contact-message').value.trim();
    const preferredDate = preferredDateInput?.value || '';
    const preferredTime = preferredTimeInput?.value || '';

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
          message,
          preferred_date: preferredDate,
          preferred_time: preferredTime,
          preferred_timezone: preferredDate ? timezone : ''
        }
      });

      showFormAlert(alertBox, res.message || 'Thank you! Your message has been received. I will respond to you shortly.', 'success');
      window.trackPortfolioEvent?.('contact_submit');
      form.reset();
      if (preferredTimeInput) preferredTimeInput.disabled = true;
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

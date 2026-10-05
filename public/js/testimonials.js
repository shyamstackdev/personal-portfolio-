document.addEventListener('DOMContentLoaded', () => {
  loadTestimonials();
  document.getElementById('testimonial-form')?.addEventListener('submit', submitTestimonial);
});

async function loadTestimonials() {
  const list = document.getElementById('testimonials-list');
  if (!list) return;
  try {
    const response = await apiFetch('/api/testimonials');
    const items = response.success && Array.isArray(response.data) ? response.data : [];
    if (!items.length) {
      list.innerHTML = '<p class="text-slate-500">There are no published testimonials yet.</p>';
      return;
    }
    list.innerHTML = items.map(item => `
      <article class="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
        <p class="text-lg leading-relaxed text-slate-300">“${escapeHtml(item.content)}”</p>
        <div class="mt-6 flex items-center gap-3">
          ${item.photo_url
            ? `<img src="${escapeHtml(item.photo_url)}" alt="" class="h-11 w-11 rounded-full object-cover">`
            : getTestimonialAvatar(item.author_name)}
          <div>
            <h2 class="font-semibold text-white">${escapeHtml(item.author_name)}</h2>
            <p class="text-sm text-slate-400">${escapeHtml([item.author_role, item.company].filter(Boolean).join(' · '))}</p>
          </div>
        </div>
      </article>
    `).join('');
    window.observeScrollReveal?.(list);
  } catch (error) {
    list.innerHTML = '<p class="text-rose-400">Testimonials could not be loaded right now.</p>';
    console.error('Unable to load testimonials:', error);
  }
}

function getTestimonialAvatar(authorName) {
  const normalizedName = String(authorName || '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
  const gender = {
    'ritu thami': 'female',
    'anish khadka': 'male'
  }[normalizedName];

  if (gender) {
    const symbol = gender === 'female' ? '&#9792;' : '&#9794;';
    const label = gender === 'female' ? 'Female avatar' : 'Male avatar';
    return `<span role="img" aria-label="${label}" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-950 text-2xl font-semibold text-indigo-300">${symbol}</span>`;
  }

  return `<span role="img" aria-label="Person avatar" class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-300"><svg aria-hidden="true" class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"></circle><path stroke-linecap="round" stroke-linejoin="round" d="M5.5 20a6.5 6.5 0 0 1 13 0"></path></svg></span>`;
}

async function submitTestimonial(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const status = document.getElementById('testimonial-form-status');
  const button = form.querySelector('[type="submit"]');
  const payload = Object.fromEntries(new FormData(form).entries());
  button.disabled = true;
  status.textContent = 'Submitting…';
  try {
    const response = await apiFetch('/api/testimonials', { method: 'POST', body: payload });
    status.textContent = response.message || 'Thanks! Your testimonial is pending review.';
    status.className = 'text-sm text-emerald-600';
    form.reset();
  } catch (error) {
    status.textContent = error.message || 'The testimonial could not be submitted.';
    status.className = 'text-sm text-rose-500';
  } finally {
    button.disabled = false;
  }
}

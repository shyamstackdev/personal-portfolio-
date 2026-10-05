document.addEventListener('DOMContentLoaded', () => {
  loadAdminTestimonials();
  document.getElementById('testimonials-admin-list')?.addEventListener('click', updateTestimonial);
});

async function loadAdminTestimonials() {
  const list = document.getElementById('testimonials-admin-list');
  try {
    const response = await adminFetch('/api/admin/testimonials');
    const items = response.success ? response.data : [];
    list.innerHTML = items.length ? items.map(item => `
      <article class="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div><h2 class="font-semibold text-white">${escapeHtml(item.author_name)}</h2><p class="text-xs text-slate-400">${escapeHtml([item.author_role, item.company].filter(Boolean).join(' · '))} · ${escapeHtml(item.author_email)}</p></div>
          <span class="rounded-full bg-slate-800 px-3 py-1 text-xs">${escapeHtml(item.status)}</span>
        </div>
        <p class="my-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">${escapeHtml(item.content)}</p>
        <div class="flex flex-wrap gap-2">
          ${item.status !== 'approved' ? `<button data-action="approved" data-id="${item.id}" class="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold">Approve</button>` : ''}
          ${item.status !== 'rejected' ? `<button data-action="rejected" data-id="${item.id}" class="rounded-md bg-amber-700 px-3 py-2 text-xs font-semibold">Reject</button>` : ''}
          <button data-action="delete" data-id="${item.id}" class="rounded-md bg-rose-800 px-3 py-2 text-xs font-semibold">Delete</button>
        </div>
      </article>`).join('') : '<p class="text-slate-400">No testimonials have been submitted.</p>';
  } catch (error) {
    list.innerHTML = `<p class="text-rose-400">${escapeHtml(error.message)}</p>`;
  }
}

async function updateTestimonial(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  try {
    if (button.dataset.action === 'delete') {
      if (!window.confirm('Delete this testimonial?')) return;
      await adminFetch(`/api/admin/testimonials/${button.dataset.id}`, { method: 'DELETE' });
    } else {
      await adminFetch(`/api/admin/testimonials/${button.dataset.id}/status`, {
        method: 'PATCH',
        body: { status: button.dataset.action }
      });
    }
    showAdminToast('Testimonial updated.', 'success');
    await loadAdminTestimonials();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

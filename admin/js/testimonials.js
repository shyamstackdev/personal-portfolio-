document.addEventListener('DOMContentLoaded', () => {
  loadAdminTestimonials();
  document.getElementById('testimonials-admin-list')?.addEventListener('click', updateTestimonial);
  document.getElementById('testimonials-admin-list')?.addEventListener('submit', saveEditedTestimonial);
  document.getElementById('testimonial-create-form')?.addEventListener('submit', createTestimonial);
});

async function loadAdminTestimonials() {
  const list = document.getElementById('testimonials-admin-list');
  try {
    const response = await adminFetch('/api/admin/testimonials');
    const items = response.success ? response.data : [];
    list.innerHTML = items.length ? items.map(item => `
      <article class="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-semibold text-white">${escapeHtml(item.author_name)}</h2>
            <p class="text-xs text-slate-400">${escapeHtml([item.author_role, item.company].filter(Boolean).join(' · '))} · ${escapeHtml(item.author_email)}</p>
          </div>
          <span class="rounded-full bg-slate-800 px-3 py-1 text-xs">${escapeHtml(item.status)} · order ${Number(item.display_order) || 0}</span>
        </div>
        <p class="my-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">${escapeHtml(item.content)}</p>
        <div class="flex flex-wrap gap-2">
          ${item.status !== 'approved' ? `<button data-action="approved" data-id="${item.id}" class="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold">Publish</button>` : ''}
          ${item.status !== 'rejected' ? `<button data-action="rejected" data-id="${item.id}" class="rounded-md bg-amber-700 px-3 py-2 text-xs font-semibold">Hide</button>` : ''}
          <button data-action="delete" data-id="${item.id}" class="rounded-md bg-rose-800 px-3 py-2 text-xs font-semibold">Delete</button>
        </div>
        <details class="mt-4 border-t border-slate-800 pt-4">
          <summary class="cursor-pointer text-xs font-semibold text-indigo-300">Edit testimonial</summary>
          <form data-testimonial-edit="${item.id}" class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input name="author_name" required maxlength="100" value="${escapeHtml(item.author_name)}" aria-label="Name" class="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white">
            <input name="author_email" required type="email" maxlength="255" value="${escapeHtml(item.author_email)}" aria-label="Email" class="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white">
            <input name="author_role" maxlength="150" value="${escapeHtml(item.author_role || '')}" aria-label="Role" placeholder="Role" class="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white">
            <input name="company" maxlength="150" value="${escapeHtml(item.company || '')}" aria-label="Company" placeholder="Company" class="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white">
            <input name="photo_url" type="url" maxlength="500" value="${escapeHtml(item.photo_url || '')}" aria-label="Profile image URL" placeholder="Profile image URL" class="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white sm:col-span-2">
            <textarea name="content" required minlength="10" maxlength="2000" rows="4" aria-label="Testimonial" class="rounded-lg border border-slate-700 bg-slate-950 p-3 text-xs text-white sm:col-span-2">${escapeHtml(item.content)}</textarea>
            <label class="text-xs text-slate-300">Visibility
              <select name="status" class="mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white">
                <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="approved" ${item.status === 'approved' ? 'selected' : ''}>Published</option>
                <option value="rejected" ${item.status === 'rejected' ? 'selected' : ''}>Hidden</option>
              </select>
            </label>
            <label class="text-xs text-slate-300">Display order
              <input name="display_order" type="number" min="0" max="1000000" value="${Number(item.display_order) || 0}" class="mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-xs text-white">
            </label>
            <div class="sm:col-span-2">
              <button type="submit" class="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500">Save testimonial</button>
            </div>
          </form>
        </details>
      </article>`).join('') : '<p class="text-slate-400">No testimonials have been submitted.</p>';
  } catch (error) {
    list.innerHTML = `<p class="text-rose-400">${escapeHtml(error.message)}</p>`;
  }
}

function getTestimonialPayload(form) {
  const formData = new FormData(form);
  return {
    author_name: formData.get('author_name'),
    author_email: formData.get('author_email'),
    author_role: formData.get('author_role'),
    company: formData.get('company'),
    photo_url: formData.get('photo_url'),
    content: formData.get('content'),
    status: formData.get('status'),
    display_order: Number(formData.get('display_order'))
  };
}

async function createTestimonial(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await adminFetch('/api/admin/testimonials', {
      method: 'POST',
      body: getTestimonialPayload(form)
    });
    form.reset();
    showAdminToast('Testimonial created.', 'success');
    await loadAdminTestimonials();
  } catch (error) {
    showAdminToast(`Could not create testimonial: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
  }
}

async function saveEditedTestimonial(event) {
  if (!event.target.matches('form[data-testimonial-edit]')) return;
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await adminFetch(`/api/admin/testimonials/${form.dataset.testimonialEdit}`, {
      method: 'PUT',
      body: getTestimonialPayload(form)
    });
    showAdminToast('Testimonial saved.', 'success');
    await loadAdminTestimonials();
  } catch (error) {
    showAdminToast(`Could not save testimonial: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
  }
}

async function updateTestimonial(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  try {
    if (button.dataset.action === 'delete') {
      if (!window.confirm('Delete this testimonial? This cannot be undone.')) return;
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

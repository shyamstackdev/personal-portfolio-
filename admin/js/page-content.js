const editablePageIntroductions = [
  { key: 'about', label: 'About Me', url: '/about.html' },
  { key: 'now', label: 'Now', url: '/now' },
  { key: 'services', label: 'Engineering Services', url: '/services.html' },
  { key: 'projects', label: 'Projects', url: '/projects.html' },
  { key: 'album', label: 'Album', url: '/album.html' },
  { key: 'testimonials', label: 'Testimonials', url: '/testimonials.html' },
  { key: 'articles', label: 'Technical Articles', url: '/articles' },
  { key: 'contact', label: 'Contact & Inquiries', url: '/contact.html' }
];

document.addEventListener('DOMContentLoaded', loadPageIntroductions);

async function loadPageIntroductions() {
  const container = document.getElementById('page-introductions-list');
  try {
    const response = await adminFetch('/api/admin/page-introductions');
    if (!response.success || !Array.isArray(response.data)) {
      throw new Error('Page introductions could not be loaded.');
    }

    const pages = new Map(response.data.map(page => [page.page_key, page]));
    container.innerHTML = editablePageIntroductions.map(page => {
      const content = pages.get(page.key);
      if (!content) {
        throw new Error(`Page introduction is missing for ${page.label}.`);
      }
      const card = document.createElement('form');
      card.className = 'page-introduction-editor space-y-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-5 sm:p-7';
      card.dataset.pageKey = page.key;
      card.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <h2 class="text-base font-bold text-white">${escapeHtml(page.label)}</h2>
          <a href="${page.url}" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-indigo-300 underline">View page</a>
        </div>
        <label class="block text-xs font-semibold text-slate-300">Badge
          <input name="badge" maxlength="100" value="${escapeHtml(content.badge)}" class="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white">
        </label>
        <label class="block text-xs font-semibold text-slate-300">Heading
          <input name="title" required maxlength="200" value="${escapeHtml(content.title)}" class="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white">
        </label>
        <label class="block text-xs font-semibold text-slate-300">Description
          <textarea name="description" required maxlength="1000" rows="3" class="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm leading-relaxed text-white"></textarea>
        </label>
        <div class="flex justify-end">
          <button type="submit" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500">Save ${escapeHtml(page.label)}</button>
        </div>
      `;
      card.querySelector('[name="description"]').value = content.description;
      return card.outerHTML;
    }).join('');
  } catch (error) {
    container.innerHTML = `<p class="rounded-xl border border-rose-800 bg-rose-950/40 p-4 text-sm text-rose-300">${escapeHtml(error.message)}</p>`;
  }
}

document.addEventListener('submit', async event => {
  const form = event.target.closest('.page-introduction-editor');
  if (!form) return;
  event.preventDefault();

  const button = form.querySelector('button[type="submit"]');
  const payload = Object.fromEntries(new FormData(form).entries());
  button.disabled = true;
  button.textContent = 'Saving…';
  try {
    await adminFetch(`/api/admin/page-introductions/${encodeURIComponent(form.dataset.pageKey)}`, {
      method: 'PUT',
      body: payload
    });
    showAdminToast('Page introduction saved.', 'success');
  } catch (error) {
    showAdminToast(`Could not save page introduction: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
    button.textContent = `Save ${editablePageIntroductions.find(page => page.key === form.dataset.pageKey)?.label || 'page'}`;
  }
});

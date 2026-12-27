// Admin Blog Management Logic

let currentStatusFilter = '';
let currentSearch = '';
let currentPage = 1;
let categoriesList = [];
let tagsList = [];
let searchTimeout = null;

document.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([
    loadCategories(),
    loadTags()
  ]);

  await loadAdminBlogs();
  setupEventListeners();

  // Check URL params for action
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('action') === 'new') {
    openBlogModal();
  } else if (urlParams.get('edit')) {
    openBlogModal(urlParams.get('edit'));
  }
});

async function loadCategories(selectedCategoryId = null) {
  try {
    const res = await adminFetch('/api/blogs/categories');
    if (res.success && res.data) {
      categoriesList = res.data;
      const select = document.getElementById('blog-input-category');
      if (select) {
        select.innerHTML = `<option value="">Select Category (Optional)</option>` +
          categoriesList.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
        select.value = selectedCategoryId || categoriesList.find(category => category.slug === 'general')?.id || '';
      }
    }
  } catch (err) {
    console.warn('Failed to load categories:', err.message);
  }
}

async function loadTags() {
  try {
    const res = await adminFetch('/api/blogs/tags');
    if (res.success && res.data) {
      tagsList = res.data;
      const container = document.getElementById('blog-tags-checkboxes');
      if (container) {
        container.innerHTML = tagsList.map(t => `
          <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer select-none">
            <input type="checkbox" name="blog_tags" value="${t.id}" class="rounded text-indigo-600 focus:ring-0">
            <span>#${escapeHtml(t.name)}</span>
          </label>
        `).join('');
      }
    }
  } catch (err) {
    console.warn('Failed to load tags:', err.message);
  }
}

async function loadAdminBlogs() {
  const tbody = document.getElementById('admin-blogs-tbody');
  const pagination = document.getElementById('admin-blogs-pagination');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-slate-400"><span class="spinner mr-2"></span> Loading articles...</td></tr>`;

  try {
    const params = new URLSearchParams({
      page: currentPage,
      limit: 10
    });
    if (currentStatusFilter) params.append('status', currentStatusFilter);
    if (currentSearch) params.append('search', currentSearch);

    const res = await adminFetch(`/api/admin/blogs?${params.toString()}`);
    if (!res.success || !res.data || res.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-slate-500 text-sm">No articles found.</td></tr>`;
      if (pagination) pagination.innerHTML = '';
      return;
    }

    tbody.innerHTML = res.data.map(b => `
      <tr class="hover:bg-slate-800/30 transition-colors">
        <!-- Title & Slug -->
        <td class="px-6 py-4">
          <div class="font-bold text-white max-w-xs truncate">${escapeHtml(b.title)}</div>
          <div class="text-[11px] font-mono text-slate-500 truncate">/articles/${escapeHtml(b.slug)}</div>
        </td>

        <!-- Status Badge -->
        <td class="px-6 py-4">
          <span class="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold badge-${b.status}">
            ${b.status.toUpperCase()}
          </span>
        </td>

        <!-- Genuine Views -->
        <td class="px-6 py-4">
          <span class="inline-flex items-center gap-1 font-bold text-xs text-indigo-300">
            <svg class="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            ${b.view_count || 0}
          </span>
        </td>

        <!-- Comments Count -->
        <td class="px-6 py-4">
          <a href="/admin/comments.html?blog_id=${b.id}" class="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-indigo-400">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
            <span>${b.total_comments || 0}</span>
            ${b.pending_comments > 0 ? `<span class="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">+${b.pending_comments}</span>` : ''}
          </a>
        </td>

        <!-- Author -->
        <td class="px-6 py-4 text-xs text-slate-300 font-medium">
          ${escapeHtml(b.author_name || 'Admin')}
        </td>

        <!-- Date -->
        <td class="px-6 py-4 text-xs font-mono text-slate-400">
          ${formatDate(b.published_at || b.created_at)}
        </td>

        <!-- Actions -->
        <td class="px-6 py-4 text-right">
          <div class="flex items-center justify-end gap-2">
            ${b.status === 'published' ? `
              <a href="/articles/${encodeURIComponent(b.slug)}" target="_blank" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800" title="Preview Live">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
              </a>
            ` : ''}
            <button onclick="openBlogModal(${b.id})" class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-slate-800" title="Edit Article">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <button onclick="toggleBlogPin(${b.id}, ${!b.is_pinned})" class="p-1.5 rounded-lg ${b.is_pinned ? 'text-amber-300 hover:text-slate-300' : 'text-slate-400 hover:text-amber-300'} hover:bg-slate-800" title="${b.is_pinned ? 'Unpin Article' : 'Pin Article'}" aria-label="${b.is_pinned ? 'Unpin' : 'Pin'} ${escapeHtml(b.title)}">
              <svg class="w-4 h-4" fill="${b.is_pinned ? 'currentColor' : 'none'}" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 3l5 5-4 1-4 4 1 4-2 2-4-4-5 5 5-5-4-4 2-2 4 1 4-4 1-3z"/></svg>
            </button>
            <button onclick="confirmDeleteBlog(${b.id}, '${escapeHtml(b.title.replace(/'/g, "\\'"))}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800" title="Delete Article">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    if (pagination && res.pagination) {
      pagination.innerHTML = `
        <div>Showing page ${res.pagination.page} of ${res.pagination.totalPages || 1} (${res.pagination.total} total)</div>
        <div class="flex items-center gap-2">
          <button ${res.pagination.page <= 1 ? 'disabled class="opacity-40 cursor-not-allowed"' : ''} onclick="goToBlogPage(${res.pagination.page - 1})" class="px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white">Previous</button>
          <button ${res.pagination.page >= res.pagination.totalPages ? 'disabled class="opacity-40 cursor-not-allowed"' : ''} onclick="goToBlogPage(${res.pagination.page + 1})" class="px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white">Next</button>
        </div>
      `;
    }

  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-rose-400">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

async function toggleBlogPin(id, isPinned) {
  try {
    await adminFetch(`/api/admin/blogs/${id}/pin`, {
      method: 'PATCH',
      body: { is_pinned: isPinned }
    });
    showAdminToast(isPinned ? 'Article pinned to the top.' : 'Article unpinned.', 'success');
    await loadAdminBlogs();
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
}

function setupEventListeners() {
  // Status tab switching
  document.querySelectorAll('.blog-status-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.blog-status-tab').forEach(t => {
        t.className = 'blog-status-tab px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white whitespace-nowrap transition-colors';
      });
      tab.className = 'blog-status-tab px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white whitespace-nowrap transition-colors';
      currentStatusFilter = tab.dataset.status;
      currentPage = 1;
      loadAdminBlogs();
    });
  });

  // Search
  const searchInput = document.getElementById('admin-blog-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        currentSearch = e.target.value.trim();
        currentPage = 1;
        loadAdminBlogs();
      }, 350);
    });
  }

  // Modal open/close
  document.getElementById('open-create-blog-modal-btn')?.addEventListener('click', () => openBlogModal());
  document.getElementById('close-blog-modal-btn')?.addEventListener('click', closeBlogModal);
  document.getElementById('cancel-blog-btn')?.addEventListener('click', closeBlogModal);

  const openCategoryButton = document.getElementById('open-category-create-btn');
  const categoryControls = document.getElementById('category-create-controls');
  const categoryNameInput = document.getElementById('new-category-name');
  const categoryError = document.getElementById('category-create-error');
  openCategoryButton?.addEventListener('click', () => {
    categoryControls.classList.remove('hidden');
    openCategoryButton.setAttribute('aria-expanded', 'true');
    categoryError.hidden = true;
    categoryNameInput.focus();
  });
  document.getElementById('cancel-category-create-btn')?.addEventListener('click', () => {
    categoryControls.classList.add('hidden');
    openCategoryButton.setAttribute('aria-expanded', 'false');
    categoryNameInput.value = '';
    categoryError.hidden = true;
  });
  document.getElementById('create-category-btn')?.addEventListener('click', createNewCategory);
  categoryNameInput?.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      createNewCategory();
    }
  });

  // Auto-slug generator button
  document.getElementById('auto-slug-btn')?.addEventListener('click', () => {
    const title = document.getElementById('blog-input-title').value.trim();
    if (title) {
      document.getElementById('blog-input-slug').value = slugify(title);
    }
  });

  document.getElementById('generate-seo-title-btn')?.addEventListener('click', () => {
    const title = document.getElementById('blog-input-title').value.trim();
    if (title) {
      document.getElementById('blog-input-seo-title').value = title;
    }
  });

  document.getElementById('generate-seo-desc-btn')?.addEventListener('click', () => {
    const excerpt = document.getElementById('blog-input-excerpt').value.trim();
    const content = document.getElementById('blog-input-content').value;
    const plainContent = content.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
    const description = excerpt || plainContent;
    document.getElementById('blog-input-seo-desc').value = description.length > 160
      ? `${description.slice(0, 157).trimEnd()}...`
      : description;
  });

  // Image Upload File Input
  const fileInput = document.getElementById('featured-image-file');
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      showAdminToast('Uploading image...', 'info');
      const url = await uploadAdminFile(file);
      document.getElementById('blog-input-image-url').value = url;
      updateImagePreview(url);
      showAdminToast('Image uploaded successfully!', 'success');
    } catch (err) {
      showAdminToast(`Upload failed: ${err.message}`, 'error');
    }
  });

  // Image URL input changes
  document.getElementById('blog-input-image-url')?.addEventListener('input', (e) => {
    updateImagePreview(e.target.value.trim());
  });

  // Form Submission
  const form = document.getElementById('blog-editor-form');
  form?.addEventListener('submit', handleBlogSave);
}

async function createNewCategory() {
  const nameInput = document.getElementById('new-category-name');
  const error = document.getElementById('category-create-error');
  const submitButton = document.getElementById('create-category-btn');
  const openButton = document.getElementById('open-category-create-btn');
  const controls = document.getElementById('category-create-controls');
  const name = nameInput.value.trim();
  if (!name) {
    error.textContent = 'Enter a category name.';
    error.hidden = false;
    nameInput.focus();
    return;
  }

  submitButton.disabled = true;
  error.hidden = true;
  try {
    const response = await adminFetch('/api/blogs/admin/categories', {
      method: 'POST',
      body: { name }
    });
    await loadCategories(response.data.id);
    nameInput.value = '';
    controls.classList.add('hidden');
    openButton.setAttribute('aria-expanded', 'false');
    showAdminToast(`Category "${response.data.name}" created.`, 'success');
  } catch (requestError) {
    error.textContent = requestError.message;
    error.hidden = false;
    nameInput.focus();
  } finally {
    submitButton.disabled = false;
  }
}

function updateImagePreview(url) {
  const img = document.getElementById('featured-image-preview');
  const placeholder = document.getElementById('preview-placeholder');
  if (url) {
    img.src = url;
    img.classList.remove('hidden');
    placeholder.classList.add('hidden');
  } else {
    img.src = '';
    img.classList.add('hidden');
    placeholder.classList.remove('hidden');
  }
}

async function openBlogModal(blogId = null) {
  const modal = document.getElementById('blog-editor-modal');
  const heading = document.getElementById('modal-blog-heading');
  const form = document.getElementById('blog-editor-form');
  if (!modal || !form) return;

  form.reset();
  updateImagePreview('');
  document.querySelectorAll('input[name="blog_tags"]').forEach(cb => cb.checked = false);

  if (blogId) {
    heading.textContent = 'Edit Article';
    document.getElementById('edit-blog-id').value = blogId;

    try {
      const res = await adminFetch(`/api/admin/blogs/${blogId}`);
      if (res.success && res.data) {
        const b = res.data;
        document.getElementById('blog-input-title').value = b.title || '';
        document.getElementById('blog-input-slug').value = b.slug || '';
        document.getElementById('blog-input-category').value = b.category_id || '';
        document.getElementById('blog-input-author').value = b.author_name || 'Ghanashyam Budhathoki';
        document.getElementById('blog-input-status').value = b.status || 'draft';
        document.getElementById('blog-input-excerpt').value = b.excerpt || '';
        document.getElementById('blog-input-content').value = articleContentToPlainText(b.content || '');
        document.getElementById('blog-input-image-url').value = b.featured_image || '';
        document.getElementById('blog-input-seo-title').value = b.seo_title || '';
        document.getElementById('blog-input-seo-desc').value = b.seo_description || '';
        updateImagePreview(b.featured_image);

        if (Array.isArray(b.tag_ids)) {
          document.querySelectorAll('input[name="blog_tags"]').forEach(cb => {
            cb.checked = b.tag_ids.includes(parseInt(cb.value, 10));
          });
        }
      }
    } catch (err) {
      showAdminToast(`Error loading article: ${err.message}`, 'error');
      return;
    }
  } else {
    heading.textContent = 'Create New Article';
    document.getElementById('edit-blog-id').value = '';
    document.getElementById('blog-input-category').value = categoriesList.find(category => category.slug === 'general')?.id || '';
    document.getElementById('blog-input-author').value = 'Ghanashyam Budhathoki';
    document.getElementById('blog-input-status').value = 'draft';
  }

  modal.classList.remove('hidden');
}

function closeBlogModal() {
  document.getElementById('blog-editor-modal')?.classList.add('hidden');
}

async function handleBlogSave(e) {
  e.preventDefault();

  const id = document.getElementById('edit-blog-id').value;
  const title = document.getElementById('blog-input-title').value.trim();
  const slug = document.getElementById('blog-input-slug').value.trim();
  const category_id = document.getElementById('blog-input-category').value;
  const author_name = document.getElementById('blog-input-author').value.trim();
  const status = document.getElementById('blog-input-status').value;
  const excerpt = document.getElementById('blog-input-excerpt').value.trim();
  const content = document.getElementById('blog-input-content').value;
  const featured_image = document.getElementById('blog-input-image-url').value.trim();
  const seo_title = document.getElementById('blog-input-seo-title').value.trim();
  const seo_description = document.getElementById('blog-input-seo-desc').value.trim();

  const tag_ids = Array.from(document.querySelectorAll('input[name="blog_tags"]:checked')).map(cb => parseInt(cb.value, 10));

  if (!title || !content.trim()) {
    showAdminToast('Article title and content are required.', 'error');
    return;
  }

  const payload = {
    title,
    slug,
    category_id: category_id ? parseInt(category_id, 10) : null,
    author_name,
    status,
    excerpt,
    content,
    featured_image,
    seo_title,
    seo_description,
    tag_ids
  };

  const submitBtn = document.getElementById('save-blog-submit-btn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="spinner mr-2"></span> Saving...`;

  try {
    if (id) {
      await adminFetch(`/api/admin/blogs/${id}`, {
        method: 'PUT',
        body: payload
      });
      showAdminToast('Article updated successfully!', 'success');
    } else {
      await adminFetch('/api/admin/blogs', {
        method: 'POST',
        body: payload
      });
      showAdminToast('Article created successfully!', 'success');
    }

    closeBlogModal();
    await loadAdminBlogs();

  } catch (err) {
    showAdminToast(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = `<span>Save Article</span>`;
  }
}

function confirmDeleteBlog(id, title) {
  showConfirmModal({
    title: 'Delete Article',
    message: `Are you sure you want to permanently delete "${title}"? This will also remove its associated view records and comments.`,
    confirmText: 'Delete Forever',
    onConfirm: async () => {
      try {
        await adminFetch(`/api/admin/blogs/${id}`, { method: 'DELETE' });
        showAdminToast('Article deleted.', 'info');
        await loadAdminBlogs();
      } catch (err) {
        showAdminToast(err.message, 'error');
      }
    }
  });
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

function articleContentToPlainText(content) {
  const parsed = new DOMParser().parseFromString(String(content), 'text/html');
  parsed.querySelectorAll('script, style').forEach(element => element.remove());
  parsed.querySelectorAll('br').forEach(element => element.replaceWith('\n'));
  parsed.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, div').forEach(element => {
    element.append(document.createTextNode('\n\n'));
  });

  return parsed.body.textContent
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

window.goToBlogPage = (p) => {
  currentPage = p;
  loadAdminBlogs();
};

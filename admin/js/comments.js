// Admin Comment Moderation Logic

let currentStatusFilter = '';
let currentSearch = '';
let currentBlogId = '';
let currentPage = 1;
let selectedCommentIds = new Set();
let searchTimeout = null;

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('status')) {
    currentStatusFilter = urlParams.get('status');
  }
  if (urlParams.get('blog_id')) {
    currentBlogId = urlParams.get('blog_id');
  }

  updateActiveTabUI();
  await loadAdminComments();
  setupEventListeners();
});

function updateActiveTabUI() {
  document.querySelectorAll('.comment-tab').forEach(tab => {
    if (tab.dataset.status === currentStatusFilter) {
      tab.className = 'comment-tab px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white whitespace-nowrap transition-colors flex items-center gap-1.5';
    } else {
      tab.className = 'comment-tab px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white whitespace-nowrap transition-colors flex items-center gap-1.5';
    }
  });
}

async function loadAdminComments() {
  const tbody = document.getElementById('admin-comments-tbody');
  const pagination = document.getElementById('admin-comments-pagination');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-slate-400"><span class="spinner mr-2"></span> Loading comments...</td></tr>`;

  try {
    const params = new URLSearchParams({
      page: currentPage,
      limit: 12
    });
    if (currentStatusFilter) params.append('status', currentStatusFilter);
    if (currentSearch) params.append('search', currentSearch);
    if (currentBlogId) params.append('blog_id', currentBlogId);

    const res = await adminFetch(`/api/admin/comments?${params.toString()}`);
    if (!res.success || !res.data) return;

    // Update tab count badges
    if (res.counts) {
      document.getElementById('tab-count-all').textContent = res.counts.total || 0;
      document.getElementById('tab-count-pending').textContent = res.counts.pending || 0;
      document.getElementById('tab-count-approved').textContent = res.counts.approved || 0;
      document.getElementById('tab-count-rejected').textContent = res.counts.rejected || 0;
      document.getElementById('tab-count-spam').textContent = res.counts.spam || 0;
    }

    if (res.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-slate-500 text-sm">No comments found matching the criteria.</td></tr>`;
      if (pagination) pagination.innerHTML = '';
      return;
    }

    tbody.innerHTML = res.data.map(c => `
      <tr class="hover:bg-slate-800/30 transition-colors">
        <!-- Select Checkbox -->
        <td class="px-6 py-4">
          <input type="checkbox" value="${c.id}" class="comment-cb rounded text-indigo-600 focus:ring-0" ${selectedCommentIds.has(c.id) ? 'checked' : ''}>
        </td>

        <!-- Commenter Info -->
        <td class="px-6 py-4">
          <div class="font-bold text-white text-xs">${escapeHtml(c.author_name)}</div>
          <div class="text-[11px] font-mono text-slate-400">${escapeHtml(c.author_email)}</div>
        </td>

        <!-- Comment Content -->
        <td class="px-6 py-4 max-w-sm">
          <p class="text-xs text-slate-200 line-clamp-2">${escapeHtml(c.comment_text)}</p>
        </td>

        <!-- Blog Title -->
        <td class="px-6 py-4 max-w-xs">
          <a href="/blog-detail.html?slug=${escapeHtml(c.blog_slug || '')}" target="_blank" class="text-xs font-semibold text-indigo-400 hover:underline line-clamp-1">
            ${escapeHtml(c.blog_title || 'Article')}
          </a>
        </td>

        <!-- Status -->
        <td class="px-6 py-4">
          <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold badge-${c.status}">
            ${c.status.toUpperCase()}
          </span>
        </td>

        <!-- Date -->
        <td class="px-6 py-4 text-[11px] font-mono text-slate-400">
          ${formatDate(c.created_at)}
        </td>

        <!-- Moderation Actions -->
        <td class="px-6 py-4 text-right">
          <div class="flex items-center justify-end gap-1.5">
            ${c.status !== 'approved' ? `
              <button onclick="setCommentStatus(${c.id}, 'approved')" class="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-950/60" title="Approve Comment">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
              </button>
            ` : ''}

            ${c.status !== 'rejected' ? `
              <button onclick="setCommentStatus(${c.id}, 'rejected')" class="p-1.5 rounded-lg text-amber-400 hover:bg-amber-950/60" title="Reject Comment">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
              </button>
            ` : ''}

            ${c.status !== 'spam' ? `
              <button onclick="setCommentStatus(${c.id}, 'spam')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/60" title="Mark as Spam">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
              </button>
            ` : ''}

            <button onclick="confirmDeleteComment(${c.id})" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-800" title="Delete Comment">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    attachCheckboxListeners();

    if (pagination && res.pagination) {
      pagination.innerHTML = `
        <div>Showing page ${res.pagination.page} of ${res.pagination.totalPages || 1} (${res.pagination.total} total)</div>
        <div class="flex items-center gap-2">
          <button ${res.pagination.page <= 1 ? 'disabled class="opacity-40 cursor-not-allowed"' : ''} onclick="goToCommentPage(${res.pagination.page - 1})" class="px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white">Previous</button>
          <button ${res.pagination.page >= res.pagination.totalPages ? 'disabled class="opacity-40 cursor-not-allowed"' : ''} onclick="goToCommentPage(${res.pagination.page + 1})" class="px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white">Next</button>
        </div>
      `;
    }

  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-rose-400">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function setupEventListeners() {
  // Tab switching
  document.querySelectorAll('.comment-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentStatusFilter = tab.dataset.status;
      currentPage = 1;
      updateActiveTabUI();
      loadAdminComments();
    });
  });

  // Search input
  const searchInput = document.getElementById('admin-comment-search');
  searchInput?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentSearch = e.target.value.trim();
      currentPage = 1;
      loadAdminComments();
    }, 350);
  });

  // Select all checkbox
  const selectAllCb = document.getElementById('select-all-comments-cb');
  selectAllCb?.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    document.querySelectorAll('.comment-cb').forEach(cb => {
      cb.checked = isChecked;
      const id = parseInt(cb.value, 10);
      if (isChecked) selectedCommentIds.add(id);
      else selectedCommentIds.delete(id);
    });
    updateBulkBar();
  });

  // Bulk buttons
  document.getElementById('bulk-approve-btn')?.addEventListener('click', () => handleBulkStatus('approved'));
  document.getElementById('bulk-reject-btn')?.addEventListener('click', () => handleBulkStatus('rejected'));
  document.getElementById('bulk-delete-btn')?.addEventListener('click', handleBulkDelete);
}

function attachCheckboxListeners() {
  document.querySelectorAll('.comment-cb').forEach(cb => {
    cb.addEventListener('change', () => {
      const id = parseInt(cb.value, 10);
      if (cb.checked) selectedCommentIds.add(id);
      else selectedCommentIds.delete(id);
      updateBulkBar();
    });
  });
}

function updateBulkBar() {
  const bar = document.getElementById('bulk-actions-bar');
  const countLabel = document.getElementById('selected-count-label');
  if (!bar || !countLabel) return;

  if (selectedCommentIds.size > 0) {
    countLabel.textContent = selectedCommentIds.size;
    bar.classList.remove('hidden');
  } else {
    bar.classList.add('hidden');
  }
}

window.setCommentStatus = async (id, status) => {
  try {
    await adminFetch(`/api/admin/comments/${id}/status`, {
      method: 'PATCH',
      body: { status }
    });
    showAdminToast(`Comment status updated to ${status}.`, 'success');
    await loadAdminComments();
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
};

window.confirmDeleteComment = (id) => {
  showConfirmModal({
    title: 'Delete Comment',
    message: 'Are you sure you want to permanently delete this comment?',
    confirmText: 'Delete',
    onConfirm: async () => {
      try {
        await adminFetch(`/api/admin/comments/${id}`, { method: 'DELETE' });
        showAdminToast('Comment deleted.', 'info');
        selectedCommentIds.delete(id);
        updateBulkBar();
        await loadAdminComments();
      } catch (err) {
        showAdminToast(err.message, 'error');
      }
    }
  });
};

async function handleBulkStatus(status) {
  const ids = Array.from(selectedCommentIds);
  if (ids.length === 0) return;

  try {
    await adminFetch('/api/admin/comments/bulk-status', {
      method: 'POST',
      body: { ids, status }
    });
    showAdminToast(`Successfully updated ${ids.length} comments to ${status}.`, 'success');
    selectedCommentIds.clear();
    updateBulkBar();
    await loadAdminComments();
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
}

function handleBulkDelete() {
  const ids = Array.from(selectedCommentIds);
  if (ids.length === 0) return;

  showConfirmModal({
    title: 'Bulk Delete Comments',
    message: `Are you sure you want to permanently delete all ${ids.length} selected comments?`,
    confirmText: 'Delete All',
    onConfirm: async () => {
      try {
        await adminFetch('/api/admin/comments/bulk-delete', {
          method: 'POST',
          body: { ids }
        });
        showAdminToast(`Successfully deleted ${ids.length} comments.`, 'info');
        selectedCommentIds.clear();
        updateBulkBar();
        await loadAdminComments();
      } catch (err) {
        showAdminToast(err.message, 'error');
      }
    }
  });
}

window.goToCommentPage = (p) => {
  currentPage = p;
  loadAdminComments();
};

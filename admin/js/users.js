/**
 * Admin Users & AI Chats Controller
 * Supports both users list view (users.html) and detail view (user-detail.html).
 */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const isDetailPage = window.location.pathname.includes('user-detail.html');
    if (isDetailPage) {
      initUserDetail();
    } else if (document.getElementById('users-table-body')) {
      initUsersList();
    }
  });

  // ==========================================
  // USERS LIST CONTROLLER (admin/users.html)
  // ==========================================
  function initUsersList() {
    let currentPage = 1;
    let currentLimit = 15;
    let currentStatus = '';
    let searchQuery = '';
    let currentSort = 'created_at';
    let currentDirection = 'desc';
    let targetUserToDelete = null;

    // Elements
    const tableBody = document.getElementById('users-table-body');
    const searchInput = document.getElementById('user-search-input');
    const sortSelect = document.getElementById('user-sort');
    const exportButtons = [
      document.getElementById('export-users-csv'),
      document.getElementById('export-users-xlsx')
    ].filter(Boolean);
    const statusTabs = document.querySelectorAll('.user-status-tab');
    const paginationInfo = document.getElementById('pagination-info');
    const paginationCurrentPage = document.getElementById('pagination-current-page');
    const btnPrevPage = document.getElementById('btn-prev-page');
    const btnNextPage = document.getElementById('btn-next-page');

    // Metrics elements
    const statTotalUsers = document.getElementById('stat-total-users');
    const statNewToday = document.getElementById('stat-new-today');
    const statActiveUsers = document.getElementById('stat-active-users');
    const statDisabledUsers = document.getElementById('stat-disabled-users');
    const statTotalConversations = document.getElementById('stat-total-conversations');
    const statTotalMessages = document.getElementById('stat-total-messages');

    // Modal elements
    const deleteModal = document.getElementById('admin-delete-user-modal');
    const deleteTargetName = document.getElementById('delete-user-target-name');
    const btnCancelDelete = document.getElementById('btn-cancel-delete-user');
    const btnConfirmDelete = document.getElementById('btn-confirm-delete-user');

    // Load initial data
    loadStats();
    loadUsers();

    // Event listeners
    let searchTimer;
    searchInput?.addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      searchQuery = e.target.value.trim();
      searchTimer = setTimeout(() => {
        currentPage = 1;
        loadUsers();
      }, 300);
    });

    sortSelect?.addEventListener('change', () => {
      [currentSort, currentDirection] = sortSelect.value.split(':');
      currentPage = 1;
      loadUsers();
    });
    exportButtons.forEach(button => {
      button.addEventListener('click', () => exportUsers(button.id.endsWith('xlsx') ? 'xlsx' : 'csv', button));
    });

    statusTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        statusTabs.forEach(t => {
          t.classList.remove('bg-indigo-600', 'text-white');
          t.classList.add('bg-slate-800', 'text-slate-300');
        });
        tab.classList.remove('bg-slate-800', 'text-slate-300');
        tab.classList.add('bg-indigo-600', 'text-white');

        currentStatus = tab.dataset.status;
        currentPage = 1;
        loadUsers();
      });
    });

    btnPrevPage?.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        loadUsers();
      }
    });

    btnNextPage?.addEventListener('click', () => {
      currentPage++;
      loadUsers();
    });

    btnCancelDelete?.addEventListener('click', () => {
      targetUserToDelete = null;
      deleteModal?.classList.add('hidden');
    });

    btnConfirmDelete?.addEventListener('click', async () => {
      if (!targetUserToDelete) return;
      try {
        await adminFetch(`/api/admin/users/${targetUserToDelete.id}`, { method: 'DELETE' });
        deleteModal?.classList.add('hidden');
        targetUserToDelete = null;
        loadStats();
        loadUsers();
      } catch (err) {
        alert('Failed to delete user: ' + err.message);
      }
    });

    async function loadStats() {
      try {
        const data = await adminFetch('/api/admin/users/stats');
        if (data.success && data.stats) {
          const s = data.stats;
          if (statTotalUsers) statTotalUsers.textContent = s.total_users || '0';
          if (statNewToday) statNewToday.textContent = `+${s.new_users_today || 0} today`;
          if (statActiveUsers) statActiveUsers.textContent = s.active_users || '0';
          if (statDisabledUsers) statDisabledUsers.textContent = `${s.disabled_users || 0} disabled`;
          if (statTotalConversations) statTotalConversations.textContent = s.total_conversations || '0';
          if (statTotalMessages) statTotalMessages.textContent = s.total_messages || '0';
        }
      } catch (err) {
        console.error('Failed to load user stats:', err);
      }
    }

    async function loadUsers() {
      if (!tableBody) return;
      tableBody.innerHTML = `
        <tr>
          <td colspan="7" class="py-8 text-center text-slate-500">
            <i class="fa-solid fa-circle-notch fa-spin mr-2"></i> Loading users...
          </td>
        </tr>
      `;

      try {
        const params = new URLSearchParams({
          page: currentPage,
          limit: currentLimit,
          status: currentStatus,
          q: searchQuery,
          sort: currentSort,
          dir: currentDirection
        });

        const data = await adminFetch(`/api/admin/users?${params.toString()}`);
        const users = data.users || [];
        const pagination = data.pagination || { total: 0, totalPages: 1 };

        if (users.length === 0) {
          tableBody.innerHTML = `
            <tr>
              <td colspan="7" class="py-12 text-center text-slate-500">
                <i class="fa-regular fa-user text-2xl mb-2 block opacity-40"></i>
                No users found matching your search.
              </td>
            </tr>
          `;
        } else {
          tableBody.innerHTML = users.map(u => {
            const isActive = u.status === 'active';
            const initials = (u.name || u.email || 'U').charAt(0).toUpperCase();
            const joinedDate = u.created_at ? new Date(u.created_at).toLocaleDateString() : 'Unknown';
            const lastLogin = u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never';

            return `
              <tr class="hover:bg-slate-900/50 transition-colors">
                <td class="py-3 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full bg-slate-800 text-indigo-400 font-bold flex items-center justify-center border border-slate-700">
                      ${initials}
                    </div>
                    <div>
                      <span class="font-semibold text-white block">${escapeHtml(u.name || 'Anonymous')}</span>
                      <span class="text-[11px] text-slate-400 block">${escapeHtml(u.email)}</span>
                    </div>
                  </div>
                </td>
                <td class="py-3 px-4">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}">
                    <span class="w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-rose-400'}"></span>
                    ${isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td class="py-3 px-4 text-slate-400 text-[11px]">${joinedDate}</td>
                <td class="py-3 px-4 text-slate-400 text-[11px]">${lastLogin}</td>
                <td class="py-3 px-4 text-center font-mono font-medium text-slate-300">${u.total_conversations || 0}</td>
                <td class="py-3 px-4 text-center font-mono font-medium text-purple-400">${u.total_messages || 0}</td>
                <td class="py-3 px-4 text-right">
                  <div class="inline-flex items-center gap-1.5">
                    <a href="/admin/user-detail.html?id=${u.id}" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-medium text-[11px] transition-colors" title="View details">
                      View
                    </a>
                    <button class="btn-toggle-status px-2.5 py-1 rounded-lg ${isActive ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300' : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300'} font-medium text-[11px] transition-colors" data-id="${u.id}" data-status="${isActive ? 'disabled' : 'active'}" title="${isActive ? 'Disable account' : 'Enable account'}">
                      ${isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button class="btn-delete-user px-2 py-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors" data-id="${u.id}" data-name="${escapeHtml(u.name || u.email)}" title="Delete user">
                      <i class="fa-solid fa-trash text-xs"></i>
                    </button>
                  </div>
                </td>
              </tr>
            `;
          }).join('');

          // Attach actions
          tableBody.querySelectorAll('.btn-toggle-status').forEach(btn => {
            btn.addEventListener('click', async () => {
              const id = btn.dataset.id;
              const newStatus = btn.dataset.status;
              try {
                await adminFetch(`/api/admin/users/${id}/status`, {
                  method: 'PATCH',
                  body: { status: newStatus }
                });
                loadUsers();
                loadStats();
              } catch (err) {
                alert('Failed to update user status: ' + err.message);
              }
            });
          });

          tableBody.querySelectorAll('.btn-delete-user').forEach(btn => {
            btn.addEventListener('click', () => {
              targetUserToDelete = { id: btn.dataset.id, name: btn.dataset.name };
              if (deleteTargetName) deleteTargetName.textContent = `User: ${btn.dataset.name} (ID: ${btn.dataset.id})`;
              deleteModal?.classList.remove('hidden');
            });
          });
        }

        // Update pagination UI
        if (paginationInfo) {
          const from = pagination.total === 0 ? 0 : (currentPage - 1) * currentLimit + 1;
          const to = Math.min(currentPage * currentLimit, pagination.total);
          paginationInfo.textContent = `Showing ${from} - ${to} of ${pagination.total} users`;
        }

        if (paginationCurrentPage) paginationCurrentPage.textContent = currentPage;
        if (btnPrevPage) btnPrevPage.disabled = currentPage <= 1;
        if (btnNextPage) btnNextPage.disabled = currentPage >= pagination.totalPages;

      } catch (err) {
        console.error('Error loading users:', err);
        tableBody.innerHTML = `
          <tr>
            <td colspan="7" class="py-8 text-center text-rose-400">
              Failed to load users: ${escapeHtml(err.message)}
            </td>
          </tr>
        `;
      }
    }

    async function exportUsers(format, button) {
      const originalLabel = button.textContent;
      exportButtons.forEach(exportButton => {
        exportButton.disabled = true;
        if (exportButton === button) exportButton.textContent = 'Preparing export...';
      });

      try {
        const params = new URLSearchParams({
          format,
          q: searchQuery,
          status: currentStatus,
          sort: currentSort,
          dir: currentDirection
        });
        const token = localStorage.getItem('admin_token');
        const response = await fetch(`/api/admin/users/export?${params}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (response.status === 401) {
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
          window.location.href = '/admin/login.html';
          throw new Error('Your admin session expired. Please sign in again.');
        }
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(error.message || `Export failed (${response.status}).`);
        }

        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const isFiltered = Boolean(searchQuery || currentStatus);
        link.href = downloadUrl;
        link.download = `users-${isFiltered ? 'filtered-' : ''}${new Date().toISOString().slice(0, 10)}.${format}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
        showAdminToast(`${isFiltered ? 'Filtered' : 'All'} users exported as ${format.toUpperCase()}.`, 'success');
      } catch (error) {
        showAdminToast(`User export failed: ${error.message}`, 'error');
      } finally {
        exportButtons.forEach(exportButton => {
          exportButton.disabled = false;
          if (exportButton === button) exportButton.textContent = originalLabel;
        });
      }
    }
  }

  // ==========================================
  // USER DETAIL CONTROLLER (admin/user-detail.html)
  // ==========================================
  async function initUserDetail() {
    const params = new URLSearchParams(window.location.search);
    const userId = params.get('id');

    if (!userId) {
      alert('No user ID provided.');
      window.location.href = '/admin/users.html';
      return;
    }

    let currentUserData = null;

    // Elements
    const detailAvatar = document.getElementById('detail-avatar');
    const detailName = document.getElementById('detail-name');
    const detailEmail = document.getElementById('detail-email');
    const detailId = document.getElementById('detail-id');
    const detailStatusBadge = document.getElementById('detail-status-badge');
    const detailCreatedAt = document.getElementById('detail-created-at');
    const detailLastLogin = document.getElementById('detail-last-login');
    const detailAuthProvider = document.getElementById('detail-auth-provider');

    const metricConvCount = document.getElementById('metric-conv-count');
    const metricMsgCount = document.getElementById('metric-msg-count');
    const metricLoginCount = document.getElementById('metric-login-count');
    const metricStatusText = document.getElementById('metric-status-text');

    const convList = document.getElementById('detail-conv-list');
    const convListCount = document.getElementById('conv-list-count');
    const loginList = document.getElementById('detail-login-list');
    const loginListCount = document.getElementById('login-list-count');

    const btnToggleStatus = document.getElementById('btn-toggle-status-detail');
    const btnDeleteUser = document.getElementById('btn-delete-user-detail');

    await loadUser();

    btnToggleStatus?.addEventListener('click', async () => {
      if (!currentUserData) return;
      const nextStatus = currentUserData.status === 'active' ? 'disabled' : 'active';
      try {
        await adminFetch(`/api/admin/users/${userId}/status`, {
          method: 'PATCH',
          body: { status: nextStatus }
        });
        await loadUser();
      } catch (err) {
        alert('Failed to update status: ' + err.message);
      }
    });

    btnDeleteUser?.addEventListener('click', async () => {
      if (!currentUserData) return;
      if (!confirm(`Are you sure you want to permanently delete user "${currentUserData.name || currentUserData.email}"? All their conversations and login logs will be deleted.`)) {
        return;
      }
      try {
        await adminFetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
        alert('User account deleted.');
        window.location.href = '/admin/users.html';
      } catch (err) {
        alert('Failed to delete user: ' + err.message);
      }
    });

    async function loadUser() {
      try {
        const data = await adminFetch(`/api/admin/users/${userId}`);
        const user = data.user;
        const stats = data.stats || {};
        const conversations = data.conversations || [];
        const loginHistory = data.login_history || [];

        currentUserData = user;

        // Render Profile Header
        const initials = (user.name || user.email || 'U').charAt(0).toUpperCase();
        if (detailAvatar) detailAvatar.textContent = initials;
        if (detailName) detailName.textContent = user.name || 'Anonymous User';
        if (detailEmail) detailEmail.textContent = user.email;
        if (detailId) detailId.textContent = `ID: ${user.id}`;
        
        const isActive = user.status === 'active';
        if (detailStatusBadge) {
          detailStatusBadge.className = `px-2.5 py-0.5 rounded-full text-xs font-medium ${isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`;
          detailStatusBadge.textContent = isActive ? 'Active' : 'Disabled';
        }

        if (detailCreatedAt) detailCreatedAt.textContent = user.created_at ? new Date(user.created_at).toLocaleString() : '--';
        if (detailLastLogin) detailLastLogin.textContent = user.last_login ? new Date(user.last_login).toLocaleString() : 'Never';
        if (detailAuthProvider) detailAuthProvider.textContent = (user.auth_provider || 'Local Email').toUpperCase();

        // Render Metrics
        if (metricConvCount) metricConvCount.textContent = stats.total_conversations || conversations.length || 0;
        if (metricMsgCount) metricMsgCount.textContent = stats.total_messages || 0;
        if (metricLoginCount) metricLoginCount.textContent = stats.total_logins || loginHistory.length || 0;
        if (metricStatusText) {
          metricStatusText.textContent = isActive ? 'Active' : 'Disabled';
          metricStatusText.className = `text-2xl font-bold mt-1 ${isActive ? 'text-emerald-400' : 'text-rose-400'}`;
        }

        if (btnToggleStatus) {
          btnToggleStatus.textContent = isActive ? 'Disable Account' : 'Enable Account';
          btnToggleStatus.className = `px-4 py-2 rounded-xl text-xs font-semibold ${isActive ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'} transition-colors`;
        }

        // Render Conversations
        if (convListCount) convListCount.textContent = `${conversations.length} threads`;
        if (convList) {
          if (conversations.length === 0) {
            convList.innerHTML = `<p class="text-slate-500 py-6 text-center">No AI conversations created yet.</p>`;
          } else {
            convList.innerHTML = conversations.map(c => `
              <div class="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <div>
                  <h4 class="font-semibold text-slate-200 text-xs">${escapeHtml(c.title || 'Untitled')}</h4>
                  <p class="text-[11px] text-slate-500 mt-0.5">Updated: ${new Date(c.updated_at || c.created_at).toLocaleDateString()}</p>
                </div>
                <div class="text-right">
                  <span class="text-[11px] px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 font-mono">
                    ${c.message_count || 0} msgs
                  </span>
                </div>
              </div>
            `).join('');
          }
        }

        // Render Login History
        if (loginListCount) loginListCount.textContent = `${loginHistory.length} events`;
        if (loginList) {
          if (loginHistory.length === 0) {
            loginList.innerHTML = `<p class="text-slate-500 py-6 text-center">No recorded login events.</p>`;
          } else {
            loginList.innerHTML = loginHistory.map(l => `
              <div class="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <div>
                  <span class="font-semibold text-slate-300 text-xs">${escapeHtml(l.ip_address || 'Unknown IP')}</span>
                  <p class="text-[10px] text-slate-500 font-mono mt-0.5 truncate max-w-[280px]">${escapeHtml(l.user_agent || 'Browser')}</p>
                </div>
                <div class="text-right">
                  <span class="text-[10px] text-slate-400 block">${new Date(l.created_at).toLocaleString()}</span>
                  <span class="inline-block mt-0.5 text-[9px] px-1.5 py-0.2 rounded font-semibold ${l.status === 'success' ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'}">${(l.status || 'success').toUpperCase()}</span>
                </div>
              </div>
            `).join('');
          }
        }

      } catch (err) {
        console.error('Error loading user detail:', err);
        alert('Failed to load user details: ' + err.message);
      }
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

})();

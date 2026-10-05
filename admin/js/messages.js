// Admin Contact Messages Logic

let currentFilter = 'all';
let currentSearch = '';
let currentPage = 1;
let currentOpenedMessage = null;
let searchTimeout = null;

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('filter')) currentFilter = urlParams.get('filter');

  updateFilterTabsUI();
  await loadAdminMessages();
  setupEventListeners();

  if (urlParams.get('open')) {
    openMessageModal(urlParams.get('open'));
  }
});

function updateFilterTabsUI() {
  document.querySelectorAll('.message-tab').forEach(tab => {
    if (tab.dataset.filter === currentFilter) {
      tab.className = 'message-tab px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white whitespace-nowrap transition-colors flex items-center gap-1.5';
    } else {
      tab.className = 'message-tab px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white whitespace-nowrap transition-colors flex items-center gap-1.5';
    }
  });
}

async function loadAdminMessages() {
  const tbody = document.getElementById('admin-messages-tbody');
  const pagination = document.getElementById('admin-messages-pagination');
  if (!tbody) return;

  tbody.innerHTML = `  <tr><td colspan="7" class="px-6 py-8 text-center text-slate-400"><span class="spinner mr-2"></span> Loading messages...</td></tr>`;

  try {
    const params = new URLSearchParams({
      page: currentPage,
      limit: 12
    });
    if (currentFilter && currentFilter !== 'all') params.append('filter', currentFilter);
    if (currentSearch) params.append('search', currentSearch);

    const res = await adminFetch(`/api/admin/messages?${params.toString()}`);
    if (!res.success || !res.data) return;

    if (res.counts) {
      document.getElementById('tab-count-messages-all').textContent = res.counts.total || 0;
      document.getElementById('tab-count-messages-unread').textContent = res.counts.unread || 0;
      document.getElementById('tab-count-messages-read').textContent = res.counts.read || 0;
    }

    if (res.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-slate-500 text-sm">No messages found.</td></tr>`;
      if (pagination) pagination.innerHTML = '';
      return;
    }

    tbody.innerHTML = res.data.map(m => `
      <tr class="hover:bg-slate-800/30 transition-colors ${!m.is_read ? 'bg-indigo-950/15' : ''}">
        <!-- Sender -->
        <td class="px-6 py-4">
          <div class="font-bold text-white text-xs flex items-center gap-2">
            ${!m.is_read ? `<span class="w-2 h-2 rounded-full bg-indigo-400"></span>` : ''}
            <span>${escapeHtml(m.name)}</span>
          </div>
          <div class="text-[11px] font-mono text-slate-400 pl-4">${escapeHtml(m.email)}</div>
        </td>

        <!-- Subject & Preview -->
        <td class="px-6 py-4 max-w-sm">
          <div class="font-semibold text-slate-200 text-xs truncate">${escapeHtml(m.subject)}</div>
          <div class="text-[11px] text-slate-400 truncate">${escapeHtml(m.message)}</div>
        </td>

        <!-- Phone -->
        <td class="px-6 py-4 text-xs font-mono text-slate-400">
          ${escapeHtml(m.phone || '—')}
        </td>

        <!-- Preferred meeting request -->
        <td class="px-6 py-4 text-xs text-slate-300">
          ${m.preferred_date ? `<span class="block font-semibold">${escapeHtml(formatPreferredDate(m.preferred_date))}</span>${m.preferred_time ? `<span class="block mt-1 text-[11px] text-slate-400">${escapeHtml(m.preferred_time)} ${escapeHtml(m.preferred_timezone || '')}</span>` : '<span class="block mt-1 text-[11px] text-slate-500">Time not specified</span>'}` : '<span class="text-slate-500">Not requested</span>'}
        </td>

        <!-- Status -->
        <td class="px-6 py-4">
          <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${m.is_read ? 'bg-slate-800 text-slate-400' : 'bg-indigo-950 text-indigo-300 border border-indigo-700/50'}">
            ${m.is_read ? 'Read' : 'Unread'}
          </span>
        </td>

        <!-- Date -->
        <td class="px-6 py-4 text-[11px] font-mono text-slate-400">
          ${formatDate(m.created_at)}
        </td>

        <!-- Action -->
        <td class="px-6 py-4 text-right">
          <div class="flex items-center justify-end gap-2">
            <button onclick="openMessageModal(${m.id})" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-indigo-300 hover:text-white transition-colors">
              Read
            </button>
            <button onclick="confirmDeleteMessage(${m.id})" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800" title="Delete Message">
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
          <button ${res.pagination.page <= 1 ? 'disabled class="opacity-40 cursor-not-allowed"' : ''} onclick="goToMessagePage(${res.pagination.page - 1})" class="px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white">Previous</button>
          <button ${res.pagination.page >= res.pagination.totalPages ? 'disabled class="opacity-40 cursor-not-allowed"' : ''} onclick="goToMessagePage(${res.pagination.page + 1})" class="px-3 py-1 rounded bg-slate-800 text-slate-300 hover:text-white">Next</button>
        </div>
      `;
    }

  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="px-6 py-8 text-center text-rose-400">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function setupEventListeners() {
  document.querySelectorAll('.message-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentFilter = tab.dataset.filter;
      currentPage = 1;
      updateFilterTabsUI();
      loadAdminMessages();
    });
  });

  const searchInput = document.getElementById('admin-messages-search');
  searchInput?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentSearch = e.target.value.trim();
      currentPage = 1;
      loadAdminMessages();
    }, 350);
  });

  document.getElementById('close-msg-modal-btn')?.addEventListener('click', closeMessageModal);

  document.getElementById('message-reply-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!currentOpenedMessage) return;

    const replyInput = document.getElementById('message-reply-text');
    const feedback = document.getElementById('message-reply-feedback');
    const reply = replyInput.value.trim();
    if (!reply) {
      setReplyFeedback(feedback, 'Write a reply before sending.', false);
      return;
    }

    if (!openGmailReply(currentOpenedMessage, reply)) {
      setReplyFeedback(feedback, 'Gmail could not open. Allow pop-ups for this site and try again.', false);
      return;
    }
    setReplyFeedback(feedback, 'Gmail opened with the recipient, subject, and reply text. Review and send it there.', true);
  });

  document.getElementById('modal-toggle-read-btn')?.addEventListener('click', async () => {
    if (!currentOpenedMessage) return;
    const newStatus = !currentOpenedMessage.is_read;
    try {
      await adminFetch(`/api/admin/messages/${currentOpenedMessage.id}/read-status`, {
        method: 'PATCH',
        body: { is_read: newStatus }
      });
      showAdminToast(`Message marked as ${newStatus ? 'read' : 'unread'}.`, 'success');
      currentOpenedMessage.is_read = newStatus;
      document.getElementById('modal-toggle-read-btn').textContent = newStatus ? 'Mark as Unread' : 'Mark as Read';
      await loadAdminMessages();
    } catch (err) {
      showAdminToast(err.message, 'error');
    }
  });

  document.getElementById('modal-delete-msg-btn')?.addEventListener('click', () => {
    if (currentOpenedMessage) {
      closeMessageModal();
      confirmDeleteMessage(currentOpenedMessage.id);
    }
  });
}

async function openMessageModal(id) {
  const modal = document.getElementById('message-detail-modal');
  if (!modal) return;

  try {
    const res = await adminFetch(`/api/admin/messages/${id}`);
    if (!res.success || !res.data) return;

    currentOpenedMessage = res.data;
    const m = res.data;

    document.getElementById('modal-msg-subject').textContent = m.subject;
    document.getElementById('modal-msg-name').textContent = m.name;
    document.getElementById('modal-msg-email').textContent = m.email;
    document.getElementById('modal-msg-email').href = `mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`;
    document.getElementById('message-reply-recipient').textContent = `Gmail will open addressed to ${m.email}. Review and send your reply in Gmail.`;
    document.getElementById('modal-msg-phone').textContent = m.phone || 'Not provided';
    document.getElementById('modal-msg-date').textContent = formatDate(m.created_at);
    const preferredMeeting = m.preferred_date
      ? `${formatPreferredDate(m.preferred_date)}${m.preferred_time ? ` at ${m.preferred_time}` : ''}${m.preferred_timezone ? ` (${m.preferred_timezone})` : ''}`
      : 'No preferred date or time was requested.';
    document.getElementById('modal-msg-preferred-meeting').textContent = preferredMeeting;
    document.getElementById('modal-msg-body').textContent = m.message;
    document.getElementById('modal-reply-btn').href = `mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`;
    document.getElementById('message-reply-text').value = '';
    document.getElementById('message-reply-feedback').classList.add('hidden');
    document.getElementById('modal-toggle-read-btn').textContent = 'Mark as Unread';

    modal.classList.remove('hidden');

    // Update list to show read status
    await loadAdminMessages();

  } catch (err) {
    showAdminToast(err.message, 'error');
  }
}

function openGmailReply(message, reply) {
  const enc = (value) => encodeURIComponent(value || '');
  const params = new URLSearchParams({
    to: message.email,
    subject: `Re: ${message.subject}`,
    body: reply,
  });

  const gmailAppUrl = `googlegmail://co?${params.toString()}`;
  const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&${params.toString()}`;

  const appLink = document.createElement('a');
  appLink.href = gmailAppUrl;
  appLink.style.display = 'none';
  document.body.appendChild(appLink);

  let opened = false;
  try {
    appLink.click();
    opened = true;
  } catch (error) {
    opened = false;
  } finally {
    appLink.remove();
  }

  if (opened) {
    return true;
  }

  const gmailWebWindow = window.open(gmailWebUrl, '_blank');
  if (!gmailWebWindow) return false;
  gmailWebWindow.opener = null;
  return true;
}

function setReplyFeedback(element, message, success) {
  element.textContent = message;
  element.className = `text-xs ${success ? 'text-emerald-300' : 'text-rose-300'}`;
}

function formatPreferredDate(value) {
  const dateValue = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
  const date = new Date(`${dateValue}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

function closeMessageModal() {
  document.getElementById('message-detail-modal')?.classList.add('hidden');
}

function confirmDeleteMessage(id) {
  showConfirmModal({
    title: 'Delete Message',
    message: 'Are you sure you want to delete this contact message?',
    confirmText: 'Delete',
    onConfirm: async () => {
      try {
        await adminFetch(`/api/admin/messages/${id}`, { method: 'DELETE' });
        showAdminToast('Message deleted.', 'info');
        await loadAdminMessages();
      } catch (err) {
        showAdminToast(err.message, 'error');
      }
    }
  });
}

window.goToMessagePage = (p) => {
  currentPage = p;
  loadAdminMessages();
};

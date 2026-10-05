// Admin Dashboard Logic

document.addEventListener('DOMContentLoaded', async () => {
  await loadDashboard();
});

async function loadDashboard() {
  try {
    const res = await adminFetch('/api/admin/dashboard');
    if (!res.success) return;

    renderKPIStats(res.stats);
    renderTopBlogs(res.top_blogs || []);
    renderRecentComments(res.recent_comments || []);
    renderRecentMessages(res.recent_messages || []);
    await loadPortfolioAnalytics();
    await loadAiUserStats();

  } catch (err) {
    showAdminToast(`Failed to load dashboard: ${err.message}`, 'error');
  }
}

async function loadAiUserStats() {
  const container = document.getElementById('ai-user-stats-grid');
  if (!container) return;
  try {
    const res = await adminFetch('/api/admin/users/stats');
    if (!res.success || !res.stats) {
      container.innerHTML = `<p class="col-span-full text-xs text-slate-500">No AI usage recorded yet.</p>`;
      return;
    }

    const s = res.stats;
    const items = [
      { label: 'Registered Users', val: s.total_users || 0, sub: `+${s.new_users_today || 0} today`, color: 'text-white' },
      { label: 'Active Accounts', val: s.active_users || 0, sub: `${s.disabled_users || 0} disabled`, color: 'text-emerald-400' },
      { label: 'AI Conversations', val: s.total_conversations || 0, sub: 'Saved chat threads', color: 'text-indigo-400' },
      { label: 'Total AI Messages', val: s.total_messages || 0, sub: 'Prompts & answers', color: 'text-purple-400' }
    ];

    container.innerHTML = items.map(item => `
      <div>
        <p class="text-2xl font-extrabold ${item.color}">${Number(item.val).toLocaleString()}</p>
        <p class="mt-1 text-xs font-semibold text-slate-300">${escapeHtml(item.label)}</p>
        <p class="text-[11px] text-slate-500 font-mono">${escapeHtml(item.sub)}</p>
      </div>
    `).join('');
  } catch (error) {
    container.innerHTML = `<p class="col-span-full text-xs text-slate-500">AI & user stats unavailable.</p>`;
  }
}

async function loadPortfolioAnalytics() {
  const container = document.getElementById('portfolio-analytics-stats');
  if (!container) return;
  try {
    const response = await adminFetch('/api/admin/analytics');
    const stats = response.data;
    const items = [
      ['Project link opens', stats.project_opens],
      ['Résumé downloads', stats.resume_downloads],
      ['Contact submissions', stats.contact_submissions],
      ['Booking link clicks', stats.booking_clicks]
    ];
    container.innerHTML = items.map(([label, value]) => `
      <div>
        <p class="text-2xl font-extrabold text-white">${Number(value).toLocaleString()}</p>
        <p class="mt-1 text-xs text-slate-400">${escapeHtml(label)}</p>
      </div>
    `).join('');
  } catch (error) {
    container.innerHTML = `<p class="col-span-full text-xs text-rose-400">Engagement stats unavailable: ${escapeHtml(error.message)}</p>`;
  }
}

function renderKPIStats(stats) {
  const container = document.getElementById('kpi-stats-grid');
  if (!container || !stats) return;

  const items = [
    { label: 'Total Articles', val: stats.total_blogs, sub: `${stats.published_blogs} published`, icon: 'file-text', color: 'indigo' },
    { label: 'Total Article Views', val: stats.total_views, sub: 'Genuine DB count', icon: 'eye', color: 'blue' },
    { label: 'Pending Comments', val: stats.pending_comments, sub: 'Needs moderation', icon: 'message-circle', color: stats.pending_comments > 0 ? 'amber' : 'slate', highlight: stats.pending_comments > 0 },
    { label: 'Unread Messages', val: stats.unread_messages, sub: `${stats.total_messages} total inquiries`, icon: 'mail', color: stats.unread_messages > 0 ? 'emerald' : 'slate', highlight: stats.unread_messages > 0 },
    { label: 'Active Services', val: stats.active_services, sub: `${stats.total_services} configured`, icon: 'briefcase', color: 'purple' }
  ];

  container.innerHTML = items.map(i => `
    <div class="p-5 rounded-2xl bg-slate-900/80 border ${i.highlight ? 'border-amber-500/40 bg-amber-950/10' : 'border-slate-800'} space-y-2 shadow-lg">
      <div class="flex items-center justify-between text-xs text-slate-400 font-medium">
        <span>${escapeHtml(i.label)}</span>
        ${i.highlight ? `<span class="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>` : ''}
      </div>
      <div class="text-3xl font-extrabold text-white tracking-tight">${i.val}</div>
      <div class="text-[11px] text-slate-400 font-mono">${escapeHtml(i.sub)}</div>
    </div>
  `).join('');
}

function renderTopBlogs(blogs) {
  const container = document.getElementById('top-blogs-list');
  if (!container) return;

  if (blogs.length === 0) {
    container.innerHTML = `<div class="p-6 text-center text-slate-500 text-sm">No articles recorded yet.</div>`;
    return;
  }

  container.innerHTML = blogs.map((b, idx) => `
    <div class="p-4 flex items-center justify-between hover:bg-slate-800/40 transition-colors">
      <div class="flex items-center gap-3">
        <div class="w-7 h-7 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-xs font-bold text-slate-400">
          #${idx + 1}
        </div>
        <div class="truncate max-w-xs sm:max-w-md">
          <a href="/admin/blogs.html?edit=${b.id}" class="text-sm font-semibold text-white hover:text-indigo-300 transition-colors truncate block">
            ${escapeHtml(b.title)}
          </a>
          <span class="text-xs text-slate-400">${escapeHtml(b.category_name || 'General')}</span>
        </div>
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-bold text-indigo-400">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
          ${b.view_count || 0}
        </span>
      </div>
    </div>
  `).join('');
}

function renderRecentComments(comments) {
  const container = document.getElementById('recent-comments-list');
  if (!container) return;

  if (comments.length === 0) {
    container.innerHTML = `<div class="p-6 text-center text-slate-500 text-sm">No comments submitted yet.</div>`;
    return;
  }

  container.innerHTML = comments.map(c => `
    <div class="p-4 space-y-2 hover:bg-slate-800/40 transition-colors">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-white">${escapeHtml(c.author_name)}</span>
          <span class="text-[10px] text-slate-500">on "${escapeHtml(c.blog_title || 'Article')}"</span>
        </div>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold badge-${c.status}">
          ${c.status.toUpperCase()}
        </span>
      </div>
      <p class="text-xs text-slate-300 line-clamp-2">${escapeHtml(c.comment_text)}</p>
      
      <!-- Quick Moderation Buttons -->
      ${c.status === 'pending' ? `
        <div class="flex items-center justify-end gap-2 pt-1">
          <button onclick="quickApproveComment(${c.id})" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800/60 hover:bg-emerald-900 transition-colors">
            Approve
          </button>
          <button onclick="quickRejectComment(${c.id})" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-950 text-rose-300 border border-rose-800/60 hover:bg-rose-900 transition-colors">
            Reject
          </button>
        </div>
      ` : ''}
    </div>
  `).join('');
}

function renderRecentMessages(messages) {
  const tbody = document.getElementById('recent-messages-tbody');
  if (!tbody) return;

  if (messages.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-6 py-8 text-center text-slate-500 text-sm">No contact inquiries received yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = messages.map(m => `
    <tr class="hover:bg-slate-800/30 transition-colors">
      <td class="px-6 py-4">
        <div class="font-semibold text-white">${escapeHtml(m.name)}</div>
        <div class="text-xs text-slate-400">${escapeHtml(m.email)}</div>
      </td>
      <td class="px-6 py-4">
        <div class="font-medium text-slate-200 line-clamp-1">${escapeHtml(m.subject)}</div>
      </td>
      <td class="px-6 py-4">
        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${m.is_read ? 'bg-slate-800 text-slate-400' : 'bg-indigo-950 text-indigo-300 border border-indigo-700/50'}">
          ${!m.is_read ? '<span class="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>' : ''}
          ${m.is_read ? 'Read' : 'New'}
        </span>
      </td>
      <td class="px-6 py-4 text-xs font-mono text-slate-400">
        ${formatDate(m.created_at)}
      </td>
      <td class="px-6 py-4 text-right">
        <a href="/admin/messages.html?open=${m.id}" class="text-xs font-semibold text-indigo-400 hover:text-indigo-300">
          View Message
        </a>
      </td>
    </tr>
  `).join('');
}

window.quickApproveComment = async (id) => {
  try {
    await adminFetch(`/api/admin/comments/${id}/status`, {
      method: 'PATCH',
      body: { status: 'approved' }
    });
    showAdminToast('Comment approved!', 'success');
    await loadDashboard();
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
};

window.quickRejectComment = async (id) => {
  try {
    await adminFetch(`/api/admin/comments/${id}/status`, {
      method: 'PATCH',
      body: { status: 'rejected' }
    });
    showAdminToast('Comment rejected.', 'info');
    await loadDashboard();
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
};

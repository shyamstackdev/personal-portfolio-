// Admin Panel Layout & Sidebar Generator

document.addEventListener('DOMContentLoaded', async () => {
  // Check auth before anything else
  const token = localStorage.getItem('admin_token');
  const isLoginPage = window.location.pathname.includes('login.html');

  if (!token && !isLoginPage) {
    window.location.href = '/admin/login.html';
    return;
  }

  if (isLoginPage) return;

  renderAdminShell();
  setupMobileSidebar();
  setupLogout();
  await updateAdminBadges();
});

function renderAdminShell() {
  const shellMount = document.getElementById('admin-shell');
  if (!shellMount) return;

  const currentPath = window.location.pathname;
  const isDash = currentPath.endsWith('index.html') || currentPath.endsWith('/admin') || currentPath.endsWith('/admin/');
  const isBlogs = currentPath.includes('blogs.html');
  const isComments = currentPath.includes('comments.html');
  const isServices = currentPath.includes('services.html');
  const isProjects = currentPath.includes('projects.html');
  const isTestimonials = currentPath.includes('testimonials.html');
  const isAlbum = currentPath.includes('album.html');
  const isMessages = currentPath.includes('messages.html');
  const isHomepage = currentPath.includes('homepage.html');
  const isAboutSection = isHomepage && window.location.hash === '#about-section';
  const isHomepageBanner = isHomepage && window.location.hash === '#sharing-banner-image';
  const isSettings = currentPath.includes('settings.html');
  const isAi = currentPath.includes('ai.html');
  const isUsers = currentPath.includes('users.html');
  const isLegal = currentPath.includes('legal.html');
  const isPageContent = currentPath.includes('page-content.html');

  let adminUser = { name: 'Ghanashyam Budhathoki', email: 'admin@portfolio.com' };
  try {
    const stored = localStorage.getItem('admin_user');
    if (stored) adminUser = JSON.parse(stored);
  } catch {}

  // Wrap page content inside sidebar layout
  const pageContent = shellMount.innerHTML;

  shellMount.innerHTML = `
    <div class="admin-layout min-h-screen flex bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
      
      <!-- Desktop Sidebar -->
      <div id="admin-sidebar-backdrop" class="admin-sidebar-backdrop hidden md:hidden fixed inset-0 z-30 bg-slate-950/70" aria-hidden="true"></div>
      <aside id="admin-sidebar" aria-label="Admin navigation" class="admin-sidebar w-64 bg-slate-900/80 border-r border-slate-800/80 flex flex-col fixed inset-y-0 left-0 z-40 transform -translate-x-full md:translate-x-0 transition-transform duration-200">
        <div>
          <!-- Brand -->
          <div class="h-20 flex items-center gap-3 px-6 border-b border-slate-800">
            <div class="w-9 h-9 rounded-xl overflow-hidden bg-slate-800 shadow-md shadow-indigo-600/30 shrink-0">
              <img src="/favicon.jpg" alt="Portfolio logo" class="w-full h-full object-cover">
            </div>
            <div>
              <span class="font-bold text-white text-base tracking-tight">Admin Console</span>
              <p class="text-[10px] text-slate-400 font-mono">PORTFOLIO v1.0</p>
            </div>
          </div>

          <!-- Navigation Links -->
          <nav class="p-4 space-y-1.5">
            <a href="/admin/index.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isDash ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                <span>Dashboard</span>
              </div>
            </a>

            <a href="/admin/blogs.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isBlogs ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"/></svg>
                <span>Articles</span>
              </div>
            </a>

            <a href="/admin/comments.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isComments ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                <span>Comments</span>
              </div>
              <span id="badge-sidebar-comments" class="hidden px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">0</span>
            </a>

            <a href="/admin/services.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isServices ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                <span>Services</span>
              </div>
            </a>

            <a href="/admin/projects.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isProjects ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <span>Projects</span>
            </a>

            <a href="/admin/album.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isAlbum ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <span>Album</span>
            </a>

            <a href="/admin/testimonials.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isTestimonials ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <span>Testimonials</span>
            </a>

            <a href="/admin/messages.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isMessages ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                <span>Messages</span>
              </div>
              <span id="badge-sidebar-messages" class="hidden px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">0</span>
            </a>

            <div class="pt-4 pb-1 px-4">
              <span class="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">CMS & Appearance</span>
            </div>

            <a href="/admin/homepage.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isHomepage && !isAboutSection && !isHomepageBanner ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"/></svg>
                <span>Edit Homepage</span>
              </div>
            </a>

            <a href="/admin/homepage.html#about-section" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isAboutSection ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2m12-14a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                <span>About Me</span>
              </div>
            </a>

            <a href="/admin/homepage.html#sharing-banner-image" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isHomepageBanner ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7h16M4 12h16M4 17h16"/></svg>
                <span>Homepage Banner</span>
              </div>
            </a>

            <a href="/admin/page-content.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isPageContent ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <span>Page Introductions</span>
            </a>

            <a href="/admin/ai.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isAi ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <span>AI Knowledge & Behavior</span>
            </a>

            <a href="/admin/users.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isUsers ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                <span>Users &amp; AI Chats</span>
              </div>
            </a>

            <a href="/admin/legal.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isLegal ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                <span>Privacy &amp; Terms</span>
              </div>
            </a>

            <a href="/admin/settings.html" class="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${isSettings ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'}">
              <div class="flex items-center gap-3">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                <span>Website Settings</span>
              </div>
            </a>
          </nav>
        </div>

        <!-- Sidebar Footer -->
        <div class="admin-sidebar-footer p-4 border-t border-slate-800 space-y-3">
          <a href="/index.html" target="_blank" class="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-950 border border-slate-800 hover:border-slate-700 transition-colors">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
            <span>View Live Site</span>
          </a>

          <div class="flex items-center justify-between px-2 pt-1">
            <div class="truncate">
              <p class="text-xs font-bold text-white truncate">${escapeHtml(adminUser.name)}</p>
              <p class="text-[10px] text-slate-400 truncate">${escapeHtml(adminUser.email)}</p>
            </div>
            <button id="admin-logout-btn" class="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors" title="Log Out">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
            </button>
          </div>
        </div>
      </aside>

      <!-- Main Layout Content Area -->
      <div class="flex-1 md:ml-64 flex flex-col min-h-screen">
        
        <!-- Top Navigation Bar -->
        <header class="admin-topbar h-20 bg-slate-900/60 border-b border-slate-800/80 sticky top-0 z-30 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <button id="admin-mobile-toggle" aria-label="Open admin navigation" aria-expanded="false" aria-controls="admin-sidebar" class="md:hidden p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
            <h2 id="admin-page-title" class="text-lg font-bold text-white tracking-tight">${isAi ? 'AI Knowledge & Behavior' : isAlbum ? 'Album Management' : 'CMS Dashboard'}</h2>
          </div>

          <div class="flex items-center gap-3">
            <span class="admin-session-badge inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 border border-emerald-800/60 text-emerald-300">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Admin Session Active
            </span>
          </div>
        </header>

        <!-- Page View Container -->
        <main class="admin-main flex-1 p-4 sm:p-8">
          ${pageContent}
        </main>

      </div>

    </div>
  `;
}

function setupMobileSidebar() {
  const toggle = document.getElementById('admin-mobile-toggle');
  const sidebar = document.getElementById('admin-sidebar');
  const backdrop = document.getElementById('admin-sidebar-backdrop');
  if (!toggle || !sidebar) return;

  const setSidebarOpen = (isOpen) => {
    sidebar.classList.toggle('-translate-x-full', !isOpen);
    backdrop?.classList.toggle('hidden', !isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close admin navigation' : 'Open admin navigation');
  };

  toggle.addEventListener('click', () => {
    setSidebarOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });
  backdrop?.addEventListener('click', () => setSidebarOpen(false));
  sidebar.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setSidebarOpen(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setSidebarOpen(false);
      toggle.focus();
    }
  });
}

function setupLogout() {
  const btn = document.getElementById('admin-logout-btn');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    window.location.href = '/admin/login.html';
  });
}

async function updateAdminBadges() {
  try {
    const res = await adminFetch('/api/admin/dashboard');
    if (!res.success || !res.stats) return;

    const { pending_comments, unread_messages } = res.stats;

    const commentsBadge = document.getElementById('badge-sidebar-comments');
    if (commentsBadge && pending_comments > 0) {
      commentsBadge.textContent = pending_comments;
      commentsBadge.classList.remove('hidden');
    }

    const messagesBadge = document.getElementById('badge-sidebar-messages');
    if (messagesBadge && unread_messages > 0) {
      messagesBadge.textContent = unread_messages;
      messagesBadge.classList.remove('hidden');
    }
  } catch {}
}

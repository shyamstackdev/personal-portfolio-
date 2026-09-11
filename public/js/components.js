// Global Public Components (Header, Mobile Navigation & Footer)

document.addEventListener('DOMContentLoaded', async () => {
  renderHeader();
  await loadAndRenderFooter();
  setupMobileMenu();
});

function renderHeader() {
  const headerMount = document.getElementById('site-header');
  if (!headerMount) return;

  const currentPath = window.location.pathname;
  const isHome = currentPath === '/' || currentPath.endsWith('index.html');
  const isServices = currentPath.includes('services.html');
  const isBlog = currentPath.includes('blog.html') || currentPath.includes('blog-detail.html') || currentPath.includes('/blog/');
  const isContact = currentPath.includes('contact.html');

  headerMount.innerHTML = `
    <header class="sticky top-0 z-50 glass-nav transition-all duration-300">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-20">
          
          <!-- Brand Logo -->
          <a href="/index.html" class="flex items-center gap-3 group">
            <div class="w-10 h-10 rounded-xl overflow-hidden bg-slate-800 shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
              <img src="/favicon.jpg" alt="Portfolio logo" class="w-full h-full object-cover">
            </div>
            <div>
              <span id="nav-site-name" class="font-bold text-lg text-white tracking-tight group-hover:text-indigo-300 transition-colors">Alex Morgan</span>
              <p id="nav-tagline" class="text-xs text-slate-400 hidden sm:block">Full Stack Architect</p>
            </div>
          </a>

          <!-- Desktop Navigation Links -->
          <nav class="hidden md:flex items-center gap-1 bg-slate-900/60 p-1.5 rounded-full border border-slate-800">
            <a href="/index.html" class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isHome ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Home
            </a>
            <a href="/services.html" class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isServices ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Services
            </a>
            <a href="/blog.html" class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isBlog ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Blog
            </a>
            <a href="/contact.html" class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isContact ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Contact
            </a>
          </nav>

          <!-- Desktop CTA -->
          <div class="hidden md:flex items-center gap-3">
            <a href="/contact.html" class="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 shadow-lg shadow-indigo-600/25 transition-all">
              Let's Talk
            </a>
          </div>

          <!-- Mobile Hamburger Toggle -->
          <div class="flex md:hidden items-center gap-2">
            <button id="mobile-menu-btn" class="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white focus:outline-none" aria-label="Toggle Navigation">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
          </div>

        </div>
      </div>

      <!-- Mobile Dropdown Drawer -->
      <div id="mobile-menu" class="hidden md:hidden border-b border-slate-800 bg-slate-950/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2">
        <a href="/index.html" class="block px-4 py-2.5 rounded-lg text-base font-medium ${isHome ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Home</a>
        <a href="/services.html" class="block px-4 py-2.5 rounded-lg text-base font-medium ${isServices ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Services</a>
        <a href="/blog.html" class="block px-4 py-2.5 rounded-lg text-base font-medium ${isBlog ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Blog</a>
        <a href="/contact.html" class="block px-4 py-2.5 rounded-lg text-base font-medium ${isContact ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Contact</a>
        <div class="pt-4 border-t border-slate-800 flex items-center justify-between">
          <a href="/admin/index.html" class="text-xs text-slate-400 hover:text-white">Admin CMS</a>
          <a href="/contact.html" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold">Let's Talk</a>
        </div>
      </div>
    </header>
  `;
}

function setupMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    menu.classList.toggle('hidden');
  });
}

async function loadAndRenderFooter() {
  const footerMount = document.getElementById('site-footer');
  if (!footerMount) return;

  let settings = {
    site_name: 'Alex Morgan',
    tagline: 'Senior Full Stack Software Engineer',
    footer_text: 'Crafting robust digital experiences, scalable cloud infrastructure, and maintainable backend systems with precision engineering.',
    contact_email: 'alex.morgan@portfolio.com',
    contact_phone: '+1 (555) 234-5678',
    address: 'San Francisco, CA, USA',
    copyright_text: `© ${new Date().getFullYear()} Alex Morgan. All rights reserved.`,
    social_links: {}
  };

  try {
    const res = await apiFetch('/api/settings');
    if (res.success && res.data) {
      settings = { ...settings, ...res.data };
    }
  } catch (e) {
    console.warn('Using default footer settings:', e.message);
  }

  // Update header branding with settings if available
  const navName = document.getElementById('nav-site-name');
  if (navName && settings.site_name) navName.textContent = settings.site_name;
  const navTagline = document.getElementById('nav-tagline');
  if (navTagline && settings.tagline) navTagline.textContent = settings.tagline;
  const navLogoChar = document.getElementById('nav-logo-char');
  if (navLogoChar && settings.site_name) navLogoChar.textContent = settings.site_name.charAt(0);

  const social = settings.social_links || {};

  footerMount.innerHTML = `
    <footer class="bg-slate-950 border-t border-slate-800/80 pt-16 pb-12">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          
          <!-- Brand Column -->
          <div class="md:col-span-2 space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl overflow-hidden bg-slate-800 shadow-md shadow-indigo-600/30">
                <img src="/favicon.jpg" alt="Portfolio logo" class="w-full h-full object-cover">
              </div>
              <span class="font-bold text-xl text-white tracking-tight">${escapeHtml(settings.site_name)}</span>
            </div>
            <p class="text-sm text-slate-400 max-w-md leading-relaxed">
              ${escapeHtml(settings.footer_text)}
            </p>
            
            <!-- Social Media Links -->
            <div class="flex items-center gap-3 pt-2">
              ${social.github ? `<a href="${escapeHtml(social.github)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="GitHub"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg></a>` : ''}
              ${social.linkedin ? `<a href="${escapeHtml(social.linkedin)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="LinkedIn"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg></a>` : ''}
              ${social.twitter ? `<a href="${escapeHtml(social.twitter)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="Twitter"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>` : ''}
              ${social.whatsapp ? `<a href="${escapeHtml(social.whatsapp)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="WhatsApp"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg></a>` : ''}
            </div>
          </div>

          <!-- Quick Navigation -->
          <div>
            <h4 class="text-sm font-semibold text-white uppercase tracking-wider mb-4">Navigation</h4>
            <ul class="space-y-2.5 text-sm text-slate-400">
              <li><a href="/index.html" class="hover:text-indigo-400 transition-colors">Home</a></li>
              <li><a href="/services.html" class="hover:text-indigo-400 transition-colors">Engineering Services</a></li>
              <li><a href="/blog.html" class="hover:text-indigo-400 transition-colors">Technical Articles</a></li>
              <li><a href="/contact.html" class="hover:text-indigo-400 transition-colors">Contact & Inquiries</a></li>
              <li><a href="/admin/index.html" class="hover:text-indigo-400 transition-colors">Admin Dashboard</a></li>
            </ul>
          </div>

          <!-- Contact Details -->
          <div>
            <h4 class="text-sm font-semibold text-white uppercase tracking-wider mb-4">Contact Info</h4>
            <ul class="space-y-2.5 text-sm text-slate-400">
              <li class="flex items-center gap-2">
                <svg class="w-4 h-4 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                <a href="mailto:${escapeHtml(settings.contact_email)}" class="hover:text-white transition-colors truncate">${escapeHtml(settings.contact_email)}</a>
              </li>
              <li class="flex items-center gap-2">
                <svg class="w-4 h-4 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                <span>${escapeHtml(settings.contact_phone)}</span>
              </li>
              <li class="flex items-center gap-2">
                <svg class="w-4 h-4 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/></svg>
                <span>${escapeHtml(settings.address)}</span>
              </li>
            </ul>
          </div>

        </div>

        <!-- Copyright Bar -->
        <div class="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>${escapeHtml(settings.copyright_text)}</p>
          <div class="flex items-center gap-4">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              All Systems Operational
            </span>
            <a href="/admin/index.html" class="hover:text-slate-400 transition-colors">CMS Admin</a>
          </div>
        </div>

      </div>
    </footer>
  `;
}

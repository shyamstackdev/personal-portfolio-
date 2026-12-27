// Global Public Components (Header, Mobile Navigation & Footer)

document.addEventListener('DOMContentLoaded', async () => {
  ensureCookieGate();
  renderHeader();
  window.syncPortfolioThemeToggle?.();
  setupMobileMenu();
  await loadAndRenderFooter();
});

function ensureCookieGate() {
  if (!document.querySelector('link[href*="cookie-gate.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/css/cookie-gate.css';
    document.head.appendChild(link);
  }
  if (!window.openCookiePreferences && !document.querySelector('script[src*="cookie-gate.js"]')) {
    const script = document.createElement('script');
    script.src = '/js/cookie-gate.js';
    document.body.appendChild(script);
  }
}

function renderHeader() {
  const headerMount = document.getElementById('site-header');
  if (!headerMount) return;

  const currentPath = window.location.pathname;
  const isHome = currentPath === '/' || currentPath.endsWith('index.html');
  const isAbout = currentPath.endsWith('about.html');
  const isServices = currentPath.includes('services.html');
  const isArticles = currentPath.includes('/articles');
  const isContact = currentPath.includes('contact.html');
  const isProjects = currentPath.includes('projects.html');
  const isTestimonials = currentPath.includes('testimonials.html');
  const isAlbum = currentPath.includes('album.html');
  const isChat = currentPath.includes('/chat');
  const isNotFound = document.body.classList.contains('not-found-page');

  headerMount.innerHTML = `
    <header class="public-header sticky top-0 z-50 glass-nav transition-all duration-300">
      <a class="skip-link" href="#main-content">Skip to content</a>
      <div class="site-header-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-20">
          
          <!-- Brand Logo -->
          <a href="/index.html" class="site-brand flex items-center gap-3 group">
            ${isNotFound
              ? '<span class="site-brand-mark" aria-hidden="true">GB</span>'
              : '<div class="w-10 h-10 rounded-xl overflow-hidden bg-slate-800 shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform"><img id="nav-profile-photo" src="/favicon.jpg" alt="Ghanashyam Budhathoki" class="w-full h-full object-cover"></div>'}
            <div>
              <span id="nav-site-name" class="font-bold text-lg text-white tracking-tight group-hover:text-indigo-300 transition-colors">Ghanashyam Budhathoki</span>
              <p id="nav-tagline" class="text-xs text-slate-400 hidden sm:block">Full Stack Architect</p>
            </div>
          </a>

          <!-- Desktop Navigation Links -->
          <nav aria-label="Main navigation" class="primary-navigation hidden lg:flex items-center gap-1 bg-slate-900/60 p-1.5 rounded-full border border-slate-800">
            <a href="/index.html" ${isHome ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isHome ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Home
            </a>
            <a href="/about.html" ${isAbout ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isAbout ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              About
            </a>
            <a href="/services.html" ${isServices ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isServices ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Services
            </a>
            <a href="/projects.html" ${isProjects ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isProjects ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Projects
            </a>
            <a href="/album.html" ${isAlbum ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isAlbum ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Album
            </a>
            <a href="/testimonials.html" ${isTestimonials ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isTestimonials ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Testimonials
            </a>
            <a href="/articles" ${isArticles ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isArticles ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Articles
            </a>
            <a href="/chat" ${isChat ? 'aria-current="page"' : ''} class="px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-1.5 ${isChat ? 'bg-indigo-600 text-white shadow-sm' : 'text-indigo-400 hover:text-white hover:bg-slate-800/60'}">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              AI Chat
            </a>
            <a href="/contact.html" ${isContact ? 'aria-current="page"' : ''} class="px-5 py-2 rounded-full text-sm font-medium transition-colors ${isContact ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800/60'}">
              Contact
            </a>
          </nav>

          <!-- Desktop CTA -->
          <div class="hidden lg:flex items-center gap-3">
            <button type="button" data-theme-toggle class="theme-toggle" aria-label="Switch to dark mode" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.2A8.4 8.4 0 0 1 8.8 3.8 8.5 8.5 0 1 0 20.2 15.2Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 3v3m-1.5-1.5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
            <a id="header-contact-cta" href="/contact.html" class="header-contact inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 shadow-lg shadow-indigo-600/25 transition-all">
              Let's Talk
            </a>
          </div>

          <!-- Mobile Hamburger Toggle -->
          <div class="flex lg:hidden items-center gap-2">
            <button type="button" data-theme-toggle class="theme-toggle" aria-label="Switch to dark mode" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.2A8.4 8.4 0 0 1 8.8 3.8 8.5 8.5 0 1 0 20.2 15.2Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 3v3m-1.5-1.5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
            <button id="mobile-menu-btn" class="mobile-menu-toggle p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white focus:outline-none" aria-label="Open navigation" aria-expanded="false" aria-controls="mobile-menu">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
          </div>

        </div>
      </div>

      <!-- Mobile Dropdown Drawer -->
      <nav id="mobile-menu" aria-label="Mobile navigation" class="mobile-navigation hidden lg:hidden border-b border-slate-800 bg-slate-950/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-2">
        <a href="/index.html" ${isHome ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isHome ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Home</a>
        <a href="/about.html" ${isAbout ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isAbout ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">About</a>
        <a href="/services.html" ${isServices ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isServices ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Services</a>
        <a href="/projects.html" ${isProjects ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isProjects ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Projects</a>
        <a href="/album.html" ${isAlbum ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isAlbum ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Album</a>
        <a href="/testimonials.html" ${isTestimonials ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isTestimonials ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Testimonials</a>
        <a href="/articles" ${isArticles ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isArticles ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Articles</a>
        <a href="/chat" ${isChat ? 'aria-current="page"' : ''} class="flex items-center justify-between px-4 py-2.5 rounded-lg text-base font-medium ${isChat ? 'bg-indigo-600 text-white' : 'text-indigo-400 hover:bg-slate-900'}">
          <span class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            AI Assistant Chat
          </span>
          <span class="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">New</span>
        </a>
        <a href="/contact.html" ${isContact ? 'aria-current="page"' : ''} class="block px-4 py-2.5 rounded-lg text-base font-medium ${isContact ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900'}">Contact</a>
        <div class="pt-4 border-t border-slate-800 flex items-center justify-between">
          <a id="mobile-contact-cta" href="/contact.html" class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold">Let's Talk</a>
        </div>
      </div>
    </header>
  `;
}

function setupMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  const closeMenu = (returnFocus = false) => {
    menu.classList.add('hidden');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open navigation');
    if (returnFocus) btn.focus();
  };

  btn.addEventListener('click', () => {
    const isExpanded = btn.getAttribute('aria-expanded') === 'true';
    if (isExpanded) {
      closeMenu();
      return;
    }
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close navigation');
    menu.classList.remove('hidden');
    menu.querySelector('a:not(.hidden)')?.focus();
  });

  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      closeMenu(true);
    }
  });
}

async function loadAndRenderFooter() {
  const footerMount = document.getElementById('site-footer');
  const isNotFound = document.body.classList.contains('not-found-page');

  let settings = {
    site_name: 'Ghanashyam Budhathoki',
    tagline: 'Senior Full Stack Software Engineer',
    footer_text: 'Crafting robust digital experiences, scalable cloud infrastructure, and maintainable backend systems with precision engineering.',
    contact_email: 'ghanashyambudhathoki04@gmail.com',
    contact_phone: '+9779865438982',
    address: 'Dolakha,Nepal',
    copyright_text: `© ${new Date().getFullYear()} Ghanashyam Budhathoki. All rights reserved.`,
    social_links: {},
    navigation_links: [
      { label: 'Home', href: '/index.html', visible: true, order: 0 },
      { label: 'About', href: '/about.html', visible: true, order: 1 },
      { label: 'Now', href: '/now', visible: true, order: 2 },
      { label: 'Services', href: '/services.html', visible: true, order: 3 },
      { label: 'Projects', href: '/projects.html', visible: true, order: 4 },
      { label: 'Album', href: '/album.html', visible: true, order: 5 },
      { label: 'Testimonials', href: '/testimonials.html', visible: true, order: 6 },
      { label: 'Articles', href: '/articles', visible: true, order: 7 },
      { label: 'AI Chat', href: '/chat', visible: true, order: 8 },
      { label: 'Contact', href: '/contact.html', visible: true, order: 9 }
    ],
    footer_links: [
      { label: 'Home', href: '/index.html', visible: true, order: 0 },
      { label: 'About Me', href: '/about.html', visible: true, order: 1 },
      { label: 'Now', href: '/now', visible: true, order: 2 },
      { label: 'Engineering Services', href: '/services.html', visible: true, order: 3 },
      { label: 'Projects', href: '/projects.html', visible: true, order: 4 },
      { label: 'Album', href: '/album.html', visible: true, order: 5 },
      { label: 'Testimonials', href: '/testimonials.html', visible: true, order: 6 },
      { label: 'Technical Articles', href: '/articles', visible: true, order: 7 },
      { label: 'Contact & Inquiries', href: '/contact.html', visible: true, order: 8 },
      { label: 'Privacy Policy', href: '/privacy', visible: true, order: 9 },
      { label: 'Terms of Usage', href: '/terms', visible: true, order: 10 }
    ]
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
  const navPhoto = document.getElementById('nav-profile-photo');
  if (navPhoto) navPhoto.src = settings.logo_url || '/favicon.jpg';
  const navLogoChar = document.getElementById('nav-logo-char');
  if (navLogoChar && settings.site_name) navLogoChar.textContent = settings.site_name.charAt(0);
  applyConfiguredHeaderCta(settings.header_cta_text, settings.header_cta_url);
  const savedSocial = settings.social_links || {};
  const social = {
    facebook: savedSocial.facebook || 'https://www.facebook.com/share/1BqjbQhYCq/',
    instagram: savedSocial.instagram || 'https://www.instagram.com/ghanashyam.budhathoki_/',
    tiktok: savedSocial.tiktok || 'https://www.tiktok.com/@dev.shyam_',
    whatsapp: savedSocial.whatsapp || 'https://wa.me/9779865438982',
    x: savedSocial.x || savedSocial.twitter || 'https://x.com/ghanashyam_0'
  };
  const xProfile = String(social.x)
    .replace(/^https?:\/\/(?:www\.)?twitter\.com(?=\/|$)/i, 'https://x.com');

  applyConfiguredNavigation(settings.navigation_links);
  renderPortfolioAssistant(settings, { ...social, x: xProfile });
  if (!footerMount) return;

  footerMount.innerHTML = `
    <footer class="bg-slate-950 border-t border-slate-800/80 pt-16 pb-12">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          
          <!-- Brand Column -->
          <div class="md:col-span-2 space-y-4">
            <div class="flex items-center gap-3">
              ${isNotFound
                ? '<span class="site-footer-mark" aria-hidden="true">GB</span>'
                : `<div class="w-9 h-9 rounded-xl overflow-hidden bg-slate-800 shadow-md shadow-indigo-600/30"><img src="${escapeHtml(settings.logo_url || '/favicon.jpg')}" alt="${escapeHtml(settings.site_name)}" class="w-full h-full object-cover"></div>`}
              <span class="font-bold text-xl text-white tracking-tight">${escapeHtml(settings.site_name)}</span>
            </div>
            <p class="text-sm text-slate-400 max-w-md leading-relaxed">
              ${escapeHtml(settings.footer_text)}
            </p>
            
            <!-- Social Media Links -->
            <div class="footer-social-links flex items-center gap-3 pt-2">
              ${social.facebook ? `<a href="${escapeHtml(social.facebook)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="Facebook"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M13.4 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.2V13H10v8z"/></svg></a>` : ''}
              ${social.instagram ? `<a href="${escapeHtml(social.instagram)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="Instagram"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".5" fill="currentColor"/></svg></a>` : ''}
              ${social.tiktok ? `<a href="${escapeHtml(social.tiktok)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="TikTok"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12.5 2h3.2c.2 1.8 1.3 3.2 3.3 3.7v3.2a9.4 9.4 0 0 1-3.3-1.1v6.1a6.1 6.1 0 1 1-5.3-6v3.4a2.8 2.8 0 1 0 2 2.7V2z"/></svg></a>` : ''}
              ${xProfile ? `<a href="${escapeHtml(xProfile)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="X"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>` : ''}
              ${social.whatsapp ? `<a href="${escapeHtml(social.whatsapp)}" target="_blank" rel="noopener" class="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-700 transition-colors" aria-label="WhatsApp"><svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/></svg></a>` : ''}
            </div>
          </div>

          <!-- Quick Navigation -->
          <div>
            <h4 class="text-sm font-semibold text-white uppercase tracking-wider mb-4">Navigation</h4>
            <ul id="footer-navigation" class="space-y-2.5 text-sm text-slate-400"></ul>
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
          <div class="flex items-center gap-6 text-slate-400">
            <a href="/privacy" class="hover:text-indigo-400 transition-colors">Privacy Policy</a>
            <a href="/terms" class="hover:text-indigo-400 transition-colors">Terms of Usage</a>
          </div>
        </div>
      </div>
    </footer>
  `;
  renderConfiguredFooterLinks(settings.footer_links);
}

const CMS_INTERNAL_ROUTES = new Set([
  '/', '/index.html', '/about.html', '/services.html', '/projects.html', '/album.html',
  '/testimonials.html', '/articles', '/chat', '/contact.html', '/privacy', '/terms', '/now'
]);

function getConfiguredLinks(links) {
  if (!Array.isArray(links)) return [];
  return links
    .filter(link => link && link.visible !== false && typeof link.label === 'string'
      && CMS_INTERNAL_ROUTES.has(link.href))
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
}

function isCurrentCmsRoute(href) {
  const path = window.location.pathname;
  if (href === '/' || href === '/index.html') return path === '/' || path.endsWith('/index.html');
  if (href === '/articles') return path.startsWith('/articles');
  return path === href || path.endsWith(href);
}

function applyConfiguredNavigation(links) {
  const configured = getConfiguredLinks(links);
  if (!Array.isArray(links) || !links.some(link => link?.href === '/now')) {
    configured.push({ label: 'Now', href: '/now' });
  }
  if (!configured.length) return;
  const desktop = document.querySelector('.primary-navigation');
  const mobile = document.getElementById('mobile-menu');
  if (!desktop || !mobile) return;

  const renderLink = (link, isMobile) => {
    const anchor = document.createElement('a');
    anchor.href = link.href;
    anchor.className = isMobile
      ? 'block rounded-lg px-4 py-2.5 text-base font-medium text-slate-300 hover:bg-slate-900'
      : 'rounded-full px-5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white';
    if (link.href === '/chat') {
      anchor.classList.add('flex', 'items-center', 'gap-1.5', 'text-indigo-400');
      const indicator = document.createElement('span');
      indicator.className = 'h-2 w-2 rounded-full bg-emerald-400 animate-pulse';
      indicator.setAttribute('aria-hidden', 'true');
      anchor.append(indicator, document.createTextNode(link.label));
    } else {
      anchor.textContent = link.label;
    }
    if (isCurrentCmsRoute(link.href)) {
      anchor.setAttribute('aria-current', 'page');
      anchor.classList.add('bg-indigo-600', 'text-white');
    }
    return anchor;
  };

  desktop.replaceChildren(...configured.map(link => renderLink(link, false)));
  mobile.replaceChildren(...configured.map(link => renderLink(link, true)));
}

function applyConfiguredHeaderCta(label, href) {
  if (typeof label !== 'string' || !label.trim() || !CMS_INTERNAL_ROUTES.has(href)) return;
  ['header-contact-cta', 'mobile-contact-cta'].forEach(id => {
    const link = document.getElementById(id);
    if (!link) return;
    link.href = href;
    link.textContent = label.trim();
  });
}

function renderConfiguredFooterLinks(links) {
  const list = document.getElementById('footer-navigation');
  const configured = getConfiguredLinks(links).filter(link => link.href !== '/help');
  if (!list) return;
  if (!Array.isArray(links) || !links.some(link => link?.href === '/now')) {
    configured.push({ label: 'Now', href: '/now' });
  }
  list.replaceChildren(...configured.map(link => {
    const item = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = link.href;
    anchor.className = 'hover:text-indigo-400 transition-colors';
    anchor.textContent = link.label;
    item.appendChild(anchor);
    return item;
  }));
  const preferences = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'flex items-center gap-1.5 text-left transition-colors hover:text-indigo-400';
  button.innerHTML = '<span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span> Cookie Preferences';
  button.addEventListener('click', () => window.openCookiePreferences?.());
  preferences.appendChild(button);
  list.appendChild(preferences);
  const help = document.createElement('li');
  const helpLink = document.createElement('a');
  helpLink.href = '/help';
  helpLink.className = 'hover:text-indigo-400 transition-colors';
  helpLink.textContent = 'Website Help';
  help.appendChild(helpLink);
  list.appendChild(help);
  const aiGuide = document.createElement('li');
  const aiGuideLink = document.createElement('a');
  aiGuideLink.href = '/llms.txt';
  aiGuideLink.className = 'hover:text-indigo-400 transition-colors';
  aiGuideLink.textContent = 'AI Guide';
  aiGuide.appendChild(aiGuideLink);
  list.appendChild(aiGuide);
}

function renderPortfolioAssistant(settings, social) {
  if (document.getElementById('portfolio-assistant')) return;

  const widget = document.createElement('section');
  widget.id = 'portfolio-assistant';
  widget.className = 'portfolio-assistant';
  widget.setAttribute('aria-label', 'Portfolio assistant');
  widget.innerHTML = `
    <section id="portfolio-assistant-panel" class="portfolio-assistant-panel" aria-labelledby="portfolio-assistant-title" hidden>
      <header class="portfolio-assistant-header">
        <div>
          <p class="portfolio-assistant-eyebrow">PORTFOLIO GUIDE</p>
          <h2 id="portfolio-assistant-title">Ask about Ghanashyam</h2>
          <p class="portfolio-assistant-caption">A quick guide to this portfolio</p>
        </div>
        <div class="flex items-center gap-2 ml-auto">
          <a href="/chat" class="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 transition-all hover:bg-indigo-500/20" title="Open full AI Chat with history">
            Full Chat <span aria-hidden="true">&rarr;</span>
          </a>
          <button type="button" class="portfolio-assistant-close" aria-label="Close assistant">×</button>
        </div>
      </header>
      <div class="portfolio-assistant-messages" role="log" aria-live="polite" aria-relevant="additions">
        <div class="portfolio-assistant-message portfolio-assistant-message-bot">
          Hi! I can help you learn about Ghanashyam, his work, and what you can find on this website.
        </div>
      </div>
      <div class="portfolio-assistant-suggestions" aria-label="Suggested questions">
        <button type="button">Who is Ghanashyam?</button>
        <button type="button">What projects has he built?</button>
        <button type="button">How can I contact him?</button>
      </div>
      <form class="portfolio-assistant-form">
        <label class="portfolio-assistant-sr-only" for="portfolio-assistant-input">Ask a question about Ghanashyam or this website</label>
        <input id="portfolio-assistant-input" name="question" maxlength="500" autocomplete="off" placeholder="Ask me anything..." required>
        <button type="submit" aria-label="Send question">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-5 16-3-7-8-1Zm8 1 8-9"/></svg>
        </button>
      </form>
      <p id="portfolio-assistant-note" class="portfolio-assistant-note">Answers use portfolio knowledge and clearly cited external sources where available.</p>
    </section>
    <button type="button" class="portfolio-assistant-launcher" aria-expanded="false" aria-controls="portfolio-assistant-panel" aria-label="Open portfolio assistant">
      <svg class="portfolio-assistant-chat-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.7-.9L4 20l1.3-4.1a7.5 7.5 0 1 1 14.7-4.4Z"/><path d="M8 11.5h.01M12.5 11.5h.01M17 11.5h.01"/></svg>
      <span>Ask me</span>
    </button>
  `;
  document.body.appendChild(widget);

  const panel = widget.querySelector('#portfolio-assistant-panel');
  const launcher = widget.querySelector('.portfolio-assistant-launcher');
  const closeButton = widget.querySelector('.portfolio-assistant-close');
  const form = widget.querySelector('.portfolio-assistant-form');
  const input = widget.querySelector('#portfolio-assistant-input');
  const messages = widget.querySelector('.portfolio-assistant-messages');
  const suggestions = widget.querySelector('.portfolio-assistant-suggestions');
  const note = widget.querySelector('#portfolio-assistant-note');
  const conversationHistory = [];

  const appendMessage = (text, isUser = false, links = []) => {
    const message = document.createElement('div');
    message.className = `portfolio-assistant-message ${isUser ? 'portfolio-assistant-message-user' : 'portfolio-assistant-message-bot'}`;
    message.textContent = text;

    if (links.length) {
      const linkList = document.createElement('div');
      linkList.className = 'portfolio-assistant-links';
      links.forEach(({ label, href, external = false }) => {
        if (typeof href !== 'string' || (!href.startsWith('/') && !href.startsWith('mailto:') && !/^https?:\/\//i.test(href))) return;
        const link = document.createElement('a');
        link.textContent = label;
        link.href = href;
        if (external) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        linkList.appendChild(link);
      });
      message.appendChild(linkList);
    }

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
  };

  const safeSocialLinks = Object.entries(social).flatMap(([name, href]) => {
    try {
      const url = new URL(href);
      if (!['http:', 'https:'].includes(url.protocol)) return [];
      const labels = { x: 'X (@ghanashyam_0)', instagram: 'Instagram (@ghanashyam.budhathoki_)', tiktok: 'TikTok (@dev.shyam_)', facebook: 'Facebook', whatsapp: 'WhatsApp' };
      return [{ label: labels[name] || name, href: url.href, external: true }];
    } catch {
      return [];
    }
  });
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.contact_email || '')
    ? settings.contact_email
    : 'ghanashyambudhathoki04@gmail.com';
  const contactLinks = [
    { label: `Email ${email}`, href: `mailto:${email}` },
    ...safeSocialLinks,
    { label: 'Contact page', href: '/contact.html' }
  ];

  const answerQuestion = question => {
    const text = question.toLowerCase().replace(/[’']/g, '').trim();

    if (/\bwho\b.{0,35}\b(developed|created|built|made)\b|\b(developed|created|built|made)\s+(you|this bot|this website|this site|the assistant)\b|\b(developer|creator|author)\b.{0,25}\b(bot|you|assistant|website|site)\b|\bwho (are|is) (you|your creator)\b/.test(text)) {
      return {
        text: 'I was developed by Ghanashyam Budhathoki. You can contact him through email or any of his social media profiles:',
        links: contactLinks
      };
    }
    if (/\b(are you (an? )?(ai|bot|human)|what are you|what is this assistant|how do you work)\b/.test(text)) {
      return {
        text: 'I’m the built-in portfolio guide for Ghanashyam Budhathoki’s website. I use a curated set of portfolio facts and topic matching to point visitors to useful pages; I’m not a general-purpose AI model and I don’t have information beyond what is published here.',
        links: [{ label: 'About Ghanashyam', href: '/about.html' }, { label: 'Explore the portfolio', href: '/projects.html' }]
      };
    }
    if (/\b(hello|hi|hey|good morning|good afternoon)\b/.test(text)) {
      return {
        text: 'Hello! I’m the portfolio guide. I can tell you about Ghanashyam’s background, skills, featured projects, engineering services, writing, and how to get in touch. Try asking about Growlly, Recipe Mix, or FitSathi.'
      };
    }
    if (/\b(contact|email|reach|social|linkedin|instagram|facebook|whatsapp|tiktok|twitter|(^|\s)x($|\s)|phone)\b/.test(text)) {
      return {
        text: `You can contact Ghanashyam at ${email}, send a message through the contact page, or connect on social media:`,
        links: contactLinks
      };
    }
    if (/\b(recipe mix|recipes?|food coach|surprise me|himalayan|nepali food)\b/.test(text)) {
      return {
        text: 'Recipe Mix is a Flutter recipe-discovery app focused on helping people decide what to cook. It supports finding meals by cuisine, meal type, difficulty, and cooking time; highlights Nepali and Himalayan dishes; and includes personalized suggestions, Surprise Me, recently viewed recipes, and an AI Food Coach for ingredient-based inspiration. Its documented stack includes Dart, Flutter, Node.js, Firebase, and MySQL.',
        links: [{ label: 'View projects', href: '/projects.html' }, { label: 'Browse the album', href: '/album.html' }]
      };
    }
    if (/\b(fitsathi|gym|gym membership|fitness app|qr.?code payment)\b/.test(text)) {
      return {
        text: 'FitSathi is a fitness membership app designed around the member journey. Its features cover profiles, fitness goals, membership plans, trials, subscription renewals and upgrades, QR-code payments, digital receipts, and member connections. Its documented stack includes Flutter, Dart, Node.js, and MySQL.',
        links: [{ label: 'View projects', href: '/projects.html' }]
      };
    }
    if (/\b(growlly|goal|goals|personal growth|routine|milestone|habit)\b/.test(text)) {
      return {
        text: 'Growlly is a productivity and personal-growth product about turning intentions into action. It organizes the experience around goals for direction, milestones as checkpoints, routines for consistency, and progress reviews for reflection. The portfolio does not list a specific technology stack for Growlly.',
        links: [{ label: 'View projects', href: '/projects.html' }]
      };
    }
    if (/\b(project|portfolio|case stud|recipe|fitness|healthcare|what has he built)\b/.test(text)) {
      return {
        text: 'Featured case studies include Recipe Mix, a recipe-discovery app for cuisine, cooking-time, and ingredient-led ideas; Growlly, a goals and personal-growth product; and FitSathi, a fitness membership app covering plans, trials, payments, and member connections. The portfolio presents each case study through its problem, solution, impact, and architecture. Other explored product areas include healthcare consultations.',
        links: [{ label: 'View projects', href: '/projects.html' }, { label: 'Browse the album', href: '/album.html' }]
      };
    }
    if (/\b(cloud|devops|docker|kubernetes|aws|google cloud|terraform|infrastructure)\b/.test(text)) {
      return {
        text: 'The cloud and DevOps service focuses on cloud-native infrastructure and delivery: Docker and Kubernetes, infrastructure as code with Terraform, monitoring and alerting, cost optimization, load balancing, automated failover, and zero-downtime deployments. Use the contact page to discuss the scope and fit for a project.',
        links: [{ label: 'Engineering services', href: '/services.html' }, { label: 'Contact', href: '/contact.html' }]
      };
    }
    if (/\b(databases?|postgres|postgresql|mysql|queries|query|indexes|index|migration|performance tuning)\b/.test(text)) {
      return {
        text: 'Database architecture and performance work can include query-plan analysis with EXPLAIN ANALYZE, B-tree and GIN index optimization, schema design, connection pooling, read replication, partitioning, automated backups, and zero-downtime migrations. The portfolio highlights PostgreSQL and MySQL in different project contexts.',
        links: [{ label: 'Engineering services', href: '/services.html' }, { label: 'View projects', href: '/projects.html' }]
      };
    }
    if (/\b(api|apis|integration|microservice|webhook|oauth|jwt|graphql|stripe|paypal|crm)\b/.test(text)) {
      return {
        text: 'API engineering and systems integration work can include REST or GraphQL architecture, secure APIs and microservices, OAuth2/JWT/SSO, payment and SaaS integrations, webhook handling, Redis caching and queues, rate limiting, real-time sockets, and Swagger/OpenAPI documentation.',
        links: [{ label: 'Engineering services', href: '/services.html' }, { label: 'Contact', href: '/contact.html' }]
      };
    }
    if (/\b(security|secure|authentication|authorization|privacy|rate limit)\b/.test(text)) {
      return {
        text: 'Security is one of the areas Ghanashyam says he enjoys understanding across a product. The portfolio’s engineering topics include OAuth2, JWT and SSO, API rate limiting, webhook handling, and secure system design. For a specific security engagement, contact him to discuss the requirements and scope.',
        links: [{ label: 'Engineering services', href: '/services.html' }, { label: 'Contact', href: '/contact.html' }]
      };
    }
    if (/\b(experience|years|career|professional title|job title|role)\b/.test(text)) {
      return {
        text: 'The portfolio presents Ghanashyam as a full-stack software engineer and cloud architect, and describes his interests across frontend and backend development, APIs, databases, architecture, security, and product design. The current experience, project-delivery, and client-retention figures are managed on the homepage.',
        links: [{ label: 'Home', href: '/index.html' }, { label: 'Read the biography', href: '/about.html' }]
      };
    }
    if (/\b(service|hire|work together|freelanc|offer|available|availability|consult|web app|website development)\b/.test(text)) {
      const availability = settings.project_availability === false || settings.project_availability === 'false'
        ? 'The portfolio currently marks Ghanashyam as unavailable for new projects. You can still review the services or use the contact page for other inquiries.'
        : 'The portfolio currently lists Ghanashyam as available for new projects. His service areas include full-stack web applications, cloud and DevOps, API engineering and integrations, and database architecture and performance.';
      return { text: `${availability} A discovery conversation can help clarify requirements and fit.`, links: [{ label: 'Services', href: '/services.html' }, { label: 'Contact', href: '/contact.html' }] };
    }
    if (/\b(skill|technology|tech stack|programming language|tools|node|javascript|flutter|python|php|tailwind|dart)\b/.test(text)) {
      return {
        text: 'The portfolio’s skills section lists HTML, CSS, Tailwind CSS, JavaScript, Dart, Flutter, Python, PHP, and MySQL. Project and service work also discusses Node.js, Express, PostgreSQL, Firebase, REST and GraphQL APIs, Docker, Kubernetes, Terraform, Redis, and cloud platforms. The exact tools vary by project; for example, Recipe Mix documents Flutter, Dart, Node.js, Firebase, and MySQL.',
        links: [{ label: 'About Ghanashyam', href: '/about.html' }, { label: 'View projects', href: '/projects.html' }]
      };
    }
    if (/\b(background|who is|yourself|ghanashyam|budhathoki|person|personality)\b|\btell me about (him|ghanashyam|yourself|the developer)\b/.test(text)) {
      return {
        text: 'Ghanashyam Budhathoki describes himself as a programmer, writer, and builder. He is interested in the complete journey of making useful products: understanding a problem, shaping an idea, planning architecture, building and testing the software, deploying it, and improving the experience. His interests span frontend and backend development, databases, APIs, security, product design, writing, and entrepreneurship.',
        links: [{ label: 'Read the full biography', href: '/about.html' }, { label: 'Explore projects', href: '/projects.html' }]
      };
    }
    if (/\b(approach|process|how does he work|work style|philosophy|values|design|user experience|ux|accessibility|quality)\b/.test(text)) {
      return {
        text: 'His stated approach is product-minded and end-to-end: understand the people and problem, shape the idea, plan the system, build and test it, then deploy and refine it. He values clear interfaces, responsive behavior, maintainable architecture, security, and solving a real need. He sees design as part of the product rather than decoration, and describes consistency, curiosity, persistence, and learning from mistakes as important to his growth.',
        links: [{ label: 'Read the full biography', href: '/about.html' }, { label: 'Explore case studies', href: '/projects.html' }]
      };
    }
    if (/\b(write|writes|writer|writing|poetry|poem|creative|article|blog|posts?)\b/.test(text)) {
      return {
        text: 'Writing is another part of Ghanashyam’s creative identity. He says he enjoys creative and practical writing, including ideas, memories, experiences, reflections, poetry, product descriptions, and developer content. The Articles section is where published posts on the site can be explored.',
        links: [{ label: 'Browse articles', href: '/articles' }, { label: 'About Ghanashyam', href: '/about.html' }]
      };
    }
    if (/\btestimonials?\b|\b(review|feedback|client|recommendation)\b/.test(text)) {
      return {
        text: 'The Testimonials page presents feedback from collaborators and clients. Visitors can submit a testimonial, and submissions are reviewed before they appear publicly.',
        links: [{ label: 'Read testimonials', href: '/testimonials.html' }]
      };
    }
    if (/\b(album|photo|picture|image|gallery)\b/.test(text)) {
      return {
        text: 'The Album page is the portfolio’s photo gallery. The Projects page is better for product descriptions and case studies, including problem, solution, impact, and architecture.',
        links: [{ label: 'Open the album', href: '/album.html' }, { label: 'View project case studies', href: '/projects.html' }]
      };
    }
    if (/\b(website|navigate|page|find|where|section|what can you|what is on this site)\b/.test(text)) {
      return {
        text: 'This portfolio includes a home page, a full biography, project case studies, engineering services, an album, testimonials, articles, and a contact form. Project questions can cover Recipe Mix, Growlly, or FitSathi; service questions can cover web applications, cloud/DevOps, APIs, or database work.',
        links: [
          { label: 'Home', href: '/index.html' },
          { label: 'About', href: '/about.html' },
          { label: 'Projects', href: '/projects.html' },
          { label: 'Services', href: '/services.html' },
          { label: 'Articles', href: '/articles' },
          { label: 'Contact', href: '/contact.html' }
        ]
      };
    }
    return {
      text: 'I can help with information about Ghanashyam, his background and skills, projects, services, articles, testimonials, contact details, and the pages on this website. What would you like to know?',
      links: [{ label: 'About', href: '/about.html' }, { label: 'Contact', href: '/contact.html' }]
    };
  };

  const submitQuestion = question => {
    const cleanQuestion = question.trim();
    if (!cleanQuestion) return;
    appendMessage(cleanQuestion, true);
    conversationHistory.push({ role: 'user', content: cleanQuestion });
    const pending = document.createElement('div');
    pending.className = 'portfolio-assistant-message portfolio-assistant-message-bot';
    pending.textContent = 'Looking through the portfolio knowledge…';
    messages.appendChild(pending);
    messages.scrollTop = messages.scrollHeight;

    fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: cleanQuestion,
        history: conversationHistory.slice(-9, -1)
      })
    }).then(async response => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || `Assistant request failed (HTTP ${response.status}).`);
      if (!result.success || typeof result.data?.answer !== 'string') throw new Error('The assistant returned an invalid response.');
      const links = (result.data.sources || []).flatMap(source => {
        if (!source.url) return [];
        const label = source.sourceType === 'external' ? `Source: ${source.title}` : `Portfolio: ${source.title}`;
        return [{ label, href: source.url, external: true }];
      });
      pending.textContent = result.data.answer;
      if (links.length) {
        const linkList = document.createElement('div');
        linkList.className = 'portfolio-assistant-links';
        links.forEach(({ label, href }) => {
          try {
            const url = new URL(href);
            if (!['https:', 'http:'].includes(url.protocol)) return;
            const link = document.createElement('a');
            link.textContent = label;
            link.href = url.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            linkList.appendChild(link);
          } catch {
            return;
          }
        });
        if (linkList.childElementCount) pending.appendChild(linkList);
      }
      conversationHistory.push({ role: 'assistant', content: result.data.answer });
      if (conversationHistory.length > 10) conversationHistory.splice(0, conversationHistory.length - 10);
    }).catch(error => {
      console.warn('Portfolio assistant could not retrieve a response:', error.message);
      const answer = answerQuestion(cleanQuestion);
      pending.textContent = `I couldn't reach the knowledge service just now. Here's a quick portfolio guide answer instead: ${answer.text}`;
      if (answer.links?.length) {
        const linkList = document.createElement('div');
        linkList.className = 'portfolio-assistant-links';
        answer.links.forEach(({ label, href, external = false }) => {
          if (typeof href !== 'string' || (!href.startsWith('/') && !href.startsWith('mailto:') && !/^https?:\/\//i.test(href))) return;
          const link = document.createElement('a');
          link.textContent = label;
          link.href = href;
          if (external) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
          }
          linkList.appendChild(link);
        });
        pending.appendChild(linkList);
      }
      conversationHistory.push({ role: 'assistant', content: answer.text });
      if (conversationHistory.length > 10) conversationHistory.splice(0, conversationHistory.length - 10);
    }).finally(() => {
      messages.scrollTop = messages.scrollHeight;
    });
  };

  launcher.addEventListener('click', () => {
    window.location.href = '/chat';
  });
  closeButton.addEventListener('click', () => {
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-label', 'Open portfolio assistant');
    launcher.focus();
  });
  widget.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      panel.hidden = true;
      launcher.setAttribute('aria-expanded', 'false');
      launcher.setAttribute('aria-label', 'Open portfolio assistant');
      launcher.focus();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    submitQuestion(input.value);
    form.reset();
    input.focus();
  });
  suggestions.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    submitQuestion(button.textContent);
  });

  fetch('/api/ai/status').then(response => {
    if (!response.ok) throw new Error(`AI status check failed (HTTP ${response.status}).`);
    return response.json();
  }).then(result => {
    if (result.success && result.data?.available === false) {
      note.textContent = 'Portfolio knowledge guide active. Model-backed answers and external search are awaiting provider configuration.';
    }
  }).catch(error => {
    console.warn('Portfolio assistant status could not be checked:', error.message);
  });
}

// Public Homepage Logic

let homepageInitializationInProgress = false;
let homepageBannerUrls = [];
let homepageBannerIndex = 0;
let homepageBannerTimer = null;
let homepageBannerPaused = false;

document.addEventListener('DOMContentLoaded', initializeHomepage);

async function initializeHomepage() {
  if (homepageInitializationInProgress) return;
  homepageInitializationInProgress = true;

  try {
    await Promise.allSettled([
      loadHomepageContent(),
      loadAvailabilityStatus(),
      loadFeaturedServices(),
      loadFeaturedBlogs()
    ]);
  } finally {
    homepageInitializationInProgress = false;
  }
}

async function loadAvailabilityStatus() {
  try {
    const res = await apiFetch('/api/settings');
    if (!res.success || !res.data) return;
    const available = res.data.project_availability !== false && res.data.project_availability !== 0;
    const badge = document.getElementById('hero-badge');
    if (badge) badge.textContent = available ? 'Available for new projects' : 'Not currently accepting new projects';
    const dot = badge?.previousElementSibling;
    if (dot) {
      dot.classList.toggle('bg-emerald-400', available);
      dot.classList.toggle('bg-rose-400', !available);
      dot.classList.toggle('animate-ping', available);
    }
  } catch (err) {
    console.warn('Error loading availability status:', err.message);
  }
}

async function loadHomepageContent() {
  try {
    const res = await apiFetch('/api/settings/homepage');
    if (!res.success || !res.data) throw new Error('Homepage content could not be loaded.');
    const cms = res.data;

    const banner = document.getElementById('homepage-display-banner');
    const bannerSection = document.getElementById('homepage-display-banner-section');
    homepageBannerUrls = Array.isArray(cms.share_image_urls) && cms.share_image_urls.length
      ? cms.share_image_urls
      : (cms.share_image_url ? [cms.share_image_url] : []);
    if (homepageBannerUrls.length && banner && bannerSection) {
      setupHomepageBannerDismissal(bannerSection);
      setupHomepageBannerCarousel(banner, bannerSection);
      loadHomepageBannerImage(banner, homepageBannerUrls[0])
        .then(() => {
          bannerSection.classList.remove('hidden');
          document.body.classList.add('homepage-banner-open');
          document.getElementById('homepage-display-banner-close')?.focus();
          startHomepageBannerAutoplay();
        })
        .catch(err => {
          bannerSection.classList.add('hidden');
          console.warn('Error loading homepage banner:', err.message);
        });
    }

    // Hero Section
    if (cms.hero_badge) document.getElementById('hero-badge').textContent = cms.hero_badge;
    if (cms.hero_title) document.getElementById('hero-title').textContent = cms.hero_title;
    if (cms.hero_description) document.getElementById('hero-description').textContent = cms.hero_description;
    if (cms.hero_image) document.getElementById('hero-image').src = cms.hero_image;

    const pCta = document.getElementById('hero-primary-cta');
    if (pCta && cms.hero_primary_cta_text) {
      pCta.querySelector('span').textContent = cms.hero_primary_cta_text;
      if (cms.hero_primary_cta_url) pCta.href = cms.hero_primary_cta_url;
    }

    const sCta = document.getElementById('hero-secondary-cta');
    if (sCta && cms.hero_secondary_cta_text) {
      sCta.querySelector('span').textContent = cms.hero_secondary_cta_text;
      if (cms.hero_secondary_cta_url) sCta.href = cms.hero_secondary_cta_url;
    }

    // These homepage metrics are owned by the same CMS fields as the About page.
    const stats = [
      ['stat-experience', cms.about_experience_years],
      ['stat-projects', cms.about_projects_completed],
      ['stat-clients', cms.about_happy_clients]
    ];
    stats.forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element && typeof value === 'string' && value.trim()) element.textContent = value.trim();
    });

    // About Section
    if (cms.about_title) document.getElementById('about-title').textContent = cms.about_title;
    if (cms.about_description) renderAboutDescription(cms.about_description);
    if (cms.about_image) document.getElementById('about-image').src = cms.about_image;

    // Section Titles
    if (cms.services_section_title) document.getElementById('services-title').textContent = cms.services_section_title;
    if (cms.services_section_subtitle) document.getElementById('services-subtitle').textContent = cms.services_section_subtitle;
    if (cms.blog_section_title) document.getElementById('blog-section-title').textContent = cms.blog_section_title;
    if (cms.blog_section_subtitle) document.getElementById('blog-section-subtitle').textContent = cms.blog_section_subtitle;

    // Contact CTA
    if (cms.contact_cta_title) document.getElementById('contact-cta-title').textContent = cms.contact_cta_title;
    if (cms.contact_cta_description) document.getElementById('contact-cta-description').textContent = cms.contact_cta_description;
    const cCtaBtn = document.getElementById('contact-cta-btn');
    if (cCtaBtn && cms.contact_cta_btn_text) cCtaBtn.querySelector('span').textContent = cms.contact_cta_btn_text;
    if (cCtaBtn && cms.contact_cta_btn_url) cCtaBtn.href = cms.contact_cta_btn_url;

    return true;
  } catch (err) {
    console.warn('Error loading homepage content:', err.message);
    throw err;
  }
}

function setupHomepageBannerDismissal(bannerSection) {
  const closeButton = document.getElementById('homepage-display-banner-close');
  if (!closeButton || bannerSection.dataset.dismissalBound === 'true') return;

  const closeBanner = () => {
    bannerSection.classList.add('hidden');
    document.body.classList.remove('homepage-banner-open');
    stopHomepageBannerAutoplay();
  };

  bannerSection.dataset.dismissalBound = 'true';
  closeButton.addEventListener('click', closeBanner);
  document.getElementById('homepage-banner-previous')?.addEventListener('click', () => showHomepageBannerSlide(homepageBannerIndex - 1));
  document.getElementById('homepage-banner-next')?.addEventListener('click', () => showHomepageBannerSlide(homepageBannerIndex + 1));
  bannerSection.addEventListener('click', event => {
    if (event.target === bannerSection) closeBanner();
  });
  document.addEventListener('keydown', event => {
    if (bannerSection.classList.contains('hidden')) return;
    if (event.key === 'Escape') closeBanner();
    if (homepageBannerUrls.length > 1 && event.key === 'ArrowLeft') showHomepageBannerSlide(homepageBannerIndex - 1);
    if (homepageBannerUrls.length > 1 && event.key === 'ArrowRight') showHomepageBannerSlide(homepageBannerIndex + 1);
  });
}

function setupHomepageBannerCarousel(banner, bannerSection) {
  const hasMultipleImages = homepageBannerUrls.length > 1;
  const previousButton = document.getElementById('homepage-banner-previous');
  const nextButton = document.getElementById('homepage-banner-next');
  const indicators = document.getElementById('homepage-banner-indicators');
  previousButton?.classList.toggle('hidden', !hasMultipleImages);
  nextButton?.classList.toggle('hidden', !hasMultipleImages);
  indicators?.classList.toggle('hidden', !hasMultipleImages);
  if (hasMultipleImages && indicators) {
    indicators.replaceChildren(...homepageBannerUrls.map((_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'homepage-banner-indicator';
      button.setAttribute('aria-label', `Show banner image ${index + 1}`);
      button.addEventListener('click', () => showHomepageBannerSlide(index));
      return button;
    }));
  }
  updateHomepageBannerIndicators();

  let pointerStartX = null;
  banner.addEventListener('pointerdown', event => {
    pointerStartX = event.clientX;
  });
  banner.addEventListener('pointerup', event => {
    if (pointerStartX === null) return;
    const swipeDistance = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(swipeDistance) >= 40) {
      showHomepageBannerSlide(homepageBannerIndex + (swipeDistance < 0 ? 1 : -1));
    }
  });
  banner.addEventListener('pointercancel', () => {
    pointerStartX = null;
  });

  bannerSection.addEventListener('mouseenter', pauseHomepageBannerAutoplay);
  bannerSection.addEventListener('mouseleave', resumeHomepageBannerAutoplay);
}

function showHomepageBannerSlide(index) {
  if (!homepageBannerUrls.length) return;
  homepageBannerIndex = (index + homepageBannerUrls.length) % homepageBannerUrls.length;
  const banner = document.getElementById('homepage-display-banner');
  if (!banner) return;
  banner.alt = `Featured announcement ${homepageBannerIndex + 1} of ${homepageBannerUrls.length}`;
  loadHomepageBannerImage(banner, homepageBannerUrls[homepageBannerIndex]).catch(error => {
    console.warn('Error loading homepage banner:', error.message);
  });
  updateHomepageBannerIndicators();
}

function updateHomepageBannerIndicators() {
  document.querySelectorAll('.homepage-banner-indicator').forEach((indicator, index) => {
    indicator.classList.toggle('is-active', index === homepageBannerIndex);
    indicator.setAttribute('aria-current', index === homepageBannerIndex ? 'true' : 'false');
  });
}

function startHomepageBannerAutoplay() {
  stopHomepageBannerAutoplay();
  if (homepageBannerUrls.length < 2 || homepageBannerPaused
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  homepageBannerTimer = window.setInterval(() => showHomepageBannerSlide(homepageBannerIndex + 1), 5000);
}

function stopHomepageBannerAutoplay() {
  if (homepageBannerTimer !== null) {
    window.clearInterval(homepageBannerTimer);
    homepageBannerTimer = null;
  }
}

function pauseHomepageBannerAutoplay() {
  homepageBannerPaused = true;
  stopHomepageBannerAutoplay();
}

function resumeHomepageBannerAutoplay() {
  homepageBannerPaused = false;
  startHomepageBannerAutoplay();
}

function loadHomepageBannerImage(image, url) {
  return new Promise((resolve, reject) => {
    const handleLoad = () => {
      if (image.naturalWidth > 0) {
        image.classList.remove('hidden');
        resolve();
      } else {
        reject(new Error('The featured banner image is invalid.'));
      }
    };
    image.onload = handleLoad;
    image.onerror = () => {
      image.removeAttribute('src');
      reject(new Error('The featured banner image could not be displayed.'));
    };
    image.src = url;
    if (image.complete) handleLoad();
  });
}

function renderAboutDescription(description) {
  const preview = document.getElementById('about-description');
  if (!preview) return;
  preview.innerHTML = renderAboutBlocks(description, 3).slice(0, 2).join('');
  window.observeScrollReveal?.(preview);
}

async function loadFeaturedServices() {
  const container = document.getElementById('services-grid');
  if (!container) return;

  try {
    const res = await apiFetch('/api/services');
    if (!res.success || !res.data || res.data.length === 0) {
      container.innerHTML = `<div class="col-span-full py-8 text-center text-slate-500">No services configured yet.</div>`;
      return;
    }

    const services = res.data
      .filter(service => !isTestPlaceholderService(service))
      .slice(0, 4);

    container.innerHTML = services.map((s, index) => {
      const featuresList = (s.features || []).slice(0, 3).map(f => `
        <li class="flex items-center text-xs text-slate-400">
          <svg class="w-3.5 h-3.5 mr-2 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
          <span class="truncate">${escapeHtml(f)}</span>
        </li>
      `).join('');

      return `
        <article class="home-service-card group rounded-2xl bg-slate-900/60 border border-slate-800/90 flex flex-col justify-between" data-scroll-reveal style="--reveal-delay: ${index * 70}ms">
          <div class="space-y-4">
            <div class="w-12 h-12 rounded-xl bg-indigo-950 border border-indigo-700/30 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/></svg>
            </div>
            <h3 class="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">${escapeHtml(s.title)}</h3>
            <p class="text-sm text-slate-400 leading-relaxed line-clamp-3">${escapeHtml(s.short_description)}</p>
            ${featuresList ? `<ul class="pt-2 space-y-1.5 border-t border-slate-800/60">${featuresList}</ul>` : ''}
          </div>
          <div class="pt-6">
            <a href="${escapeHtml(s.cta_url || '/services.html')}" class="inline-flex items-center text-xs font-semibold text-indigo-400 hover:text-indigo-300 group-hover:translate-x-1 transition-all">
              <span>${escapeHtml(s.cta_text || 'Learn More')}</span>
              <svg class="w-3.5 h-3.5 ml-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
            </a>
          </div>
        </article>
      `;
    }).join('');
    window.observeScrollReveal?.(container);

  } catch (err) {
    container.innerHTML = `<div class="col-span-full py-8 text-center text-rose-400">Failed to load services.</div>`;
  }
}

function isTestPlaceholderService(service) {
  return [service.title, service.short_description, service.long_description]
    .every(value => String(value || '').trim().toLowerCase() === 'testing');
}

async function loadFeaturedBlogs() {
  const container = document.getElementById('featured-blogs-grid');
  if (!container) return;

  try {
    const res = await apiFetch('/api/blogs?limit=3');
    if (!res.success || !res.data || res.data.length === 0) {
      container.innerHTML = `<div class="col-span-full py-8 text-center text-slate-500">No articles published yet.</div>`;
      return;
    }

    container.innerHTML = res.data.map((b, index) => `
      <article class="group rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/5" data-scroll-reveal style="--reveal-delay: ${index * 70}ms">
        <div>
          <!-- Image -->
          <a href="/articles/${encodeURIComponent(b.slug)}" class="block relative aspect-video overflow-hidden bg-slate-800">
            <img src="${escapeHtml(b.featured_image || 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80')}" alt="${escapeHtml(b.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" decoding="async">
            ${b.is_pinned ? '<span class="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-400 text-slate-950">Pinned</span>' : ''}
            ${b.category_name ? `
              <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-950/80 backdrop-blur-md text-indigo-300 border border-indigo-500/30">
                ${escapeHtml(b.category_name)}
              </span>
            ` : ''}
          </a>

          <!-- Details -->
          <div class="p-6 space-y-3">
            <div class="flex items-center gap-3 text-xs text-slate-400 font-medium">
              <span>${formatDate(b.published_at || b.created_at)}</span>
              <span>•</span>
              <span class="flex items-center gap-1 text-slate-300">
                <svg class="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                ${b.view_count || 0} views
              </span>
              <span>•</span>
              <span class="flex items-center gap-1 text-slate-300">
                <svg class="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                ${b.comment_count || 0}
              </span>
            </div>

            <h3 class="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2">
              <a href="/articles/${encodeURIComponent(b.slug)}">${escapeHtml(b.title)}</a>
            </h3>

            <p class="text-sm text-slate-400 leading-relaxed line-clamp-2">
              ${escapeHtml(b.excerpt || '')}
            </p>
          </div>
        </div>

        <div class="px-6 pb-6 pt-2 border-t border-slate-800/60 flex items-center justify-between">
          <span class="text-xs text-slate-400 font-medium">By ${escapeHtml(b.author_name || 'Ghanashyam Budhathoki')}</span>
          <a href="/articles/${encodeURIComponent(b.slug)}" class="inline-flex items-center text-xs font-semibold text-indigo-400 hover:text-indigo-300">
            <span>Read Article</span>
            <svg class="w-3.5 h-3.5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
          </a>
        </div>
      </article>
    `).join('');
    window.observeScrollReveal?.(container);

  } catch (err) {
    container.innerHTML = `<div class="col-span-full py-8 text-center text-rose-400">Failed to load featured articles.</div>`;
  }
}

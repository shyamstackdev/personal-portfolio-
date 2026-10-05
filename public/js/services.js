// Public Services Page Logic

document.addEventListener('DOMContentLoaded', async () => {
  await loadAllServices();
});

async function loadAllServices() {
  const container = document.getElementById('services-container');
  if (!container) return;

  try {
    const res = await apiFetch('/api/services');
    if (!res.success || !res.data || res.data.length === 0) {
      container.innerHTML = `
        <div class="text-center py-16 bg-slate-900/40 rounded-3xl border border-slate-800">
          <p class="text-slate-400 text-lg">No active services currently listed. Please check back soon.</p>
        </div>
      `;
      return;
    }

    const services = res.data.filter(service => !isTestPlaceholderService(service));
    if (services.length === 0) {
      container.innerHTML = `
        <div class="text-center py-16 bg-slate-900/40 rounded-3xl border border-slate-800">
          <p class="text-slate-400 text-lg">No active services currently listed. Please check back soon.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = services.map((s, index) => {
      const isEven = index % 2 === 1;
      const isFirstService = index === 0;
      const imageHtml = `<img src="${escapeHtml(s.image || 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80')}" alt="${escapeHtml(s.title)}" loading="lazy" decoding="async">`;
      const featuresHtml = (s.features || []).map(f => `
        <li class="flex items-start gap-3">
          <div class="w-5 h-5 rounded-md bg-indigo-950 border border-indigo-700/50 flex items-center justify-center text-indigo-400 mt-0.5 flex-shrink-0">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
          </div>
          <span class="text-sm text-slate-300 font-medium">${escapeHtml(f)}</span>
        </li>
      `).join('');

      return `
        <article class="service-panel rounded-3xl bg-slate-900/50 border border-slate-800 p-8 lg:p-12" data-scroll-reveal style="--reveal-delay: ${Math.min(index, 5) * 70}ms">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            <!-- Left Info -->
            <div class="lg:col-span-7 space-y-6 ${isEven ? 'lg:order-2' : 'lg:order-1'}">
              <div class="service-index">
                Service ${String(index + 1).padStart(2, '0')}
              </div>

              <h2 class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                ${escapeHtml(s.title)}
              </h2>

              ${isFirstService ? `
                <div class="service-media mt-6 lg:hidden">
                  ${imageHtml}
                </div>
              ` : ''}

              <p class="text-base text-slate-300 font-medium leading-relaxed">
                ${escapeHtml(s.short_description)}
              </p>

              ${s.long_description ? `
                <p class="text-sm text-slate-400 leading-relaxed">
                  ${escapeHtml(s.long_description)}
                </p>
              ` : ''}

              <!-- Features Grid -->
              ${featuresHtml ? `
                <div class="pt-4 border-t border-slate-800/80">
                  <h4 class="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 mb-3">Key Deliverables</h4>
                  <ul class="service-feature-list grid grid-cols-1 sm:grid-cols-2 gap-3">
                    ${featuresHtml}
                  </ul>
                </div>
              ` : ''}

              <div class="pt-4">
                <a href="${escapeHtml(s.cta_url || '/contact.html')}" class="inline-flex items-center justify-center px-6 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/20 text-sm transition-all">
                  <span>${escapeHtml(s.cta_text || 'Get Started')}</span>
                  <svg class="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                </a>
              </div>

            </div>

            <!-- Right Image Banner -->
            <div class="lg:col-span-5 ${isFirstService ? 'hidden lg:block' : ''} ${isEven ? 'lg:order-1' : 'lg:order-2'}">
              <div class="service-media">
                ${imageHtml}
              </div>
            </div>

          </div>
        </article>
      `;
    }).join('');
    window.observeScrollReveal?.(container);

  } catch (err) {
    container.innerHTML = `
      <div class="text-center py-16 bg-slate-900/40 rounded-3xl border border-rose-900/50">
        <p class="text-rose-400 text-base">Failed to load services: ${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

function isTestPlaceholderService(service) {
  return [service.title, service.short_description, service.long_description]
    .every(value => String(value || '').trim().toLowerCase() === 'testing');
}

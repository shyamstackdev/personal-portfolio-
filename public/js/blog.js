// Public Blog Listing Logic

let currentPage = 1;
let currentCategory = '';
let currentSearch = '';
let searchTimeout = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Check URL params for category
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('category')) {
    currentCategory = urlParams.get('category');
  }
  if (urlParams.get('search')) {
    currentSearch = urlParams.get('search');
    const searchInput = document.getElementById('blog-search-input');
    if (searchInput) searchInput.value = currentSearch;
  }

  await loadCategories();
  await loadBlogs();
  setupSearchListener();
});

async function loadCategories() {
  const container = document.getElementById('category-pills');
  if (!container) return;

  try {
    const res = await apiFetch('/api/blogs/categories');
    if (!res.success || !res.data) return;

    const pillsHtml = res.data.map(cat => `
      <button 
        data-slug="${escapeHtml(cat.slug)}"
        aria-pressed="${currentCategory === cat.slug}"
        class="category-pill px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${currentCategory === cat.slug ? 'bg-indigo-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'}"
      >
        ${escapeHtml(cat.name)} (${cat.blog_count})
      </button>
    `).join('');

    container.innerHTML = `
      <button 
        data-slug=""
        aria-pressed="${!currentCategory}"
        class="category-pill px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${!currentCategory ? 'bg-indigo-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'}"
      >
        All Articles
      </button>
      ${pillsHtml}
    `;

    // Attach click events
    container.querySelectorAll('.category-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        currentCategory = btn.dataset.slug || '';
        currentPage = 1;
        updatePillsUI();
        loadBlogs();
      });
    });

  } catch (err) {
    console.warn('Failed to load categories:', err.message);
  }
}

function updatePillsUI() {
  const container = document.getElementById('category-pills');
  if (!container) return;

  container.querySelectorAll('.category-pill').forEach(btn => {
    const isSelected = btn.dataset.slug === currentCategory;
    btn.setAttribute('aria-pressed', String(isSelected));
    if (isSelected) {
      btn.className = 'category-pill px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors bg-indigo-600 text-white';
    } else {
      btn.className = 'category-pill px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800';
    }
  });

  const filterIndicator = document.getElementById('active-filter-indicator');
  const filterName = document.getElementById('filter-name');
  if (filterIndicator && filterName) {
    if (currentCategory || currentSearch) {
      filterIndicator.classList.remove('hidden');
      filterName.textContent = currentCategory || `Search: "${currentSearch}"`;
    } else {
      filterIndicator.classList.add('hidden');
    }
  }
}

function setupSearchListener() {
  const searchInput = document.getElementById('blog-search-input');
  if (!searchInput) return;

  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentSearch = e.target.value.trim();
      currentPage = 1;
      updatePillsUI();
      loadBlogs();
    }, 350);
  });

  const clearBtn = document.getElementById('clear-filter-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      currentCategory = '';
      currentSearch = '';
      if (searchInput) searchInput.value = '';
      currentPage = 1;
      updatePillsUI();
      loadBlogs();
    });
  }
}

async function loadBlogs() {
  const container = document.getElementById('blogs-grid');
  const pagination = document.getElementById('pagination-container');
  if (!container) return;

  container.innerHTML = `
    <div class="col-span-full py-16 text-center text-slate-400">
      <div class="spinner mb-3"></div>
      <p>Loading articles...</p>
    </div>
  `;

  try {
    const params = new URLSearchParams({
      page: currentPage,
      limit: 6
    });
    if (currentCategory) params.append('category', currentCategory);
    if (currentSearch) params.append('search', currentSearch);

    const res = await apiFetch(`/api/blogs?${params.toString()}`);
    if (!res.success || !res.data || res.data.length === 0) {
      container.innerHTML = `
        <div class="col-span-full py-20 text-center glass-panel rounded-3xl border border-slate-800 p-8 space-y-4">
          <div class="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mx-auto">
            <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"/></svg>
          </div>
          <h3 class="text-xl font-bold text-white">No articles found</h3>
          <p class="text-slate-400 text-sm max-w-sm mx-auto">Try clearing your search query or selecting a different category to view articles.</p>
        </div>
      `;
      if (pagination) pagination.innerHTML = '';
      return;
    }

    container.innerHTML = res.data.map((b, index) => `
      <article class="group rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/5" data-scroll-reveal style="--reveal-delay: ${index * 60}ms">
        <div>
          <!-- Thumbnail -->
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
              <span class="flex items-center gap-1 text-slate-300" title="Genuine Views">
                <svg class="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                ${b.view_count || 0} views
              </span>
              <span>•</span>
              <span class="flex items-center gap-1 text-slate-300" title="Approved Comments">
                <svg class="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                ${b.comment_count || 0}
              </span>
            </div>

            <h3 class="text-xl font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2">
              <a href="/articles/${encodeURIComponent(b.slug)}">${escapeHtml(b.title)}</a>
            </h3>

            <p class="text-sm text-slate-400 leading-relaxed line-clamp-3">
              ${escapeHtml(b.excerpt || '')}
            </p>
          </div>
        </div>

        <div class="px-6 pb-6 pt-3 border-t border-slate-800/60 flex items-center justify-between">
          <span class="text-xs text-slate-400 font-medium">By ${escapeHtml(b.author_name || 'Ghanashyam Budhathoki')}</span>
          <a href="/articles/${encodeURIComponent(b.slug)}" class="inline-flex items-center text-xs font-semibold text-indigo-400 hover:text-indigo-300">
            <span>Read Article</span>
            <svg class="w-3.5 h-3.5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
          </a>
        </div>
      </article>
    `).join('');

    window.observeScrollReveal?.(container);
    renderPagination(res.pagination);

  } catch (err) {
    container.innerHTML = `<div class="col-span-full py-16 text-center text-rose-400">Failed to load articles: ${escapeHtml(err.message)}</div>`;
  }
}

function renderPagination(pg) {
  const container = document.getElementById('pagination-container');
  if (!container || !pg || pg.totalPages <= 1) {
    if (container) container.innerHTML = '';
    return;
  }

  let html = '';

  // Prev Button
  html += `
    <button 
      class="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-800 ${pg.hasPrev ? 'text-slate-300 hover:text-white bg-slate-900' : 'text-slate-600 bg-slate-950 cursor-not-allowed'}"
      ${pg.hasPrev ? `onclick="goToPage(${pg.page - 1})"` : 'disabled'}
    >
      Previous
    </button>
  `;

  // Page Numbers
  for (let i = 1; i <= pg.totalPages; i++) {
    html += `
      <button 
        class="w-9 h-9 rounded-xl text-xs font-semibold border ${i === pg.page ? 'bg-indigo-600 text-white border-indigo-500 shadow-md' : 'text-slate-400 bg-slate-900 border-slate-800 hover:text-white'}"
        ${i === pg.page ? 'aria-current="page"' : ''}
        onclick="goToPage(${i})"
      >
        ${i}
      </button>
    `;
  }

  // Next Button
  html += `
    <button 
      class="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-800 ${pg.hasNext ? 'text-slate-300 hover:text-white bg-slate-900' : 'text-slate-600 bg-slate-950 cursor-not-allowed'}"
      ${pg.hasNext ? `onclick="goToPage(${pg.page + 1})"` : 'disabled'}
    >
      Next
    </button>
  `;

  container.innerHTML = html;
}

window.goToPage = (page) => {
  currentPage = page;
  window.scrollTo({ top: 200, behavior: 'smooth' });
  loadBlogs();
};

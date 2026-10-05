// Public Blog Detail Logic

let currentBlog = null;

document.addEventListener('DOMContentLoaded', async () => {
  const slug = getSlugFromUrl();
  if (!slug) {
    window.location.href = '/blog.html';
    return;
  }

  await loadBlogDetail(slug);
  await loadAuthorPhoto();
  setupSocialSharing();
  setupCommentForm();
});

function getSlugFromUrl() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('slug')) return urlParams.get('slug');

  const pathParts = window.location.pathname.split('/').filter(Boolean);
  if (pathParts[0] === 'articles' && pathParts[1]) {
    return pathParts[1];
  }
  return null;
}

async function loadBlogDetail(slug) {
  try {
    const res = await apiFetch(`/api/blogs/slug/${slug}`);
    if (!res.success || !res.data) {
      document.getElementById('blog-title').textContent = 'Article Not Found';
      document.getElementById('blog-content-body').innerHTML = `
        <div class="py-12 text-center text-slate-400">
          <p>The requested technical article could not be found or has been unpublished.</p>
          <a href="/articles" class="inline-block mt-4 text-indigo-400 font-semibold hover:underline">Return to all articles</a>
        </div>
      `;
      return;
    }

    currentBlog = res.data;
    renderBlogHeader(currentBlog);
    renderBlogContent(currentBlog);
    renderRelatedBlogs(currentBlog.related || []);

    // 1. Record genuine view in database (Anti-cheat duplicate protection handled on server)
    recordGenuineView(currentBlog.id);

    // 2. Fetch approved comments
    await loadComments(currentBlog.id);

  } catch (err) {
    document.getElementById('blog-title').textContent = 'Error Loading Article';
    document.getElementById('blog-content-body').innerHTML = `
      <div class="py-12 text-center text-rose-400">
        <p>Failed to load article: ${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

function renderBlogHeader(b) {
  document.title = b.seo_title || `${b.title} | Ghanashyam Budhathoki`;

  document.getElementById('blog-title').textContent = b.title;
  if (b.excerpt) {
    document.getElementById('blog-excerpt').textContent = b.excerpt;
  }

  if (b.category_name) {
    document.getElementById('blog-category').textContent = b.category_name;
  } else {
    document.getElementById('blog-category').remove();
  }

  const tagsContainer = document.getElementById('blog-tags');
  if (tagsContainer && Array.isArray(b.tags)) {
    tagsContainer.innerHTML = b.tags.map(t => `
      <span class="px-2.5 py-0.5 rounded-full text-xs font-mono bg-slate-900 text-slate-400 border border-slate-800">
        #${escapeHtml(t.name)}
      </span>
    `).join('');
  }

  document.getElementById('blog-author').textContent = b.author_name || 'Ghanashyam Budhathoki';
  document.getElementById('blog-date').textContent = formatDate(b.published_at || b.created_at);
  document.getElementById('blog-views-count').textContent = b.view_count || 0;
  document.getElementById('blog-comments-count').textContent = b.comment_count || 0;

  const featuredImage = document.getElementById('blog-featured-image');
  const featuredImageContainer = document.getElementById('blog-featured-image-container');
  if (b.featured_image && featuredImage && featuredImageContainer) {
    featuredImage.src = b.featured_image;
    featuredImage.alt = b.title || 'Article cover';
    featuredImageContainer.classList.remove('hidden');
  } else if (featuredImageContainer) {
    featuredImageContainer.classList.add('hidden');
  }
}

function renderBlogContent(b) {
  const container = document.getElementById('blog-content-body');
  const parsed = new DOMParser().parseFromString(String(b.content || ''), 'text/html');
  parsed.querySelectorAll('script, style').forEach(element => element.remove());
  parsed.querySelectorAll('br').forEach(element => element.replaceWith('\n'));
  parsed.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, div').forEach(element => {
    element.append(document.createTextNode('\n\n'));
  });

  const plainText = parsed.body.textContent
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const paragraphs = plainText
    .split(/\n\s*\n/)
    .filter(paragraph => paragraph.trim())
    .map(paragraph => paragraph.trim());
  const normalizeHeadline = value => value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

  if (paragraphs.length && normalizeHeadline(paragraphs[0]) === normalizeHeadline(b.title || '')) {
    paragraphs.shift();
  }

  container.innerHTML = paragraphs
    .map(paragraph => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

async function loadAuthorPhoto() {
  try {
    const response = await apiFetch('/api/settings');
    const photo = response.data?.logo_url;
    const image = document.getElementById('blog-author-photo');
    if (image && photo) image.src = photo;
  } catch (err) {
    console.warn('Using the default author photo:', err.message);
  }
}

// Genuine database view counter
async function recordGenuineView(blogId) {
  try {
    const res = await apiFetch(`/api/blogs/${blogId}/view`, { method: 'POST' });
    if (res.success && res.view_count !== undefined) {
      document.getElementById('blog-views-count').textContent = res.view_count;
    }
  } catch (err) {
    console.warn('View count recording notice:', err.message);
  }
}

// Social media sharing
function setupSocialSharing() {
  const slug = currentBlog?.slug || getSlugFromUrl();
  const url = slug
    ? new URL(`/articles/${encodeURIComponent(slug)}`, window.location.origin).href
    : new URL('/articles', window.location.origin).href;
  const title = currentBlog ? currentBlog.title : document.title;
  const shareText = `${title} | Ghanashyam Budhathoki`;

  document.getElementById('share-twitter-btn')?.addEventListener('click', () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`, '_blank', 'width=600,height=400');
  });

  document.getElementById('share-linkedin-btn')?.addEventListener('click', () => {
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'width=600,height=500');
  });

  document.getElementById('share-facebook-btn')?.addEventListener('click', () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'width=600,height=400');
  });

  document.getElementById('share-whatsapp-btn')?.addEventListener('click', () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + ' - ' + url)}`, '_blank');
  });

  document.getElementById('copy-link-btn')?.addEventListener('click', () => {
    navigator.clipboard.writeText(url)
      .then(() => showToast('Article link copied to clipboard!', 'success'))
      .catch(() => showToast('Unable to copy link.', 'error'));
  });
}

// Load public approved comments
async function loadComments(blogId) {
  const list = document.getElementById('public-comments-list');
  const countBadge = document.getElementById('comments-header-badge');
  const counterMeta = document.getElementById('blog-comments-count');

  try {
    const res = await apiFetch(`/api/blogs/${blogId}/comments`);
    if (!res.success || !res.data) return;

    const comments = res.data;
    if (countBadge) countBadge.textContent = comments.length;
    if (counterMeta) counterMeta.textContent = comments.length;

    if (comments.length === 0) {
      list.innerHTML = `
        <div class="p-6 rounded-2xl bg-slate-900/30 border border-slate-800 text-center text-slate-500 text-sm">
          No comments yet. Be the first to share your perspective!
        </div>
      `;
      return;
    }

    list.innerHTML = comments.map(c => `
      <div class="p-5 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-2">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-full bg-indigo-950 border border-indigo-700/40 flex items-center justify-center text-xs font-bold text-indigo-300">
              ${escapeHtml(c.author_name.charAt(0).toUpperCase())}
            </div>
            <span class="text-sm font-semibold text-white">${escapeHtml(c.author_name)}</span>
          </div>
          <span class="text-xs text-slate-500 font-mono">${formatDate(c.created_at)}</span>
        </div>
        <p class="text-sm text-slate-300 pl-10 leading-relaxed">${escapeHtml(c.comment_text)}</p>
      </div>
    `).join('');

  } catch (err) {
    list.innerHTML = `<p class="text-xs text-rose-400">Failed to load comments.</p>`;
  }
}

// Comment form submission
function setupCommentForm() {
  const form = document.getElementById('comment-form');
  const alertBox = document.getElementById('comment-alert');
  const submitBtn = document.getElementById('comment-submit-btn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentBlog) return;

    const name = document.getElementById('comment-author-name').value.trim();
    const email = document.getElementById('comment-author-email').value.trim();
    const comment = document.getElementById('comment-text-input').value.trim();

    if (!name || !email || !comment) {
      showAlert(alertBox, 'Please complete all required fields.', 'error');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner mr-2"></span> Submitting...`;

    try {
      const res = await apiFetch(`/api/blogs/${currentBlog.id}/comments`, {
        method: 'POST',
        body: {
          author_name: name,
          author_email: email,
          comment_text: comment
        }
      });

      showAlert(alertBox, res.message || 'Thank you! Your comment has been submitted for moderation.', 'success');
      form.reset();
      showToast('Comment submitted for admin moderation.', 'success');

    } catch (err) {
      showAlert(alertBox, err.message, 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Submit Comment</span>`;
    }
  });
}

function showAlert(el, msg, type) {
  if (!el) return;
  el.className = `p-4 rounded-xl text-sm font-medium ${type === 'success' ? 'bg-emerald-950/80 border border-emerald-700/50 text-emerald-200' : 'bg-rose-950/80 border border-rose-700/50 text-rose-200'}`;
  el.textContent = msg;
  el.classList.remove('hidden');
}

function renderRelatedBlogs(related) {
  const container = document.getElementById('related-blogs-grid');
  if (!container || related.length === 0) {
    const parentSection = container?.parentElement;
    if (parentSection) parentSection.classList.add('hidden');
    return;
  }

  container.innerHTML = related.map(b => `
    <article class="group rounded-2xl bg-slate-900/40 border border-slate-800 overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-all">
      <a href="/articles/${encodeURIComponent(b.slug)}" class="block aspect-video overflow-hidden bg-slate-800">
        <img src="${escapeHtml(b.featured_image || 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80')}" alt="${escapeHtml(b.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" decoding="async">
      </a>
      <div class="p-4 space-y-2">
        <div class="text-xs text-slate-400 font-mono">${formatDate(b.published_at)}</div>
        <h4 class="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-2">
          <a href="/articles/${encodeURIComponent(b.slug)}">${escapeHtml(b.title)}</a>
        </h4>
      </div>
    </article>
  `).join('');
}

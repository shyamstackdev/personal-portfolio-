// Admin Legal Pages CMS (Privacy Policy & Terms of Usage)

let activeSlug = 'privacy-policy';
let cachedPages = {};

document.addEventListener('DOMContentLoaded', async () => {
  setupTabs();
  setupToolbar();
  setupPreviewMode();
  setupForm();

  // Check URL hash for direct tab navigation
  if (window.location.hash === '#terms' || window.location.hash === '#terms-of-use') {
    switchTab('terms-of-use');
  } else {
    await loadLegalPage('privacy-policy');
  }
});

function setupTabs() {
  const tabPrivacy = document.getElementById('tab-privacy');
  const tabTerms = document.getElementById('tab-terms');

  tabPrivacy?.addEventListener('click', () => switchTab('privacy-policy'));
  tabTerms?.addEventListener('click', () => switchTab('terms-of-use'));
}

async function switchTab(slug) {
  activeSlug = slug;

  const tabPrivacy = document.getElementById('tab-privacy');
  const tabTerms = document.getElementById('tab-terms');
  const liveLink = document.getElementById('live-page-link');
  const slugLabel = document.getElementById('legal-slug-label');

  if (slug === 'privacy-policy') {
    tabPrivacy?.classList.add('active', 'text-white');
    tabPrivacy?.classList.remove('text-slate-400');
    tabTerms?.classList.remove('active', 'text-white');
    tabTerms?.classList.add('text-slate-400');
    if (liveLink) liveLink.href = '/privacy';
    if (slugLabel) slugLabel.textContent = 'privacy-policy';
    window.location.hash = '#privacy';
  } else {
    tabTerms?.classList.add('active', 'text-white');
    tabTerms?.classList.remove('text-slate-400');
    tabPrivacy?.classList.remove('active', 'text-white');
    tabPrivacy?.classList.add('text-slate-400');
    if (liveLink) liveLink.href = '/terms';
    if (slugLabel) slugLabel.textContent = 'terms-of-use';
    window.location.hash = '#terms';
  }

  // Switch back to edit view
  setEditorMode('edit');
  await loadLegalPage(slug);
}

async function loadLegalPage(slug) {
  try {
    const res = await adminFetch(`/api/admin/legal/${slug}`);
    if (res.success && res.data) {
      const page = res.data;
      cachedPages[slug] = page;

      setVal('legal-title-input', page.title);
      setVal('legal-meta-title-input', page.meta_title);
      setVal('legal-summary-input', page.summary);
      setVal('legal-content-input', page.content);
      setVal('legal-meta-desc-input', page.meta_description);

      const updatedByEl = document.getElementById('legal-updated-by');
      if (updatedByEl) updatedByEl.textContent = page.last_updated_by || 'admin';

      const updatedAtEl = document.getElementById('legal-updated-at');
      if (updatedAtEl && page.updated_at) {
        const d = new Date(page.updated_at);
        updatedAtEl.textContent = d.toLocaleString();
      }
    }
  } catch (err) {
    showAdminToast(`Could not load page: ${err.message}`, 'error');
  }
}

function setupForm() {
  const saveBtn = document.getElementById('save-legal-btn');
  const form = document.getElementById('legal-form');

  saveBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    submitLegalForm();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitLegalForm();
  });
}

async function submitLegalForm() {
  const saveBtn = document.getElementById('save-legal-btn');
  const btnText = document.getElementById('save-btn-text');

  const title = document.getElementById('legal-title-input')?.value?.trim();
  const meta_title = document.getElementById('legal-meta-title-input')?.value?.trim();
  const summary = document.getElementById('legal-summary-input')?.value?.trim();
  const content = document.getElementById('legal-content-input')?.value?.trim();
  const meta_description = document.getElementById('legal-meta-desc-input')?.value?.trim();

  if (!title) {
    showAdminToast('Document title is required.', 'error');
    document.getElementById('legal-title-input')?.focus();
    return;
  }
  if (!content) {
    showAdminToast('Document content is required.', 'error');
    document.getElementById('legal-content-input')?.focus();
    return;
  }

  const payload = {
    title,
    meta_title: meta_title || `${title} | Ghanashyam Budhathoki`,
    summary: summary || '',
    content,
    meta_description: meta_description || summary || ''
  };

  try {
    if (saveBtn) saveBtn.disabled = true;
    if (btnText) btnText.textContent = 'Saving...';

    const res = await adminFetch(`/api/admin/legal/${activeSlug}`, {
      method: 'PUT',
      body: payload
    });

    if (res.success && res.data) {
      showAdminToast(`${payload.title} saved and published successfully!`, 'success');
      cachedPages[activeSlug] = res.data;

      const updatedByEl = document.getElementById('legal-updated-by');
      if (updatedByEl) updatedByEl.textContent = res.data.last_updated_by || 'admin';

      const updatedAtEl = document.getElementById('legal-updated-at');
      if (updatedAtEl && res.data.updated_at) {
        const d = new Date(res.data.updated_at);
        updatedAtEl.textContent = d.toLocaleString();
      }
    }
  } catch (err) {
    showAdminToast(`Failed to save legal page: ${err.message}`, 'error');
  } finally {
    if (saveBtn) saveBtn.disabled = false;
    if (btnText) btnText.textContent = 'Save Changes';
  }
}

function setupPreviewMode() {
  const editBtn = document.getElementById('mode-edit-btn');
  const previewBtn = document.getElementById('mode-preview-btn');

  editBtn?.addEventListener('click', () => setEditorMode('edit'));
  previewBtn?.addEventListener('click', () => setEditorMode('preview'));
}

function setEditorMode(mode) {
  const editBtn = document.getElementById('mode-edit-btn');
  const previewBtn = document.getElementById('mode-preview-btn');
  const editorContainer = document.getElementById('editor-container');
  const previewContainer = document.getElementById('preview-container');
  const textarea = document.getElementById('legal-content-input');

  if (mode === 'preview') {
    previewContainer.innerHTML = textarea.value || '<p class="text-slate-500 italic">No content to preview.</p>';
    editorContainer.classList.add('hidden');
    previewContainer.classList.remove('hidden');

    previewBtn.classList.add('bg-indigo-600', 'text-white');
    previewBtn.classList.remove('text-slate-400');
    editBtn.classList.remove('bg-indigo-600', 'text-white');
    editBtn.classList.add('text-slate-400');
  } else {
    previewContainer.classList.add('hidden');
    editorContainer.classList.remove('hidden');

    editBtn.classList.add('bg-indigo-600', 'text-white');
    editBtn.classList.remove('text-slate-400');
    previewBtn.classList.remove('bg-indigo-600', 'text-white');
    previewBtn.classList.add('text-slate-400');
  }
}

function setupToolbar() {
  const toolbar = document.getElementById('editor-toolbar');
  const textarea = document.getElementById('legal-content-input');
  if (!toolbar || !textarea) return;

  toolbar.querySelectorAll('button[data-tag]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tag = btn.getAttribute('data-tag');
      insertTag(textarea, tag);
    });
  });
}

function insertTag(textarea, tag) {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.substring(start, end);

  let openTag = `<${tag}>`;
  let closeTag = `</${tag}>`;
  let insert = '';

  if (tag === 'ul') {
    openTag = '<ul>\n  <li>';
    closeTag = '</li>\n</ul>';
    insert = selected ? `${openTag}${selected}${closeTag}` : `${openTag}List item 1${closeTag}`;
  } else if (tag === 'h2') {
    insert = selected ? `<h2>${selected}</h2>\n` : `<h2>New Section Heading</h2>\n`;
  } else if (tag === 'h3') {
    insert = selected ? `<h3>${selected}</h3>\n` : `<h3>Subheading</h3>\n`;
  } else if (tag === 'p') {
    insert = selected ? `<p>${selected}</p>\n` : `<p>Enter paragraph text here.</p>\n`;
  } else {
    insert = `${openTag}${selected || 'text'}${closeTag}`;
  }

  textarea.setRangeText(insert, start, end, 'select');
  textarea.focus();
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el && val !== undefined && val !== null) {
    el.value = val;
  }
}

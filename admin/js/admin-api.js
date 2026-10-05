// Admin API Client & Utilities

async function adminFetch(endpoint, options = {}) {
  const token = localStorage.getItem('admin_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    config.body = JSON.stringify(options.body);
  }

  // If FormData (file upload), remove Content-Type to let browser set boundary
  if (options.body instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  try {
    const response = await fetch(endpoint, config);
    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      if (!window.location.pathname.includes('login.html')) {
        window.location.href = '/admin/login.html';
      }
      throw new Error('Unauthorized. Please log in.');
    }

    if (!response.ok) {
      throw new Error(data.message || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (err) {
    console.error(`Admin API Error on [${endpoint}]:`, err.message);
    throw err;
  }
}

// Upload file helper
async function uploadAdminFile(file) {
  const formData = new FormData();
  formData.append('image', file);

  const res = await adminFetch('/api/upload', {
    method: 'POST',
    body: formData
  });

  return res.url;
}

async function uploadAdminFileInChunks(file, onProgress = () => {}) {
  const maxFileSize = 25 * 1024 * 1024;
  const chunkSize = 4 * 1024 * 1024;
  if (file.size > maxFileSize) {
    throw new Error('Image exceeds the 25 MB upload limit.');
  }

  const uploadId = crypto.randomUUID();
  const totalChunks = Math.ceil(file.size / chunkSize);
  let result;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
    const start = chunkIndex * chunkSize;
    const chunk = file.slice(start, Math.min(start + chunkSize, file.size), file.type);
    const formData = new FormData();
    formData.append('chunk', chunk, file.name);
    formData.append('uploadId', uploadId);
    formData.append('chunkIndex', String(chunkIndex));
    formData.append('totalChunks', String(totalChunks));
    formData.append('fileName', file.name);
    formData.append('fileSize', String(file.size));

    result = await adminFetch('/api/upload/chunk', {
      method: 'POST',
      body: formData
    });
    onProgress(Math.round(((chunkIndex + 1) / totalChunks) * 100));
  }

  if (!result?.complete || !result.url) {
    throw new Error('Image upload did not complete.');
  }
  return result.url;
}

// Toast notification helper
function showAdminToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('admin-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'admin-toast-container';
    container.className = 'fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-start gap-3 p-4 rounded-xl text-sm font-medium shadow-2xl transition-all duration-300 transform translate-x-full ${
    type === 'success' ? 'bg-emerald-900/90 text-emerald-200 border border-emerald-700' :
    type === 'error' ? 'bg-rose-900/90 text-rose-200 border border-rose-700' :
    'bg-slate-900/90 text-slate-200 border border-slate-700'
  }`;

  toast.innerHTML = `
    <div class="flex-1">${escapeHtml(message)}</div>
    <button class="text-slate-400 hover:text-white" onclick="this.parentElement.remove()">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>
  `;

  container.appendChild(toast);
  requestAnimationFrame(() => {
    toast.classList.remove('translate-x-full');
  });

  setTimeout(() => {
    toast.classList.add('translate-x-full');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Confirmation modal helper
function showConfirmModal({ title, message, confirmText = 'Delete', onConfirm }) {
  const existing = document.getElementById('global-confirm-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'global-confirm-modal';
  modal.className = 'fixed inset-0 z-[999] flex items-center justify-center p-4 modal-backdrop';

  modal.innerHTML = `
    <div class="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 modal-content shadow-2xl">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-rose-950 border border-rose-800 flex items-center justify-center text-rose-400 flex-shrink-0">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
        </div>
        <div>
          <h3 class="text-lg font-bold text-white">${escapeHtml(title)}</h3>
          <p class="text-xs text-slate-400 mt-0.5">Please confirm this action.</p>
        </div>
      </div>
      <p class="text-sm text-slate-300 leading-relaxed">${escapeHtml(message)}</p>
      <div class="flex items-center justify-end gap-3 pt-2">
        <button id="modal-cancel-btn" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors">
          Cancel
        </button>
        <button id="modal-confirm-btn" class="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-600/20 transition-colors">
          ${escapeHtml(confirmText)}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector('#modal-cancel-btn').addEventListener('click', () => modal.remove());
  modal.querySelector('#modal-confirm-btn').addEventListener('click', async () => {
    modal.remove();
    if (onConfirm) await onConfirm();
  });
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

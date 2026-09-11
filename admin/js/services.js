// Admin Services Management Logic

document.addEventListener('DOMContentLoaded', async () => {
  await loadAdminServices();
  setupEventListeners();

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('action') === 'new') {
    openServiceModal();
  }
});

async function loadAdminServices() {
  const tbody = document.getElementById('admin-services-tbody');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-slate-400"><span class="spinner mr-2"></span> Loading services...</td></tr>`;

  try {
    const res = await adminFetch('/api/admin/services');
    if (!res.success || !res.data || res.data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-slate-500 text-sm">No services configured yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = res.data.map(s => `
      <tr class="hover:bg-slate-800/30 transition-colors">
        <!-- Order -->
        <td class="px-6 py-4 font-mono text-xs font-bold text-slate-400">
          #${s.display_order || 0}
        </td>

        <!-- Service Info -->
        <td class="px-6 py-4">
          <div class="font-bold text-white text-sm">${escapeHtml(s.title)}</div>
          <div class="text-xs text-slate-400 line-clamp-1">${escapeHtml(s.short_description)}</div>
        </td>

        <!-- Features Count -->
        <td class="px-6 py-4 text-xs font-mono text-slate-400">
          ${(s.features || []).length} deliverables
        </td>

        <!-- CTA Text & Link -->
        <td class="px-6 py-4 text-xs">
          <div class="font-semibold text-slate-200">${escapeHtml(s.cta_text || 'Get Started')}</div>
          <div class="font-mono text-slate-500 text-[11px]">${escapeHtml(s.cta_url || '/contact.html')}</div>
        </td>

        <!-- Active Status -->
        <td class="px-6 py-4">
          <button onclick="toggleServiceActive(${s.id})" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${s.is_active ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60' : 'bg-slate-800 text-slate-400 border border-slate-700'}" title="Click to toggle status">
            <span class="w-1.5 h-1.5 rounded-full ${s.is_active ? 'bg-emerald-400' : 'bg-slate-500'}"></span>
            ${s.is_active ? 'Active' : 'Hidden'}
          </button>
        </td>

        <!-- Actions -->
        <td class="px-6 py-4 text-right">
          <div class="flex items-center justify-end gap-2">
            <button onclick="openServiceModal(${s.id})" class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-slate-800" title="Edit Service">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <button onclick="confirmDeleteService(${s.id}, '${escapeHtml(s.title.replace(/'/g, "\\'"))}')" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800" title="Delete Service">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-rose-400">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function setupEventListeners() {
  document.getElementById('open-create-service-btn')?.addEventListener('click', () => openServiceModal());
  document.getElementById('close-service-modal-btn')?.addEventListener('click', closeServiceModal);
  document.getElementById('cancel-service-btn')?.addEventListener('click', closeServiceModal);

  // File Upload
  const fileInput = document.getElementById('service-file-upload');
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      showAdminToast('Uploading service image...', 'info');
      const url = await uploadAdminFile(file);
      document.getElementById('service-input-image').value = url;
      showAdminToast('Image uploaded successfully!', 'success');
    } catch (err) {
      showAdminToast(`Upload failed: ${err.message}`, 'error');
    }
  });

  const form = document.getElementById('service-editor-form');
  form?.addEventListener('submit', handleServiceSave);
}

async function openServiceModal(serviceId = null) {
  const modal = document.getElementById('service-editor-modal');
  const heading = document.getElementById('modal-service-heading');
  const form = document.getElementById('service-editor-form');
  if (!modal || !form) return;

  form.reset();

  if (serviceId) {
    heading.textContent = 'Edit Service';
    document.getElementById('edit-service-id').value = serviceId;

    try {
      const res = await adminFetch(`/api/admin/services/${serviceId}`);
      if (res.success && res.data) {
        const s = res.data;
        document.getElementById('service-input-title').value = s.title || '';
        document.getElementById('service-input-short-desc').value = s.short_description || '';
        document.getElementById('service-input-long-desc').value = s.long_description || '';
        document.getElementById('service-input-image').value = s.image || '';
        document.getElementById('service-input-features').value = (s.features || []).join('\n');
        document.getElementById('service-input-cta-text').value = s.cta_text || 'Get Started';
        document.getElementById('service-input-cta-url').value = s.cta_url || '/contact.html';
        document.getElementById('service-input-order').value = s.display_order || 0;
        document.getElementById('service-input-active').checked = Boolean(s.is_active);
      }
    } catch (err) {
      showAdminToast(`Error loading service: ${err.message}`, 'error');
      return;
    }
  } else {
    heading.textContent = 'Add New Service';
    document.getElementById('edit-service-id').value = '';
    document.getElementById('service-input-order').value = 0;
    document.getElementById('service-input-active').checked = true;
  }

  modal.classList.remove('hidden');
}

function closeServiceModal() {
  document.getElementById('service-editor-modal')?.classList.add('hidden');
}

async function handleServiceSave(e) {
  e.preventDefault();

  const id = document.getElementById('edit-service-id').value;
  const title = document.getElementById('service-input-title').value.trim();
  const short_description = document.getElementById('service-input-short-desc').value.trim();
  const long_description = document.getElementById('service-input-long-desc').value.trim();
  const image = document.getElementById('service-input-image').value.trim();
  const featuresText = document.getElementById('service-input-features').value;
  const cta_text = document.getElementById('service-input-cta-text').value.trim();
  const cta_url = document.getElementById('service-input-cta-url').value.trim();
  const display_order = parseInt(document.getElementById('service-input-order').value, 10) || 0;
  const is_active = document.getElementById('service-input-active').checked;

  const features = featuresText.split('\n').map(f => f.trim()).filter(Boolean);

  const payload = {
    title,
    short_description,
    long_description,
    image,
    features,
    cta_text,
    cta_url,
    display_order,
    is_active
  };

  const submitBtn = document.getElementById('save-service-submit-btn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="spinner mr-2"></span> Saving...`;

  try {
    if (id) {
      await adminFetch(`/api/admin/services/${id}`, {
        method: 'PUT',
        body: payload
      });
      showAdminToast('Service updated successfully!', 'success');
    } else {
      await adminFetch('/api/admin/services', {
        method: 'POST',
        body: payload
      });
      showAdminToast('Service created successfully!', 'success');
    }

    closeServiceModal();
    await loadAdminServices();

  } catch (err) {
    showAdminToast(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = `<span>Save Service</span>`;
  }
}

window.toggleServiceActive = async (id) => {
  try {
    const res = await adminFetch(`/api/admin/services/${id}/toggle`, { method: 'PATCH' });
    showAdminToast(res.message || 'Status toggled', 'success');
    await loadAdminServices();
  } catch (err) {
    showAdminToast(err.message, 'error');
  }
};

window.confirmDeleteService = (id, title) => {
  showConfirmModal({
    title: 'Delete Service',
    message: `Are you sure you want to delete "${title}"?`,
    confirmText: 'Delete',
    onConfirm: async () => {
      try {
        await adminFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
        showAdminToast('Service deleted.', 'info');
        await loadAdminServices();
      } catch (err) {
        showAdminToast(err.message, 'error');
      }
    }
  });
};

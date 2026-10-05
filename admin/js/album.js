let selectedAlbumFile = null;
let albumPreviewObjectUrl = null;

document.addEventListener('DOMContentLoaded', () => {
  loadAlbumPhotos();
  document.getElementById('album-form').addEventListener('submit', saveAlbumPhoto);
  document.getElementById('album-photo-file').addEventListener('change', selectAlbumPhoto);
  document.getElementById('album-admin-list').addEventListener('click', handleAlbumAction);
  document.getElementById('album-cancel-edit').addEventListener('click', resetAlbumForm);
});

async function loadAlbumPhotos() {
  const list = document.getElementById('album-admin-list');
  try {
    const response = await adminFetch('/api/admin/album');
    const photos = response.success ? response.data : [];
    list.innerHTML = photos.length ? photos.map(photo => `
      <article class="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
        <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.caption)}" class="max-h-80 w-full bg-slate-950 object-contain" loading="lazy">
        <div class="space-y-3 p-4">
          <div class="flex items-center justify-between gap-3">
            <span class="rounded-full px-3 py-1 text-xs ${photo.is_published ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-300'}">${photo.is_published ? 'Published' : 'Hidden'}</span>
            <span class="text-xs text-slate-500">Order ${Number(photo.display_order)}</span>
          </div>
          <p class="text-sm text-slate-200">${escapeHtml(photo.caption)}</p>
          <div class="flex gap-3">
            <button type="button" data-action="edit" data-id="${photo.id}" class="text-sm font-semibold text-indigo-400">Edit</button>
            <button type="button" data-action="delete" data-id="${photo.id}" class="text-sm font-semibold text-rose-400">Delete</button>
          </div>
        </div>
      </article>`).join('') : '<p class="text-sm text-slate-400">No photos yet. Add a photo above to start your album.</p>';
  } catch (error) {
    list.innerHTML = `<p class="text-sm text-rose-400">${escapeHtml(error.message)}</p>`;
  }
}

function setAlbumPreview(url) {
  const preview = document.getElementById('album-photo-preview');
  const wrapper = document.getElementById('album-photo-preview-wrap');
  if (albumPreviewObjectUrl && albumPreviewObjectUrl !== url) {
    URL.revokeObjectURL(albumPreviewObjectUrl);
    albumPreviewObjectUrl = null;
  }
  if (url) {
    if (url.startsWith('blob:')) albumPreviewObjectUrl = url;
    preview.src = url;
    wrapper.classList.remove('hidden');
  } else {
    preview.removeAttribute('src');
    wrapper.classList.add('hidden');
  }
}

async function selectAlbumPhoto(event) {
  const file = event.currentTarget.files?.[0];
  if (!file) return;

  selectedAlbumFile = file;
  setAlbumPreview(URL.createObjectURL(file));
  document.getElementById('album-photo-status').textContent = `Selected: ${file.name}`;
  document.getElementById('album-form-error').textContent = '';
  await uploadSelectedAlbumPhoto();
}

async function uploadSelectedAlbumPhoto() {
  if (!selectedAlbumFile) return true;
  const status = document.getElementById('album-photo-status');
  status.textContent = 'Uploading photo…';
  try {
    const imageUrl = await uploadAdminFileInChunks(selectedAlbumFile);
    document.querySelector('#album-form [name="image"]').value = imageUrl;
    selectedAlbumFile = null;
    setAlbumPreview(imageUrl);
    status.textContent = 'Photo uploaded and ready to save.';
    return true;
  } catch (error) {
    status.textContent = 'Photo selected; upload failed. Save to retry.';
    document.getElementById('album-form-error').textContent = error.message;
    return false;
  }
}

async function saveAlbumPhoto(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const saveButton = document.getElementById('album-save');
  const errorMessage = document.getElementById('album-form-error');
  saveButton.disabled = true;
  errorMessage.textContent = '';
  try {
    if (!await uploadSelectedAlbumPhoto()) return;
    const values = new FormData(form);
    const id = values.get('id');
    const payload = {
      image: values.get('image'),
      caption: values.get('caption'),
      display_order: Number(values.get('display_order')),
      is_published: form.elements.is_published.checked
    };
    await adminFetch(id ? `/api/admin/album/${id}` : '/api/admin/album', {
      method: id ? 'PUT' : 'POST',
      body: payload
    });
    showAdminToast(id ? 'Album photo updated.' : 'Album photo added.', 'success');
    resetAlbumForm();
    await loadAlbumPhotos();
  } catch (error) {
    errorMessage.textContent = error.message;
  } finally {
    saveButton.disabled = false;
  }
}

function resetAlbumForm() {
  const form = document.getElementById('album-form');
  form.reset();
  form.elements.id.value = '';
  form.elements.image.value = '';
  form.elements.display_order.value = '0';
  selectedAlbumFile = null;
  document.getElementById('album-photo-file').value = '';
  document.getElementById('album-photo-status').textContent = 'No photo selected.';
  document.getElementById('album-form-title').textContent = 'Add a photo';
  document.getElementById('album-save').textContent = 'Add photo';
  document.getElementById('album-cancel-edit').classList.add('hidden');
  document.getElementById('album-form-error').textContent = '';
  setAlbumPreview('');
}

async function handleAlbumAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = Number(button.dataset.id);
  try {
    if (button.dataset.action === 'delete') {
      if (!window.confirm('Delete this album photo?')) return;
      await adminFetch(`/api/admin/album/${id}`, { method: 'DELETE' });
      showAdminToast('Album photo deleted.', 'success');
      await loadAlbumPhotos();
      return;
    }

    const response = await adminFetch('/api/admin/album');
    const photo = response.data.find(item => Number(item.id) === id);
    if (!photo) throw new Error('Album photo not found.');
    resetAlbumForm();
    const form = document.getElementById('album-form');
    form.elements.id.value = photo.id;
    form.elements.image.value = photo.image;
    form.elements.caption.value = photo.caption;
    form.elements.display_order.value = photo.display_order;
    form.elements.is_published.checked = photo.is_published;
    document.getElementById('album-form-title').textContent = 'Edit photo';
    document.getElementById('album-save').textContent = 'Save changes';
    document.getElementById('album-cancel-edit').classList.remove('hidden');
    document.getElementById('album-photo-status').textContent = 'Current photo';
    setAlbumPreview(photo.image);
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

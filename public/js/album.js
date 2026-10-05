document.addEventListener('DOMContentLoaded', loadAlbum);

async function loadAlbum() {
  const gallery = document.getElementById('album-gallery');
  try {
    const response = await apiFetch('/api/album');
    const photos = response.success && Array.isArray(response.data) ? response.data : [];
    if (!photos.length) {
      gallery.innerHTML = `
        <div class="album-empty-state">
          <p class="text-lg font-semibold text-white">The album is waiting for its first memory.</p>
          <p class="mt-2 text-sm text-slate-400">New photos and stories will find their place here soon.</p>
        </div>`;
      return;
    }

    gallery.innerHTML = photos.map(photo => `
      <article class="album-photo-card">
        <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.caption)}" loading="lazy">
        <p>${escapeHtml(photo.caption)}</p>
      </article>
    `).join('');
    window.observeScrollReveal?.(gallery);
  } catch (error) {
    gallery.innerHTML = '<p class="text-rose-400">Album photos could not be loaded right now.</p>';
    console.error('Unable to load album photos:', error);
  }
}

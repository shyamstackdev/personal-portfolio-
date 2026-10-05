let projectImagePreviewObjectUrl = null;
let selectedProjectImageFile = null;

document.addEventListener('DOMContentLoaded', () => {
  loadProjects();
  document.getElementById('new-project')?.addEventListener('click', () => showProjectModal());
  document.getElementById('close-project-modal')?.addEventListener('click', hideProjectModal);
  document.getElementById('cancel-project')?.addEventListener('click', hideProjectModal);
  document.getElementById('project-form')?.addEventListener('submit', saveProject);
  document.getElementById('projects-table')?.addEventListener('click', handleProjectAction);
  document.getElementById('project-image-picker')?.addEventListener('click', () => {
    const fileInput = document.getElementById('project-image-file');
    fileInput.value = '';
    fileInput.click();
  });
  document.getElementById('project-image-file')?.addEventListener('change', uploadProjectImage);
  document.getElementById('remove-project-image')?.addEventListener('click', removeProjectImage);
});

async function loadProjects() {
  const table = document.getElementById('projects-table');
  try {
    const response = await adminFetch('/api/admin/projects');
    const projects = response.success ? response.data : [];
    table.innerHTML = projects.length ? projects.map(project => `
      <tr class="border-t border-slate-800">
        <td class="p-4"><strong>${escapeHtml(project.title)}</strong><p class="mt-1 line-clamp-2 text-xs text-slate-400">${escapeHtml(project.description)}</p></td>
        <td class="p-4">${project.is_published ? 'Published' : 'Draft'}${project.is_featured ? ' · Featured' : ''}</td>
        <td class="p-4 whitespace-nowrap"><button data-action="edit" data-id="${project.id}" class="mr-3 text-indigo-400">Edit</button><button data-action="delete" data-id="${project.id}" class="text-rose-400">Delete</button></td>
      </tr>`).join('') : '<tr><td colspan="3" class="p-6 text-slate-400">No projects yet. Add your first project above.</td></tr>';
  } catch (error) {
    table.innerHTML = `<tr><td colspan="3" class="p-6 text-rose-400">${escapeHtml(error.message)}</td></tr>`;
  }
}

function showProjectModal(project) {
  const form = document.getElementById('project-form');
  selectedProjectImageFile = null;
  form.reset();
  form.elements.id.value = project?.id || '';
  document.getElementById('project-modal-title').textContent = project ? 'Edit project' : 'Add project';
  if (project) {
    for (const key of [
      'title', 'description', 'problem_statement', 'solution', 'impact',
      'architecture', 'image', 'live_url', 'github_url', 'display_order'
    ]) {
      if (key !== 'image') form.elements[key].value = project[key] ?? '';
    }
    form.elements.image.value = project.image ?? '';
    form.elements.tech_stack.value = (project.tech_stack || []).join(', ');
    form.elements.is_featured.checked = project.is_featured;
    form.elements.is_published.checked = project.is_published;
  }
  setProjectImagePreview(form.elements.image.value);
  document.getElementById('project-form-error').textContent = '';
  const modal = document.getElementById('project-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function hideProjectModal() {
  const modal = document.getElementById('project-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function setProjectImagePreview(url) {
  const container = document.getElementById('project-image-preview-container');
  const preview = document.getElementById('project-image-preview');
  const emptyMessage = document.getElementById('project-image-empty');
  const picker = document.getElementById('project-image-picker');
  if (projectImagePreviewObjectUrl && projectImagePreviewObjectUrl !== url) {
    URL.revokeObjectURL(projectImagePreviewObjectUrl);
    projectImagePreviewObjectUrl = null;
  }
  if (url) {
    if (url.startsWith('blob:')) projectImagePreviewObjectUrl = url;
    preview.src = url;
    container.classList.remove('hidden');
    container.classList.add('flex');
    emptyMessage.classList.add('hidden');
    emptyMessage.textContent = 'Cover image selected.';
    picker.textContent = 'Change image';
  } else {
    preview.removeAttribute('src');
    container.classList.add('hidden');
    container.classList.remove('flex');
    emptyMessage.textContent = 'No cover image selected.';
    emptyMessage.classList.remove('hidden');
    picker.textContent = 'Choose image from device';
  }
}

async function uploadProjectImage(event) {
  const fileInput = event.currentTarget;
  const file = fileInput.files?.[0];
  if (!file) return;

  const form = document.getElementById('project-form');
  const saveButton = form.querySelector('button[type="submit"]');
  const errorMessage = document.getElementById('project-form-error');
  const progress = document.getElementById('project-image-upload-progress');
  const progressBar = progress.querySelector('progress');
  const progressLabel = progress.querySelector('span');
  const picker = document.getElementById('project-image-picker');
  selectedProjectImageFile = file;
  form.dataset.imageUploading = 'true';
  saveButton.disabled = true;
  fileInput.disabled = true;
  picker.disabled = true;
  picker.textContent = 'Uploading image...';
  errorMessage.textContent = '';
  progress.classList.remove('hidden');
  progressBar.value = 0;
  progressLabel.textContent = '0%';
  setProjectImagePreview(URL.createObjectURL(file));

  try {
    const url = await uploadAdminFileInChunks(file, percent => {
      progressBar.value = percent;
      progressLabel.textContent = `${percent}%`;
    });
    form.elements.image.value = url;
    selectedProjectImageFile = null;
    setProjectImagePreview(url);
    showAdminToast('Project image uploaded.', 'success');
  } catch (error) {
    errorMessage.textContent = `Cover image is selected and previewed, but upload failed: ${error.message} Save the project to retry the upload.`;
  } finally {
    delete form.dataset.imageUploading;
    saveButton.disabled = false;
    fileInput.disabled = false;
    picker.disabled = false;
    picker.textContent = selectedProjectImageFile ? 'Choose different image' : (form.elements.image.value ? 'Change image' : 'Choose image from device');
    fileInput.value = '';
    progress.classList.add('hidden');
  }
}

function removeProjectImage() {
  const form = document.getElementById('project-form');
  selectedProjectImageFile = null;
  form.elements.image.value = '';
  setProjectImagePreview('');
}

async function handleProjectAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const projectId = Number(button.dataset.id);
  if (button.dataset.action === 'edit') {
    try {
      const { data } = await adminFetch('/api/admin/projects');
      showProjectModal(data.find(project => Number(project.id) === projectId));
    } catch (error) {
      showAdminToast(error.message, 'error');
    }
  } else if (button.dataset.action === 'delete' && window.confirm('Delete this project?')) {
    try {
      await adminFetch(`/api/admin/projects/${projectId}`, { method: 'DELETE' });
      showAdminToast('Project deleted.', 'success');
      loadProjects();
    } catch (error) {
      showAdminToast(error.message, 'error');
    }
  }
}

async function saveProject(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (form.dataset.imageUploading === 'true') return;
  const errorMessage = document.getElementById('project-form-error');
  if (selectedProjectImageFile) {
    const picker = document.getElementById('project-image-picker');
    picker.disabled = true;
    picker.textContent = 'Uploading image...';
    errorMessage.textContent = 'Uploading cover image...';
    try {
      const url = await uploadAdminFileInChunks(selectedProjectImageFile);
      form.elements.image.value = url;
      selectedProjectImageFile = null;
      setProjectImagePreview(url);
    } catch (error) {
      errorMessage.textContent = `Cover image upload failed: ${error.message}`;
      return;
    } finally {
      picker.disabled = false;
      picker.textContent = selectedProjectImageFile ? 'Choose different image' : (form.elements.image.value ? 'Change image' : 'Choose image from device');
    }
  }
  const values = new FormData(form);
  const id = values.get('id');
  const payload = {
    title: values.get('title'),
    description: values.get('description'),
    problem_statement: values.get('problem_statement'),
    solution: values.get('solution'),
    impact: values.get('impact'),
    architecture: values.get('architecture'),
    image: values.get('image'),
    tech_stack: String(values.get('tech_stack') || '').split(',').map(item => item.trim()).filter(Boolean),
    live_url: values.get('live_url'),
    github_url: values.get('github_url'),
    display_order: Number(values.get('display_order')) || 0,
    is_featured: form.elements.is_featured.checked,
    is_published: form.elements.is_published.checked
  };
  try {
    await adminFetch(id ? `/api/admin/projects/${id}` : '/api/admin/projects', {
      method: id ? 'PUT' : 'POST',
      body: payload
    });
    hideProjectModal();
    showAdminToast(id ? 'Project updated.' : 'Project added.', 'success');
    await loadProjects();
  } catch (error) {
    document.getElementById('project-form-error').textContent = error.message;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;
  const imageDialog = document.getElementById('project-image-dialog');
  const dialogImage = document.getElementById('project-image-dialog-img');
  const closeDialog = () => imageDialog.close();

  grid.addEventListener('click', event => {
    const projectLink = event.target.closest('a[data-project-link]');
    if (projectLink) window.trackPortfolioEvent?.('project_open');
    const imageButton = event.target.closest('button[data-project-image]');
    if (!imageButton) return;
    dialogImage.src = imageButton.dataset.projectImage;
    dialogImage.alt = imageButton.dataset.projectTitle;
    imageDialog.showModal();
  });
  document.getElementById('close-project-image-dialog').addEventListener('click', closeDialog);
  imageDialog.addEventListener('click', event => {
    if (event.target === imageDialog) closeDialog();
  });
  imageDialog.addEventListener('close', () => {
    dialogImage.removeAttribute('src');
    dialogImage.alt = '';
  });

  try {
    const response = await apiFetch('/api/projects');
    const projects = response.success && Array.isArray(response.data) ? response.data : [];
    if (!projects.length) {
      grid.innerHTML = '<p class="text-slate-500">Projects will be showcased here soon.</p>';
      return;
    }
    grid.innerHTML = projects.map(project => `
      <article id="project-${Number(project.id)}" class="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
        ${project.image ? `<button type="button" data-project-image="${escapeHtml(project.image)}" data-project-title="${escapeHtml(project.title)}" class="project-image-button" aria-label="View full image for ${escapeHtml(project.title)}"><img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.title)}" class="block h-auto w-full" loading="lazy"></button>` : ''}
        <div class="space-y-4 p-6">
          ${project.is_featured ? '<span class="text-xs font-semibold uppercase tracking-wider text-indigo-400">Featured</span>' : ''}
          <h2 class="text-xl font-bold text-white">${escapeHtml(project.title)}</h2>
          <p class="text-sm leading-relaxed text-slate-400 whitespace-pre-line">${escapeHtml(project.description)}</p>
          ${project.has_case_study ? `
            <details class="project-case-study rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <summary class="cursor-pointer text-sm font-semibold text-indigo-300">Case study</summary>
              <div class="mt-4 space-y-4">
                ${project.problem_statement ? `<section><h3 class="text-xs font-bold uppercase tracking-wide text-slate-300">The problem</h3><p class="mt-1 text-sm text-slate-400 whitespace-pre-line">${escapeHtml(project.problem_statement)}</p></section>` : ''}
                ${project.solution ? `<section><h3 class="text-xs font-bold uppercase tracking-wide text-slate-300">The solution</h3><p class="mt-1 text-sm text-slate-400 whitespace-pre-line">${escapeHtml(project.solution)}</p></section>` : ''}
                ${project.impact ? `<section><h3 class="text-xs font-bold uppercase tracking-wide text-slate-300">Impact</h3><p class="mt-1 text-sm text-slate-400 whitespace-pre-line">${escapeHtml(project.impact)}</p></section>` : ''}
                ${project.architecture ? `<section><h3 class="text-xs font-bold uppercase tracking-wide text-slate-300">Architecture & trade-offs</h3><p class="mt-1 text-sm text-slate-400 whitespace-pre-line">${escapeHtml(project.architecture)}</p></section>` : ''}
              </div>
            </details>
          ` : ''}
          ${project.tech_stack.length ? `<ul class="flex flex-wrap gap-2">${project.tech_stack.map(tech => `<li class="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">${escapeHtml(tech)}</li>`).join('')}</ul>` : ''}
          <div class="flex flex-wrap gap-4 pt-2">
            ${project.live_url ? `<a data-project-link href="${escapeHtml(project.live_url)}" target="_blank" rel="noopener noreferrer" class="text-sm font-semibold text-indigo-400 hover:text-indigo-300">Live project ↗</a>` : ''}
            ${project.github_url ? `<a data-project-link href="${escapeHtml(project.github_url)}" target="_blank" rel="noopener noreferrer" class="text-sm font-semibold text-indigo-400 hover:text-indigo-300">Source code ↗</a>` : ''}
          </div>
        </div>
      </article>
    `).join('');
    window.observeScrollReveal?.(grid);
  } catch (error) {
    grid.innerHTML = '<p class="text-rose-400">Projects could not be loaded right now.</p>';
    console.error('Unable to load public projects:', error);
  }
});

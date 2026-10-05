let aiDocuments = [];
let aiInstructions = [];
let aiConfiguration = null;

document.addEventListener('DOMContentLoaded', async () => {
  setupAiForms();
  await loadAiControlCenter();
});

async function loadAiControlCenter() {
  try {
    const response = await adminFetch('/api/admin/ai');
    aiDocuments = response.data.documents || [];
    aiInstructions = response.data.instructions || [];
    aiConfiguration = response.data.configuration || {};
    renderAiStatus();
    renderAiConfiguration();
    renderAiDocuments();
    renderAiInstructions();
  } catch (error) {
    showAdminToast(`Could not load AI controls: ${error.message}`, 'error');
  }
}

function renderAiStatus() {
  const status = document.getElementById('ai-key-status');
  if (aiConfiguration.apiKeyConfigured) {
    status.className = 'rounded-xl border border-emerald-700/50 bg-emerald-950/30 p-4 text-sm text-emerald-200';
    status.textContent = `${aiConfiguration.provider || 'OpenRouter'} is configured. The assistant is using ${aiConfiguration.model}; ${aiConfiguration.web_search_enabled ? 'external web search is enabled.' : 'external web search is disabled.'}`;
  } else {
    status.className = 'rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-300';
    status.textContent = 'OPENROUTER_API_KEY is not configured on this deployment. The portfolio assistant currently uses keyword retrieval over active knowledge documents. Model-backed chat, instruction preview, web search, and semantic indexing require this key. Add it as a Vercel Production environment secret and redeploy.';
  }
}

function renderAiConfiguration() {
  document.getElementById('ai-model').value = aiConfiguration.model || 'openai/gpt-4.1-mini';
  document.getElementById('ai-web-search').checked = Boolean(aiConfiguration.web_search_enabled);
}

function renderAiDocuments() {
  const list = document.getElementById('ai-documents');
  document.getElementById('ai-document-count').textContent = `${aiDocuments.length} document${aiDocuments.length === 1 ? '' : 's'}`;
  if (!aiDocuments.length) {
    list.innerHTML = '<p class="rounded-lg border border-dashed border-slate-800 p-5 text-sm text-slate-500">No knowledge documents yet. Add verified facts, FAQs, project notes, or externally sourced material above.</p>';
    return;
  }
  list.innerHTML = aiDocuments.map(document => `
    <article class="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="font-semibold text-white">${escapeHtml(document.title)}</h3>
          <p class="mt-1 text-xs text-slate-400">${escapeHtml(document.category)} · ${escapeHtml(document.source_type)} · ${Number(document.character_count || 0).toLocaleString()} characters · ${document.is_active ? 'Active' : 'Disabled'}</p>
          ${document.source_url ? `<a class="mt-1 inline-block break-all text-xs text-emerald-400 hover:underline" href="${escapeHtml(document.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(document.source_url)}</a>` : ''}
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-ai-document-edit="${document.id}" class="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">Edit</button>
          <button type="button" data-ai-document-toggle="${document.id}" data-active="${document.is_active ? 'true' : 'false'}" class="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">${document.is_active ? 'Disable' : 'Enable'}</button>
          <button type="button" data-ai-document-delete="${document.id}" class="rounded-lg border border-rose-800 px-3 py-2 text-xs text-rose-300">Delete</button>
        </div>
      </div>
    </article>
  `).join('');
}

function renderAiInstructions() {
  const list = document.getElementById('ai-instructions');
  if (!aiInstructions.length) {
    list.innerHTML = '<p class="rounded-lg border border-dashed border-slate-800 p-5 text-sm text-slate-500">No administrator instructions added. System-level accuracy and anti-fabrication rules remain active.</p>';
    return;
  }
  list.innerHTML = aiInstructions.map(instruction => `
    <article class="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="font-semibold text-white">${escapeHtml(instruction.title)}</h3>
            <span class="rounded-full border border-emerald-800 px-2 py-0.5 text-[10px] uppercase text-emerald-300">${instruction.is_active ? 'Active' : 'Disabled'}</span>
            <span class="rounded-full border border-slate-700 px-2 py-0.5 text-[10px] text-slate-400">Priority ${Number(instruction.priority)}</span>
            <span class="rounded-full border border-slate-700 px-2 py-0.5 text-[10px] text-slate-400">${escapeHtml(instruction.topic)}</span>
          </div>
          ${instruction.condition_text ? `<p class="mt-2 text-xs text-slate-400"><strong>Condition:</strong> ${escapeHtml(instruction.condition_text)}</p>` : ''}
          <p class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">${escapeHtml(instruction.instruction)}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-ai-instruction-edit="${instruction.id}" class="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">Edit</button>
          <button type="button" data-ai-instruction-toggle="${instruction.id}" data-active="${instruction.is_active ? 'true' : 'false'}" class="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">${instruction.is_active ? 'Disable' : 'Enable'}</button>
          <button type="button" data-ai-instruction-history="${instruction.id}" class="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">History</button>
          <button type="button" data-ai-instruction-delete="${instruction.id}" class="rounded-lg border border-rose-800 px-3 py-2 text-xs text-rose-300">Delete</button>
        </div>
      </div>
    </article>
  `).join('');
}

function setupAiForms() {
  document.getElementById('ai-configuration-form').addEventListener('submit', saveAiConfiguration);
  document.getElementById('ai-document-form').addEventListener('submit', saveAiDocument);
  document.getElementById('ai-instruction-form').addEventListener('submit', saveAiInstruction);
  document.getElementById('ai-preview-form').addEventListener('submit', previewAiInstruction);
  document.getElementById('ai-document-cancel').addEventListener('click', resetAiDocumentForm);
  document.getElementById('ai-instruction-cancel').addEventListener('click', resetAiInstructionForm);

  document.getElementById('ai-documents').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.aiDocumentEdit) editAiDocument(button.dataset.aiDocumentEdit);
    if (button.dataset.aiDocumentToggle) toggleAiDocument(button);
    if (button.dataset.aiDocumentDelete) deleteAiDocument(button.dataset.aiDocumentDelete);
  });
  document.getElementById('ai-instructions').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.aiInstructionEdit) editAiInstruction(button.dataset.aiInstructionEdit);
    if (button.dataset.aiInstructionToggle) toggleAiInstruction(button);
    if (button.dataset.aiInstructionDelete) deleteAiInstruction(button.dataset.aiInstructionDelete);
    if (button.dataset.aiInstructionHistory) loadAiInstructionHistory(button.dataset.aiInstructionHistory);
  });
}

async function saveAiConfiguration(event) {
  event.preventDefault();
  try {
    await adminFetch('/api/admin/ai/configuration', {
      method: 'PUT',
      body: {
        model: document.getElementById('ai-model').value.trim(),
        web_search_enabled: document.getElementById('ai-web-search').checked
      }
    });
    showAdminToast('AI response settings saved.', 'success');
    await loadAiControlCenter();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

async function saveAiDocument(event) {
  event.preventDefault();
  const id = document.getElementById('ai-document-id').value;
  const body = {
    title: document.getElementById('ai-document-title').value,
    category: document.getElementById('ai-document-category').value,
    source_type: document.getElementById('ai-document-source-type').value,
    source_url: document.getElementById('ai-document-source-url').value,
    content: document.getElementById('ai-document-content').value,
    is_active: document.getElementById('ai-document-active').checked
  };
  try {
    await adminFetch(id ? `/api/admin/ai/documents/${id}` : '/api/admin/ai/documents', {
      method: id ? 'PUT' : 'POST',
      body
    });
    showAdminToast('Knowledge document saved and indexed.', 'success');
    resetAiDocumentForm();
    await loadAiControlCenter();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

async function editAiDocument(id) {
  try {
    const response = await adminFetch(`/api/admin/ai/documents/${id}`);
    const item = response.data;
    document.getElementById('ai-document-id').value = item.id;
    document.getElementById('ai-document-title').value = item.title;
    document.getElementById('ai-document-category').value = item.category;
    document.getElementById('ai-document-source-type').value = item.source_type;
    document.getElementById('ai-document-source-url').value = item.source_url || '';
    document.getElementById('ai-document-active').checked = Boolean(item.is_active);
    document.getElementById('ai-document-content').value = item.content;
    document.getElementById('ai-document-save').textContent = 'Save document';
    document.getElementById('ai-document-cancel').classList.remove('hidden');
    document.getElementById('ai-document-title').focus();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

function resetAiDocumentForm() {
  const form = document.getElementById('ai-document-form');
  form.reset();
  document.getElementById('ai-document-id').value = '';
  document.getElementById('ai-document-content').required = true;
  document.getElementById('ai-document-save').textContent = 'Add to knowledge library';
  document.getElementById('ai-document-cancel').classList.add('hidden');
}

async function toggleAiDocument(button) {
  const id = button.dataset.aiDocumentToggle;
  try {
    await adminFetch(`/api/admin/ai/documents/${id}/status`, {
      method: 'PATCH',
      body: { is_active: button.dataset.active !== 'true' }
    });
    await loadAiControlCenter();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

async function deleteAiDocument(id) {
  if (!window.confirm('Delete this knowledge document and its indexed chunks?')) return;
  try {
    await adminFetch(`/api/admin/ai/documents/${id}`, { method: 'DELETE' });
    showAdminToast('Knowledge document deleted.', 'success');
    await loadAiControlCenter();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

function getInstructionFormData() {
  return {
    title: document.getElementById('ai-instruction-title').value,
    topic: document.getElementById('ai-instruction-topic').value,
    condition_text: document.getElementById('ai-instruction-condition').value,
    instruction: document.getElementById('ai-instruction-content').value,
    priority: Number(document.getElementById('ai-instruction-priority').value),
    is_active: document.getElementById('ai-instruction-active').checked
  };
}

async function saveAiInstruction(event) {
  event.preventDefault();
  const id = document.getElementById('ai-instruction-id').value;
  try {
    await adminFetch(id ? `/api/admin/ai/instructions/${id}` : '/api/admin/ai/instructions', {
      method: id ? 'PUT' : 'POST',
      body: getInstructionFormData()
    });
    showAdminToast(id ? 'Instruction updated and prior version retained.' : 'Instruction created.', 'success');
    resetAiInstructionForm();
    await loadAiControlCenter();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

function editAiInstruction(id) {
  const item = aiInstructions.find(instruction => String(instruction.id) === String(id));
  if (!item) return;
  document.getElementById('ai-instruction-id').value = item.id;
  document.getElementById('ai-instruction-title').value = item.title;
  document.getElementById('ai-instruction-topic').value = item.topic;
  document.getElementById('ai-instruction-condition').value = item.condition_text || '';
  document.getElementById('ai-instruction-content').value = item.instruction;
  document.getElementById('ai-instruction-priority').value = item.priority;
  document.getElementById('ai-instruction-active').checked = Boolean(item.is_active);
  document.getElementById('ai-instruction-save').textContent = 'Save instruction';
  document.getElementById('ai-instruction-cancel').classList.remove('hidden');
  document.getElementById('ai-instruction-title').focus();
}

function resetAiInstructionForm() {
  document.getElementById('ai-instruction-form').reset();
  document.getElementById('ai-instruction-id').value = '';
  document.getElementById('ai-instruction-topic').value = 'all';
  document.getElementById('ai-instruction-priority').value = '100';
  document.getElementById('ai-instruction-active').checked = true;
  document.getElementById('ai-instruction-save').textContent = 'Create instruction';
  document.getElementById('ai-instruction-cancel').classList.add('hidden');
}

async function toggleAiInstruction(button) {
  const id = button.dataset.aiInstructionToggle;
  try {
    await adminFetch(`/api/admin/ai/instructions/${id}/status`, {
      method: 'PATCH',
      body: { is_active: button.dataset.active !== 'true' }
    });
    await loadAiControlCenter();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

async function deleteAiInstruction(id) {
  if (!window.confirm('Delete this instruction? Its saved version history will remain available.')) return;
  try {
    await adminFetch(`/api/admin/ai/instructions/${id}`, { method: 'DELETE' });
    showAdminToast('Instruction deleted. Version history retained.', 'success');
    await loadAiControlCenter();
  } catch (error) {
    showAdminToast(error.message, 'error');
  }
}

async function loadAiInstructionHistory(id) {
  const history = document.getElementById('ai-history');
  history.innerHTML = '<p class="text-sm text-slate-400">Loading versions…</p>';
  try {
    const response = await adminFetch(`/api/admin/ai/instructions/${id}/history`);
    if (!response.data.length) {
      history.innerHTML = '<p class="text-sm text-slate-500">No edits or state changes have been recorded yet.</p>';
      return;
    }
    history.innerHTML = response.data.map(version => `
      <article class="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
        <div class="flex flex-wrap justify-between gap-2">
          <h3 class="font-semibold text-white">${escapeHtml(version.title)}</h3>
          <span class="text-xs text-slate-500">${escapeHtml(version.changed_at)} · ${escapeHtml(version.changed_by)}</span>
        </div>
        <p class="mt-1 text-xs text-slate-400">Topic ${escapeHtml(version.topic)} · Priority ${Number(version.priority)} · ${version.is_active ? 'Active' : 'Disabled'}</p>
        ${version.condition_text ? `<p class="mt-2 text-xs text-slate-400">Condition: ${escapeHtml(version.condition_text)}</p>` : ''}
        <p class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">${escapeHtml(version.instruction)}</p>
      </article>
    `).join('');
  } catch (error) {
    history.innerHTML = `<p class="text-sm text-rose-300">${escapeHtml(error.message)}</p>`;
  }
}

async function previewAiInstruction(event) {
  event.preventDefault();
  const result = document.getElementById('ai-preview-result');
  result.classList.remove('hidden');
  result.textContent = 'Generating preview…';
  try {
    const response = await adminFetch('/api/admin/ai/preview', {
      method: 'POST',
      body: {
        question: document.getElementById('ai-preview-question').value,
        instruction: getInstructionFormData()
      }
    });
    const answer = document.createElement('p');
    answer.textContent = response.data.answer;
    result.replaceChildren(answer);
    if (response.data.sources?.length) {
      const sourceList = document.createElement('ul');
      sourceList.className = 'mt-3 space-y-1 border-t border-slate-800 pt-3 text-xs text-emerald-300';
      response.data.sources.forEach(source => {
        const item = document.createElement('li');
        if (source.url && /^https?:\/\//i.test(source.url)) {
          const link = document.createElement('a');
          link.href = source.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = source.title;
          item.appendChild(link);
        } else {
          item.textContent = source.title;
        }
        sourceList.appendChild(item);
      });
      result.appendChild(sourceList);
    }
  } catch (error) {
    result.textContent = error.message;
  }
}

document.getElementById('ai-instructions')?.addEventListener('submit', event => event.preventDefault());

(() => {
  'use strict';

  const updates = [
    ['now_learning', 'now-learning-card', 'now-learning'],
    ['now_building', 'now-building-card', 'now-building'],
    ['now_looking_for', 'now-looking-for-card', 'now-looking-for']
  ];

  async function loadNowContent() {
    const container = document.getElementById('now-updates');
    const emptyState = document.getElementById('now-empty');
    const errorState = document.getElementById('now-error');
    if (!container || !emptyState || !errorState) return;

    try {
      const response = await apiFetch('/api/settings/now');
      if (!response.success || !response.data) throw new Error('Now page content is unavailable.');

      let hasContent = false;
      updates.forEach(([key, cardId, contentId]) => {
        const value = typeof response.data[key] === 'string' ? response.data[key].trim() : '';
        const card = document.getElementById(cardId);
        const content = document.getElementById(contentId);
        if (!card || !content) return;
        content.textContent = value;
        card.hidden = !value;
        hasContent ||= Boolean(value);
      });

      emptyState.hidden = hasContent;
      container.setAttribute('aria-busy', 'false');
    } catch (error) {
      console.error('Now page content could not be loaded:', error);
      container.setAttribute('aria-busy', 'false');
      errorState.hidden = false;
    }
  }

  document.addEventListener('DOMContentLoaded', loadNowContent, { once: true });
})();

document.addEventListener('DOMContentLoaded', async () => {
  const header = document.querySelector('[data-page-intro]');
  const pageKey = header?.dataset.pageIntro;
  if (!pageKey) return;

  try {
    let content;
    if (pageKey === 'privacy-policy' || pageKey === 'terms-of-use') {
      const response = await apiFetch(`/api/legal/${pageKey}`);
      content = response.data && {
        title: response.data.title,
        description: response.data.summary
      };
    } else {
      const response = await apiFetch('/api/settings/page-introductions');
      content = response.data?.find(page => page.page_key === pageKey);
    }
    if (!content) throw new Error(`No published introduction was found for ${pageKey}.`);

    const title = header.querySelector('[data-page-intro-title]');
    const description = header.querySelector('[data-page-intro-description]');
    const badge = header.querySelector('[data-page-intro-badge]');
    if (title && content.title && pageKey !== 'about') title.textContent = content.title;
    if (description && content.description) description.textContent = content.description;
    if (badge && content.badge) badge.textContent = content.badge;

    if (content.description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', content.description);
    }
    if (content.title && pageKey !== 'about') document.title = `${content.title} | Ghanashyam Budhathoki`;
  } catch (error) {
    console.warn('Page introduction could not be refreshed; showing the published page defaults:', error.message);
  }
});

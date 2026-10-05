document.addEventListener('DOMContentLoaded', async () => {
  const title = document.getElementById('about-page-title');
  const article = document.getElementById('about-page-content');
  const error = document.getElementById('about-page-error');
  if (!title || !article || !error) return;

  try {
    const response = await apiFetch('/api/settings/homepage');
    if (!response.success || !response.data?.about_description) {
      throw new Error('About content is unavailable.');
    }

    const aboutTitle = response.data.about_title || 'About Me';
    title.textContent = aboutTitle;
    document.title = `${aboutTitle} | About Me`;
    article.innerHTML = renderAboutBlocks(response.data.about_description).join('');
    window.observeScrollReveal?.(article);
    article.hidden = false;
  } catch (requestError) {
    error.hidden = false;
    error.textContent = 'The About story could not be loaded. Please try again later.';
  }
});
function applyPortfolioTheme(theme, persist = false) {
  const selectedTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = selectedTheme;
  document.documentElement.classList.toggle('dark', selectedTheme === 'dark');
  document.documentElement.style.colorScheme = selectedTheme;
  if (persist) {
    try {
      localStorage.setItem('portfolio-theme', selectedTheme);
    } catch (error) {
      console.warn('Theme preference could not be saved:', error);
    }
  }
  syncPortfolioThemeToggle();
}

function syncPortfolioThemeToggle() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach(button => {
    button.innerHTML = isDark
      ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.7"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2 15.2A8.4 8.4 0 0 1 8.8 3.8 8.5 8.5 0 1 0 20.2 15.2Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 3v3m-1.5-1.5h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    button.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`);
    button.setAttribute('aria-pressed', String(isDark));
  });
}

window.syncPortfolioThemeToggle = syncPortfolioThemeToggle;

// Immediately apply theme before DOMContentLoaded to prevent flash
(function () {
  let saved = null;
  try { saved = localStorage.getItem('portfolio-theme'); } catch {}
  // Default to dark if no preference saved
  const theme = saved === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
})();

document.addEventListener('DOMContentLoaded', () => {
  let saved = null;
  try { saved = localStorage.getItem('portfolio-theme'); } catch {}
  applyPortfolioTheme(saved === 'light' ? 'light' : 'dark', false);
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-theme-toggle]')) return;
    applyPortfolioTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
  });
});


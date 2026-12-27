(function () {
  'use strict';

  const DISMISSED_KEY = 'portfolio_install_prompt_dismissed';
  let installPrompt = null;
  let installSettings = {
    cookie_gate_enabled: true,
    install_prompt_enabled: true,
    install_prompt_title: 'Install this website',
    install_prompt_message: 'Add this portfolio to your home screen for quick access.',
    install_prompt_button_text: 'Install'
  };
  let banner = null;
  let settingsLoaded = false;

  if (!document.querySelector('link[href="/css/pwa-install.css"]')) {
    const styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = '/css/pwa-install.css';
    document.head.appendChild(styles);
  }

  if (!document.querySelector('link[rel="manifest"]')) {
    const manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.href = '/manifest.webmanifest';
    document.head.appendChild(manifest);
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js')
      .catch(error => console.error('Website installation support could not start:', error));
  }

  const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function isInstalled() {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  }

  function hasConsent() {
    try {
      const stored = JSON.parse(localStorage.getItem('portfolio_cookie_consent') || 'null');
      if (stored?.status === 'accepted' && stored.captchaSolved) return true;
    } catch (error) {
      console.warn('Could not read cookie consent for the install prompt:', error);
    }
    return document.cookie.split(';').some(cookie => cookie.trim() === 'portfolio_cookie_consent=accepted');
  }

  function canShowPrompt() {
    if (!settingsLoaded || !installSettings.install_prompt_enabled || isInstalled()) return false;
    if (!installPrompt && !isIos) return false;
    if (installSettings.cookie_gate_enabled !== false && installSettings.cookie_gate_enabled !== 0 && !hasConsent()) {
      return false;
    }
    try {
      return sessionStorage.getItem(DISMISSED_KEY) !== 'true';
    } catch (error) {
      console.warn('Could not read install prompt dismissal state:', error);
      return true;
    }
  }

  function dismissBanner() {
    if (!banner) return;
    banner.remove();
    banner = null;
    try {
      sessionStorage.setItem(DISMISSED_KEY, 'true');
    } catch (error) {
      console.warn('Could not save install prompt dismissal state:', error);
    }
  }

  function renderBanner() {
    if (banner || !canShowPrompt()) return;

    banner = document.createElement('aside');
    banner.className = 'pwa-install-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Install this website');

    const copy = document.createElement('div');
    copy.className = 'pwa-install-copy';
    const title = document.createElement('strong');
    title.textContent = installSettings.install_prompt_title;
    const message = document.createElement('span');
    message.textContent = installSettings.install_prompt_message;
    copy.append(title, message);

    const actions = document.createElement('div');
    actions.className = 'pwa-install-actions';
    const installButton = document.createElement('button');
    installButton.type = 'button';
    installButton.className = 'pwa-install-action';
    installButton.textContent = installSettings.install_prompt_button_text;
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'pwa-install-close';
    closeButton.setAttribute('aria-label', 'Dismiss install prompt');
    closeButton.textContent = '×';
    actions.append(installButton, closeButton);

    const status = document.createElement('span');
    status.className = 'pwa-install-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    banner.append(copy, actions, status);
    document.body.appendChild(banner);

    installButton.addEventListener('click', async () => {
      if (!installPrompt && isIos) {
        status.textContent = 'Tap Share, then choose “Add to Home Screen”.';
        return;
      }
      if (!installPrompt) return;

      const prompt = installPrompt;
      installPrompt = null;
      installButton.disabled = true;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') {
          banner?.remove();
          banner = null;
        } else {
          dismissBanner();
        }
      } catch (error) {
        console.error('The browser could not open its install prompt:', error);
        status.textContent = 'The browser could not start installation. Please try again from its menu.';
        installButton.disabled = true;
      }
    });
    closeButton.addEventListener('click', dismissBanner);
  }

  async function loadInstallSettings() {
    try {
      const response = await fetch('/api/settings', { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Install prompt settings could not be loaded (${response.status}).`);
      const result = await response.json();
      if (result.success && result.data) {
        installSettings = { ...installSettings, ...result.data };
      }
    } catch (error) {
      console.error('Could not load install prompt settings:', error);
    } finally {
      settingsLoaded = true;
    }
    renderBanner();
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    renderBanner();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    banner?.remove();
    banner = null;
  });
  window.addEventListener('portfolio:consent-updated', () => {
    if (installSettings.cookie_gate_enabled !== false && installSettings.cookie_gate_enabled !== 0 && !hasConsent()) {
      banner?.remove();
      banner = null;
      return;
    }
    renderBanner();
  });
  loadInstallSettings();
})();

// Public API Client & Utilities

async function apiFetch(endpoint, options = {}) {
  const defaultHeaders = {
    'Content-Type': 'application/json'
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers
    }
  };

  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(endpoint, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data.message || `Request failed with status ${response.status}`;
      throw new Error(errorMsg);
    }

    return data;
  } catch (err) {
    console.error(`API Error on [${endpoint}]:`, err.message);
    throw err;
  }
}

function trackPortfolioEvent(eventType) {
  const path = window.location.pathname;
  const pagePath = path.startsWith('/articles/') ? '/articles'
    : path === '/' || path === '/index.html' ? path
      : path;
  fetch('/api/analytics/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event_type: eventType, page_path: pagePath }),
    keepalive: true
  }).then(response => {
    if (!response.ok) console.warn(`Portfolio analytics event was not recorded (HTTP ${response.status}).`);
  }).catch(error => console.warn('Portfolio analytics event was not recorded:', error.message));
}

const portfolioVisitorIdKey = 'portfolio_analytics_visitor_id';
let portfolioVisitRecorded = false;

function hasAnalyticsConsent() {
  try {
    const consent = JSON.parse(localStorage.getItem('portfolio_cookie_consent') || 'null');
    if (consent?.status === 'accepted' && consent.preferences?.analytics === false) return false;
    if (consent?.status === 'accepted') return true;
  } catch (error) {
    console.warn('Visitor analytics consent could not be read:', error.message);
  }
  return document.cookie.split(';').some(cookie => cookie.trim() === 'portfolio_cookie_consent=accepted');
}

function recordPortfolioVisit() {
  if (portfolioVisitRecorded || !hasAnalyticsConsent()) return;
  portfolioVisitRecorded = true;

  let visitorId = null;
  try {
    visitorId = localStorage.getItem(portfolioVisitorIdKey);
  } catch (error) {
    console.warn('Visitor analytics identifier could not be read:', error.message);
  }

  fetch('/api/analytics/visits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(visitorId ? { visitor_id: visitorId } : {}),
    keepalive: true
  }).then(async response => {
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
      console.warn(`Portfolio visitor analytics was not recorded (HTTP ${response.status}).`);
      return;
    }
    if (typeof result.data?.visitor_id === 'string' && hasAnalyticsConsent()) {
      try {
        localStorage.setItem(portfolioVisitorIdKey, result.data.visitor_id);
      } catch (error) {
        console.warn('Visitor analytics identifier could not be saved:', error.message);
      }
    }
  }).catch(error => console.warn('Portfolio visitor analytics was not recorded:', error.message));
}

window.addEventListener('portfolio:consent-updated', () => {
  if (hasAnalyticsConsent()) {
    recordPortfolioVisit();
  } else {
    portfolioVisitRecorded = true;
    try {
      localStorage.removeItem(portfolioVisitorIdKey);
    } catch (error) {
      console.warn('Visitor analytics identifier could not be removed:', error.message);
    }
  }
});
recordPortfolioVisit();

// Toast notification helper
function showToast(message, type = 'info', duration = 4000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const iconSvg = {
    success: `<svg class="w-5 h-5 flex-shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>`,
    error: `<svg class="w-5 h-5 flex-shrink-0 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>`,
    info: `<svg class="w-5 h-5 flex-shrink-0 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
  }[type] || '';

  toast.innerHTML = `
    ${iconSvg}
    <div class="flex-1 font-medium">${escapeHtml(message)}</div>
    <button class="text-slate-400 hover:text-white transition-colors" onclick="this.parentElement.remove()">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

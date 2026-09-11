// Admin Login Page Logic

document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, redirect to dashboard
  const token = localStorage.getItem('admin_token');
  if (token) {
    window.location.href = '/admin/index.html';
    return;
  }

  setupQuickFill();
  setupPasswordToggle();
  setupLoginForm();
});

function setupQuickFill() {
  const btn = document.getElementById('quick-fill-btn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    document.getElementById('admin-email').value = 'admin@portfolio.com';
    document.getElementById('admin-password').value = 'Admin@123456';
  });
}

function setupPasswordToggle() {
  const btn = document.getElementById('toggle-password-btn');
  const input = document.getElementById('admin-password');
  if (!btn || !input) return;

  btn.addEventListener('click', () => {
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
  });
}

function setupLoginForm() {
  const form = document.getElementById('admin-login-form');
  const alertBox = document.getElementById('login-error-alert');
  const submitBtn = document.getElementById('login-submit-btn');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;

    if (!email || !password) {
      showLoginError('Please enter both email and password.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner mr-2"></span> Authenticating...`;
    alertBox.classList.add('hidden');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      // Save token and user details in localStorage
      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_user', JSON.stringify(data.user));

      submitBtn.innerHTML = `<span>Success! Redirecting...</span>`;
      setTimeout(() => {
        window.location.href = '/admin/index.html';
      }, 500);

    } catch (err) {
      showLoginError(err.message);
      submitBtn.disabled = false;
      submitBtn.innerHTML = `
        <span>Sign In to Dashboard</span>
        <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
      `;
    }
  });

  function showLoginError(msg) {
    alertBox.textContent = msg;
    alertBox.classList.remove('hidden');
  }
}

// ========================================
// Configuration
// ========================================
const API_BASE =
  window.AUTH_API_BASE ||
  (window.location.protocol === 'file:' ||
  ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    window.location.port !== '3001')
    ? 'http://localhost:3001/api'
    : '/api');

// ========================================
// Utility Functions
// ========================================

/**
 * Show accessible toast notification (XSS-safe via textContent)
 */
function showToast(type, title, message) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', 'polite');
    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 10px;
    `;
    document.body.appendChild(container);
  }

  const colors = {
    success: { bg: '#d1fae5', border: '#059669', icon: '#059669' },
    error: { bg: '#fee2e2', border: '#dc2626', icon: '#dc2626' },
    warning: { bg: '#fef3c7', border: '#d97706', icon: '#d97706' },
    info: { bg: '#dbeafe', border: '#2563eb', icon: '#2563eb' }
  };
  const c = colors[type] || colors.info;

  const icons = {
    success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
    error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
    warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
    info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
  };

  const toast = document.createElement('div');
  const card = document.createElement('div');
  card.style.cssText = `
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 16px 20px;
    background: ${c.bg};
    border-left: 4px solid ${c.border};
    border-radius: 8px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    min-width: 300px;
    max-width: 400px;
    animation: slideIn 0.3s ease;
  `;

  const iconEl = document.createElement('div');
  iconEl.style.cssText = `color: ${c.icon}; flex-shrink: 0;`;
  iconEl.innerHTML = icons[type] || icons.info;

  const textWrap = document.createElement('div');
  textWrap.style.cssText = 'flex: 1; min-width: 0;';

  const titleEl = document.createElement('div');
  titleEl.style.cssText = 'font-weight: 600; color: #1f2937; font-size: 14px;';
  titleEl.textContent = title;

  const msgEl = document.createElement('div');
  msgEl.style.cssText = 'color: #4b5563; font-size: 13px; margin-top: 2px;';
  msgEl.textContent = message;

  textWrap.appendChild(titleEl);
  textWrap.appendChild(msgEl);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close notification');
  closeBtn.style.cssText = `
    background: none;
    border: none;
    color: #9ca3af;
    cursor: pointer;
    padding: 4px;
    flex-shrink: 0;
  `;
  closeBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  closeBtn.addEventListener('click', () => toast.remove());

  card.appendChild(iconEl);
  card.appendChild(textWrap);
  card.appendChild(closeBtn);
  toast.appendChild(card);
  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentElement) {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }
  }, 5000);
}

const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { opacity: 0; transform: translateX(100%); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);

/**
 * Validate email format
 */
function isValidEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Set button loading state
 */
function setButtonLoading(button, loading) {
  if (loading) {
    button.disabled = true;
    button.dataset.originalText = button.textContent;
    button.innerHTML = '<span style="display:inline-block;width:18px;height:18px;border:2px solid #fff;border-radius:50%;border-top-color:transparent;animation:spin 0.8s linear infinite;"></span>';
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || button.textContent;
  }
}

// ========================================
// API Calls
// ========================================
async function postJSON(endpoint, data) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data)
  });
  return response.json();
}

// ========================================
// Form Handlers
// ========================================
function handleRegister(e) {
  e.preventDefault();

  const name = document.getElementById('regname').value.trim();
  const email = document.getElementById('regemail').value.trim();
  const password = document.getElementById('regpassword').value;

  if (!name) {
    showToast('error', 'Validation Error', 'Name is required');
    return;
  }
  if (!email || !isValidEmail(email)) {
    showToast('error', 'Validation Error', 'Please enter a valid email');
    return;
  }
  if (!password || password.length < 6) {
    showToast('error', 'Validation Error', 'Password must be at least 6 characters');
    return;
  }

  const submitBtn = e.target.querySelector('.submit-btn');
  setButtonLoading(submitBtn, true);

  postJSON('/register', { name, email, password })
    .then(result => {
      if (result.success) {
        showToast('success', 'Registration Successful', result.message);
        document.dispatchEvent(new CustomEvent('auth:register-success', { detail: result.user }));
        e.target.reset();
        if (typeof setActiveState === 'function') {
          setActiveState(false);
        } else {
          document.getElementById('container').classList.remove('active');
        }
      } else {
        showToast('error', 'Registration Failed', result.message);
      }
    })
    .catch(error => {
      console.error('Registration error:', error);
      showToast('error', 'Connection Error', 'Unable to connect to server. Please try again.');
    })
    .finally(() => {
      setButtonLoading(submitBtn, false);
    });
}

function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById('loginemail').value.trim();
  const password = document.getElementById('loginpassword').value;

  if (!email || !isValidEmail(email)) {
    showToast('error', 'Validation Error', 'Please enter a valid email');
    return;
  }
  if (!password) {
    showToast('error', 'Validation Error', 'Password is required');
    return;
  }

  const submitBtn = e.target.querySelector('.submit-btn');
  setButtonLoading(submitBtn, true);

  postJSON('/login', { email, password })
    .then(result => {
      if (result.success) {
        showToast('success', 'Welcome Back!', result.message);
        const event = new CustomEvent('auth:login-success', {
          detail: result.user,
          cancelable: true
        });
        const shouldRedirect = document.dispatchEvent(event);
        e.target.reset();
        if (shouldRedirect) {
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 500);
        }
      } else {
        showToast('error', 'Login Failed', result.message);
      }
    })
    .catch(error => {
      console.error('Login error:', error);
      showToast('error', 'Connection Error', 'Unable to connect to server. Please try again.');
    })
    .finally(() => {
      setButtonLoading(submitBtn, false);
    });
}

function handleForgotPassword(e) {
  e.preventDefault();
  const email = document.getElementById('loginemail').value.trim();

  if (!email || !isValidEmail(email)) {
    showToast('info', 'Forgot Password', 'Enter your email address above, then click Forgot Password?');
    document.getElementById('loginemail').focus();
    return;
  }

  postJSON('/forgot-password', { email })
    .then(result => {
      showToast(result.success ? 'info' : 'error', 'Password Reset', result.message);
    })
    .catch(error => {
      console.error('Forgot password error:', error);
      showToast('error', 'Connection Error', 'Unable to connect to server. Please try again.');
    });
}

// ========================================
// Initialize Event Listeners
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  const forgotLink = document.getElementById('forgot-password-link');
  if (forgotLink) {
    forgotLink.addEventListener('click', handleForgotPassword);
  }

  const eyeOpenSVG = '<svg class="eye-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  const eyeClosedSVG = '<svg class="eye-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      btn.innerHTML = isHidden ? eyeClosedSVG : eyeOpenSVG;
    });
  });
});

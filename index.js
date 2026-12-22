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
 * Show toast notification
 */
function showToast(type, title, message) {
  // Remove existing toast container if any
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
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

  const toast = document.createElement('div');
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

  toast.innerHTML = `
    <div style="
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
    ">
      <div style="color: ${c.icon}; flex-shrink: 0;">${icons[type]}</div>
      <div style="flex: 1; min-width: 0;">
        <div style="font-weight: 600; color: #1f2937; font-size: 14px;">${title}</div>
        <div style="color: #4b5563; font-size: 13px; margin-top: 2px;">${message}</div>
      </div>
      <button onclick="this.parentElement.parentElement.remove()" style="
        background: none;
        border: none;
        color: #9ca3af;
        cursor: pointer;
        padding: 4px;
        flex-shrink: 0;
      ">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
  `;

  container.appendChild(toast);

  // Auto remove after 5 seconds
  setTimeout(() => {
    if (toast.parentElement) {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }
  }, 5000);
}

// Add slideIn animation
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { opacity: 0; transform: translateX(100%); }
    to { opacity: 1; transform: translateX(0); }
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

const spinStyle = document.createElement('style');
spinStyle.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(spinStyle);

// ========================================
// API Calls
// ========================================
async function registerUser(data) {
  const response = await fetch(`${API_BASE}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return response.json();
}

async function loginUser(data) {
  const response = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

  // Validation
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

  registerUser({ name, email, password })
    .then(result => {
      if (result.success) {
        showToast('success', 'Registration Successful', result.message);
        document.dispatchEvent(new CustomEvent('auth:register-success', { detail: result.user }));
        e.target.reset();
        // Switch to login view after successful registration
        document.getElementById('container').classList.remove('active');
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

  // Validation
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

  loginUser({ email, password })
    .then(result => {
      if (result.success) {
        showToast('success', 'Welcome Back!', result.message);
        document.dispatchEvent(new CustomEvent('auth:login-success', { detail: result.user }));
        e.target.reset();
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

// ========================================
// Initialize Event Listeners
// ========================================
document.addEventListener('DOMContentLoaded', () => {
  // Register form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  console.log('Auth system initialized');
  console.log('API Base:', API_BASE);
});
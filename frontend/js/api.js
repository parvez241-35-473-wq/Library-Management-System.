// Shared helpers used by every page: talking to the backend API,
// keeping track of who's logged in, and small UI utilities.

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('lms_token');
}

function getUser() {
  const raw = localStorage.getItem('lms_user');
  return raw ? JSON.parse(raw) : null;
}

function saveSession(token, user) {
  localStorage.setItem('lms_token', token);
  localStorage.setItem('lms_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('lms_token');
  localStorage.removeItem('lms_user');
}

// Wrapper around fetch() that adds the JSON headers and auth token automatically.
async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.');
  }
  return data;
}

function showToast(message, type = 'default') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `show ${type}`;
  setTimeout(() => {
    toast.className = toast.className.replace('show', '').trim();
  }, 2800);
}

// Renders the right-hand side of the nav bar depending on login state.
function renderNavUserArea() {
  const area = document.getElementById('nav-user-area');
  if (!area) return;
  const user = getUser();

  if (!user) {
    area.innerHTML = `
      <a href="login.html" class="btn btn-ghost btn-sm">Log in</a>
      <a href="register.html" class="btn btn-primary btn-sm">Sign up</a>
    `;
    return;
  }

  const adminLink = user.role === 'admin' ? `<a href="admin.html" class="btn btn-ghost btn-sm">Admin panel</a>` : '';
  area.innerHTML = `
    <span class="pill">${user.role}</span>
    <span style="font-size:14px;">${user.name}</span>
    ${adminLink}
    <button class="btn btn-ghost btn-sm" id="logout-btn" type="button">Log out</button>
  `;

  document.getElementById('logout-btn').addEventListener('click', () => {
    clearSession();
    window.location.href = 'index.html';
  });
}

function requireAdminOrRedirect() {
  const user = getUser();
  if (!user || user.role !== 'admin') {
    window.location.href = 'login.html';
  }
}

document.addEventListener('DOMContentLoaded', renderNavUserArea);

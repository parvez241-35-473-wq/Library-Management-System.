// Handles both login.html and register.html — only the form present on the page runs.

function showFormMsg(text, type) {
  const el = document.getElementById('form-msg');
  el.textContent = text;
  el.className = `form-msg show ${type}`;
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
      saveSession(data.token, data.user);
      showFormMsg('Login successful. Redirecting…', 'success');
      setTimeout(() => {
        window.location.href = data.user.role === 'admin' ? 'admin.html' : 'index.html';
      }, 500);
    } catch (err) {
      showFormMsg(err.message, 'error');
    }
  });
}

const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
      await apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });
      showFormMsg('Account created! Redirecting to login…', 'success');
      setTimeout(() => (window.location.href = 'login.html'), 900);
    } catch (err) {
      showFormMsg(err.message, 'error');
    }
  });
}

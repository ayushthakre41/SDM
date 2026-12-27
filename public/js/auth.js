function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const loginBtn = document.getElementById('tab-login-btn');
  const regBtn = document.getElementById('tab-register-btn');
  const alertBox = document.getElementById('auth-alert');
  if (alertBox) alertBox.classList.add('hidden');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
    loginBtn.className = 'py-2 rounded-lg text-sm font-bold bg-white dark:bg-slate-900 shadow text-brand-600 dark:text-brand-400 transition';
    regBtn.className = 'py-2 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 transition';
  } else {
    regForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    regBtn.className = 'py-2 rounded-lg text-sm font-bold bg-white dark:bg-slate-900 shadow text-brand-600 dark:text-brand-400 transition';
    loginBtn.className = 'py-2 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 transition';
  }
}

function showAuthAlert(msg, isError = true) {
  const box = document.getElementById('auth-alert');
  if (!box) return;
  box.textContent = msg;
  box.className = `mb-4 p-3 rounded-xl text-sm font-medium ${
    isError
      ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
      : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
  }`;
}

function fillDemo(email, password) {
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = password;
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) {
      showAuthAlert(data.error || 'Login failed');
      return;
    }
    showAuthAlert('Signed in! Redirecting...', false);
    const next = new URLSearchParams(window.location.search).get('next');
    setTimeout(() => {
      if (next) window.location.href = next;
      else if (data.user.role === 'admin') window.location.href = '/admin';
      else window.location.href = '/';
    }, 450);
  });

  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const contact_no = document.getElementById('reg-contact').value.trim();
    const address = document.getElementById('reg-address').value.trim();
    const password = document.getElementById('reg-password').value;

    if (!/^\d{1,10}$/.test(contact_no)) {
      showAuthAlert('Contact number must be digits only and max 10 digits.');
      return;
    }

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, contact_no, address, password })
    });
    const data = await res.json();
    if (!res.ok) {
      showAuthAlert(data.error || 'Registration failed');
      return;
    }
    showAuthAlert('Account created! Redirecting...', false);
    setTimeout(() => {
      window.location.href = '/';
    }, 500);
  });
});

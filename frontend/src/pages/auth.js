// Login / register with one-tap demo accounts.
import { api } from '../services/api.js';
import { setSession } from '../services/state.js';
import { esc, toast, formData } from '../utils/dom.js';

export function authPage(page, mode) {
  const isLogin = mode === 'login';
  page.innerHTML = `<div class="container page"><div class="auth-wrap card">
    <h1>${isLogin ? 'Welcome back' : 'Create your account'}</h1>
    <p class="muted">${isLogin ? 'Login to manage bookings and your wishlist.' : 'Register to book stays across Bangladesh.'}</p>
    <form id="auth-form">
      ${isLogin ? '' : `<div class="field"><label>Full name</label><input name="name" required minlength="2" placeholder="Your name" /></div>
      <div class="field"><label>Mobile (BD)</label><input name="phone" required placeholder="01XXXXXXXXX" /></div>`}
      <div class="field"><label>Email</label><input type="email" name="email" required placeholder="you@example.com" /></div>
      <div class="field"><label>Password</label><input type="password" name="password" required minlength="6" placeholder="••••••••" /></div>
      <p class="danger small" id="auth-error" hidden></p>
      <button class="btn btn-primary btn-block" type="submit">${isLogin ? 'Login' : 'Register'}</button>
    </form>
    <div class="demo-box">
      <strong>Demo accounts (one tap):</strong>
      <div class="row gap wrap" style="margin-top:.5rem">
        <button class="btn btn-ghost btn-sm" data-demo="guest">Guest · guest@thakunbd.demo</button>
        <button class="btn btn-ghost btn-sm" data-demo="admin">Admin · admin@thakunbd.demo</button>
      </div>
    </div>
    <p class="muted small center">${isLogin
      ? 'New here? <a href="#/register">Create an account</a>'
      : 'Already registered? <a href="#/login">Login</a>'}</p>
  </div></div>`;

  async function submit(body) {
    const errBox = page.querySelector('#auth-error');
    errBox.hidden = true;
    try {
      const res = await api.post(isLogin ? '/api/auth/login' : '/api/auth/register', body);
      setSession(res.token, res.user);
      toast(`Welcome, ${res.user.name.split(' ')[0]}!`);
      location.hash = res.user.role === 'admin' ? '#/admin' : '#/bookings';
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  }
  page.querySelector('#auth-form').addEventListener('submit', (e) => {
    e.preventDefault();
    submit(formData(e.target));
  });
  page.querySelectorAll('[data-demo]').forEach((btn) => btn.addEventListener('click', () => {
    const who = btn.dataset.demo;
    // Demo quick-fill goes through the real login endpoint.
    api.post('/api/auth/login', { email: `${who}@thakunbd.demo`, password: `${who}123` })
      .then((res) => {
        setSession(res.token, res.user);
        toast(`Logged in as demo ${who}`);
        location.hash = who === 'admin' ? '#/admin' : '#/bookings';
      })
      .catch((err) => toast(esc(err.message), 'error'));
  }));
}
